// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IQorePQC} from "./interfaces/IQorePQC.sol";

/// @title KavachTreasury
/// @notice A treasury that pays only inside a mandate the owner signed with ML-DSA-87.
///         The owner's authority is checked on chain with the pqcVerify precompile; the caller allowed to pay
///         (the agent account) can only spend what an active mandate lists. No admin, no upgrade, no delegatecall.
/// @dev    Owner messages use QoreChain's message-signing format (QoreSign, "qorechain-msg-v1"):
///         signed bytes = "qorechain-msg-v1|" ‖ CHAIN_ID ‖ "|" ‖ data, with
///         data = abi.encode(DOMAIN, block.chainid, address(this), action, nonce, deadline, payloadHash).
contract KavachTreasury {
    // ---- constants -------------------------------------------------------------------------------------
    IQorePQC internal constant PQC = IQorePQC(0x0000000000000000000000000000000000000a01);
    IQorePQC internal constant PQC_STATUS = IQorePQC(0x0000000000000000000000000000000000000a02);
    uint256 internal constant PK_LEN = 2592;
    uint256 internal constant SIG_LEN = 4627;
    uint8 internal constant ALGO_MLDSA87 = 1;
    uint256 internal constant MAX_PAYEES = 16;
    bytes32 internal constant DOMAIN = keccak256("KAVACH-TREASURY-v1");
    bytes internal constant MSG_PREFIX = "qorechain-msg-v1|qorechain-diana|";

    uint8 public constant ACTION_SET_MANDATE = 1;
    uint8 public constant ACTION_REVOKE = 2;
    uint8 public constant ACTION_FREEZE = 3;
    uint8 public constant ACTION_UNFREEZE = 4;

    // ---- errors ----------------------------------------------------------------------------------------
    error NotAgent();
    error NotInMandate();
    error OverPerPayment();
    error OverBudget();
    error OverDaily();
    error NotActive();
    error Expired();
    error BadSignature();
    error BadKey();
    error KeyStatus();
    error Frozen();
    error UnknownMandate();
    error ZeroAmount();
    error TransferFailed();
    error Reentrancy();
    error BadConfig();

    // ---- events ----------------------------------------------------------------------------------------
    event Deposited(address indexed asset, address indexed from, uint256 amount);
    event MandateSet(uint64 indexed id, address indexed asset, uint128 perPayment, uint128 budget, uint128 dailyCap, uint64 notBefore, uint64 expiry, address[] payees);
    event MandateRevoked(uint64 indexed id);
    event Paid(uint64 indexed id, address indexed to, address indexed asset, uint256 amount);
    event FrozenSet(bool frozen);

    // ---- storage ---------------------------------------------------------------------------------------
    struct Mandate {
        address asset; // address(0) = native QOR
        uint128 perPayment;
        uint128 budget;
        uint128 dailyCap; // 0 = none
        uint128 spent;
        uint64 notBefore;
        uint64 expiry;
        bool exists;
        bool revoked;
    }

    address public immutable OWNER_ACCOUNT;
    bytes32 public immutable OWNER_KEY_HASH;
    address public immutable AGENT;

    bool public frozen;
    uint64 public ownerNonce;
    mapping(uint64 => Mandate) internal _mandates;
    mapping(uint64 => mapping(address => bool)) public isPayee;
    mapping(uint64 => mapping(uint64 => uint128)) public spentOnDay; // id => day => amount
    uint256 private _lock = 1;

    modifier nonReentrant() {
        if (_lock != 1) revert Reentrancy();
        _lock = 2;
        _;
        _lock = 1;
    }

    constructor(bytes memory ownerPubkey, address ownerAccount, address agent) {
        if (ownerPubkey.length != PK_LEN || agent == address(0) || ownerAccount == address(0)) revert BadConfig();
        bytes32 h = keccak256(ownerPubkey);
        (bool reg, uint8 algo, bytes memory onchain, bool pop) = PQC_STATUS.pqcKeyStatus(ownerAccount);
        if (!(reg && algo == ALGO_MLDSA87 && pop && keccak256(onchain) == h)) revert KeyStatus();
        OWNER_ACCOUNT = ownerAccount;
        OWNER_KEY_HASH = h;
        AGENT = agent;
    }

    receive() external payable {
        emit Deposited(address(0), msg.sender, msg.value);
    }

    function depositToken(address token, uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroAmount();
        _safeTransferFrom(token, msg.sender, address(this), amount);
        emit Deposited(token, msg.sender, amount);
    }

    // ---- owner actions (ML-DSA-87 signed; anyone may submit) -------------------------------------------
    function setMandate(
        address asset,
        uint128 perPayment,
        uint128 budget,
        uint128 dailyCap,
        uint64 notBefore,
        uint64 expiry,
        address[] calldata payees,
        uint256 deadline,
        bytes calldata pk,
        bytes calldata sig
    ) external returns (uint64 id) {
        if (payees.length == 0 || payees.length > MAX_PAYEES || perPayment == 0 || budget < perPayment || expiry <= notBefore) revert BadConfig();
        bytes32 payload = keccak256(abi.encode(asset, perPayment, budget, dailyCap, notBefore, expiry, payees));
        id = _auth(ACTION_SET_MANDATE, deadline, payload, pk, sig);
        Mandate storage m = _mandates[id];
        m.asset = asset;
        m.perPayment = perPayment;
        m.budget = budget;
        m.dailyCap = dailyCap;
        m.notBefore = notBefore;
        m.expiry = expiry;
        m.exists = true;
        for (uint256 i = 0; i < payees.length; i++) {
            if (payees[i] == address(0)) revert BadConfig();
            isPayee[id][payees[i]] = true;
        }
        emit MandateSet(id, asset, perPayment, budget, dailyCap, notBefore, expiry, payees);
    }

    function revokeMandate(uint64 id, uint256 deadline, bytes calldata pk, bytes calldata sig) external {
        if (!_mandates[id].exists) revert UnknownMandate();
        _auth(ACTION_REVOKE, deadline, keccak256(abi.encode(id)), pk, sig);
        _mandates[id].revoked = true;
        emit MandateRevoked(id);
    }

    function freeze(uint256 deadline, bytes calldata pk, bytes calldata sig) external {
        _auth(ACTION_FREEZE, deadline, bytes32(0), pk, sig);
        frozen = true;
        emit FrozenSet(true);
    }

    function unfreeze(uint256 deadline, bytes calldata pk, bytes calldata sig) external {
        _auth(ACTION_UNFREEZE, deadline, bytes32(0), pk, sig);
        frozen = false;
        emit FrozenSet(false);
    }

    // ---- the agent pays inside a mandate ---------------------------------------------------------------
    function pay(uint64 id, address to, uint128 amount) external nonReentrant {
        if (msg.sender != AGENT) revert NotAgent();
        if (frozen) revert Frozen();
        Mandate storage m = _mandates[id];
        if (!m.exists) revert UnknownMandate();
        if (m.revoked) revert NotActive();
        if (block.timestamp < m.notBefore) revert NotActive();
        if (block.timestamp > m.expiry) revert Expired();
        if (amount == 0) revert ZeroAmount();
        if (!isPayee[id][to]) revert NotInMandate();
        if (amount > m.perPayment) revert OverPerPayment();
        uint128 newSpent = m.spent + amount;
        if (newSpent > m.budget) revert OverBudget();
        if (m.dailyCap != 0) {
            uint64 day = uint64(block.timestamp / 1 days);
            uint128 d = spentOnDay[id][day] + amount;
            if (d > m.dailyCap) revert OverDaily();
            spentOnDay[id][day] = d;
        }
        m.spent = newSpent;
        _pay(m.asset, to, amount);
        emit Paid(id, to, m.asset, amount);
    }

    // ---- views -----------------------------------------------------------------------------------------
    function mandate(uint64 id) external view returns (Mandate memory) {
        return _mandates[id];
    }

    function remaining(uint64 id) external view returns (uint128) {
        Mandate storage m = _mandates[id];
        return m.budget - m.spent;
    }

    /// @notice The exact bytes the owner signs for an action (QoreSign message format).
    function messageFor(uint8 action, uint64 nonce, uint256 deadline, bytes32 payloadHash) public view returns (bytes memory) {
        return abi.encodePacked(MSG_PREFIX, abi.encode(DOMAIN, block.chainid, address(this), action, nonce, deadline, payloadHash));
    }

    // ---- internals -------------------------------------------------------------------------------------
    function _auth(uint8 action, uint256 deadline, bytes32 payload, bytes calldata pk, bytes calldata sig) internal returns (uint64 nonce) {
        if (deadline < block.timestamp) revert Expired();
        if (pk.length != PK_LEN || sig.length != SIG_LEN) revert BadSignature();
        if (keccak256(pk) != OWNER_KEY_HASH) revert BadKey();
        (bool reg, uint8 algo, bytes memory onchain, bool pop) = PQC_STATUS.pqcKeyStatus(OWNER_ACCOUNT);
        if (!(reg && algo == ALGO_MLDSA87 && pop && keccak256(onchain) == OWNER_KEY_HASH)) revert KeyStatus();
        nonce = ownerNonce;
        if (!PQC.pqcVerify(pk, sig, messageFor(action, nonce, deadline, payload))) revert BadSignature();
        ownerNonce = nonce + 1;
    }

    function _pay(address asset, address to, uint256 amount) internal {
        if (asset == address(0)) {
            // destination is restricted: pay() only reaches payees listed in the owner-signed mandate
            // forge-lint: disable-next-line(arbitrary-send-eth)
            (bool ok,) = to.call{value: amount}("");
            if (!ok) revert TransferFailed();
        } else {
            _safeTransfer(asset, to, amount);
        }
    }

    function _safeTransfer(address token, address to, uint256 amount) internal {
        (bool ok, bytes memory ret) = token.call(abi.encodeWithSelector(0xa9059cbb, to, amount));
        if (!ok || (ret.length != 0 && !abi.decode(ret, (bool)))) revert TransferFailed();
    }

    function _safeTransferFrom(address token, address from, address to, uint256 amount) internal {
        (bool ok, bytes memory ret) = token.call(abi.encodeWithSelector(0x23b872dd, from, to, amount));
        if (!ok || (ret.length != 0 && !abi.decode(ret, (bool)))) revert TransferFailed();
    }
}
