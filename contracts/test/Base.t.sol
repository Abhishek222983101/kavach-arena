// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {KavachTreasury} from "../src/KavachTreasury.sol";
import {MockPQCVerify, MockPQCStatus} from "./mocks/MockPQC.sol";

contract MockToken {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    function mint(address to, uint256 a) external { balanceOf[to] += a; }
    function approve(address s, uint256 a) external returns (bool) { allowance[msg.sender][s] = a; return true; }
    function transfer(address to, uint256 a) external returns (bool) { balanceOf[msg.sender] -= a; balanceOf[to] += a; return true; }
    function transferFrom(address f, address to, uint256 a) external returns (bool) {
        allowance[f][msg.sender] -= a; balanceOf[f] -= a; balanceOf[to] += a; return true;
    }
}

abstract contract Base is Test {
    address constant PQC_VERIFY = 0x0000000000000000000000000000000000000a01;
    address constant PQC_STATUS = 0x0000000000000000000000000000000000000a02;

    KavachTreasury public t;
    MockToken public token;
    MockPQCVerify verifier;
    MockPQCStatus status;

    address ownerAcct = address(0xA11CE);
    address agent = address(0xA6E47);
    address public payeeA = address(0xB0B);
    address public payeeB = address(0xCA201);
    address public attacker = address(0xBAD);
    bytes pk;
    bytes32 secret = keccak256("owner-secret");

    function setUp() public virtual {
        vm.warp(1_800_000_000);
        vm.etch(PQC_VERIFY, address(new MockPQCVerify()).code);
        vm.etch(PQC_STATUS, address(new MockPQCStatus()).code);
        verifier = MockPQCVerify(PQC_VERIFY);
        status = MockPQCStatus(PQC_STATUS);
        pk = new bytes(2592);
        for (uint256 i = 0; i < 2592; i++) pk[i] = bytes1(uint8(uint256(keccak256(abi.encode("pk", i))) & 0xff));
        verifier.setSecret(pk, secret);
        status.set(ownerAcct, true, 1, pk, true);
        t = new KavachTreasury(pk, ownerAcct, agent);
        token = new MockToken();
        token.mint(address(this), 1_000_000e6);
        token.approve(address(t), type(uint256).max);
        t.depositToken(address(token), 1_000_000e6);
        vm.deal(address(t), 100 ether);
    }

    function _sig(uint8 action, uint256 deadline, bytes32 payload) internal view returns (bytes memory) {
        return verifier.sign(secret, pk, t.messageFor(action, t.ownerNonce(), deadline, payload));
    }

    function _payees2() internal view returns (address[] memory p) {
        p = new address[](2);
        p[0] = payeeA;
        p[1] = payeeB;
    }

    /// Sets mandate: asset=token, perPayment 30e6, budget 100e6, dailyCap 60e6, valid for a day. Returns its id.
    function _setMandate() internal returns (uint64 id) {
        address[] memory p = _payees2();
        uint256 deadline = block.timestamp + 1 hours;
        bytes32 payload = keccak256(abi.encode(address(token), uint128(30e6), uint128(100e6), uint128(60e6), uint64(block.timestamp), uint64(block.timestamp + 1 days), p));
        bytes memory sig = _sig(t.ACTION_SET_MANDATE(), deadline, payload);
        id = t.setMandate(address(token), 30e6, 100e6, 60e6, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, deadline, pk, sig);
    }
}
