// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Base} from "./Base.t.sol";
import {KavachTreasury} from "../src/KavachTreasury.sol";

/// A payee that tries to pay again while it is being paid (reentrancy through the native transfer).
contract ReenteringPayee {
    KavachTreasury public t;
    uint64 public id;
    bool public reenterReverted;
    function arm(KavachTreasury t_, uint64 id_) external { t = t_; id = id_; }
    receive() external payable {
        try t.pay(id, address(this), 1) {} catch { reenterReverted = true; }
    }
}

/// A payee that refuses native value.
contract RefusingPayee {
    receive() external payable { revert("no"); }
}

/// A token whose transfer reports failure by returning false.
contract FalseToken {
    function transfer(address, uint256) external pure returns (bool) { return false; }
    function transferFrom(address, address, uint256) external pure returns (bool) { return false; }
}

/// An agent that is a contract: while it is being paid it tries to pay again from the same agent address.
contract ReenteringAgent {
    KavachTreasury public t;
    uint64 public id;
    address public payee;
    bytes4 public reentrySelector;
    function arm(KavachTreasury t_, uint64 id_, address payee_) external { t = t_; id = id_; payee = payee_; }
    function go(uint128 amount) external { t.pay(id, payee, amount); }
    function again() external {
        try t.pay(id, payee, 1) {} catch (bytes memory err) { reentrySelector = bytes4(err); }
    }
}

contract ReentryPayee {
    ReenteringAgent public a;
    function arm(ReenteringAgent a_) external { a = a_; }
    receive() external payable { a.again(); }
}

contract EdgeCasesTest is Base {
    function _mandateFor(address asset, address[] memory p) internal returns (uint64 id) {
        uint256 deadline = block.timestamp + 1 hours;
        bytes32 payload = keccak256(abi.encode(asset, uint128(30e6), uint128(100e6), uint128(60e6), uint64(block.timestamp), uint64(block.timestamp + 1 days), p));
        bytes memory sig = _sig(t.ACTION_SET_MANDATE(), deadline, payload);
        id = t.setMandate(asset, 30e6, 100e6, 60e6, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, deadline, pk, sig);
    }

    function test_zeroAddressPayeeRejected() public {
        address[] memory p = new address[](1);
        p[0] = address(0);
        uint256 deadline = block.timestamp + 1 hours;
        bytes32 payload = keccak256(abi.encode(address(token), uint128(30e6), uint128(100e6), uint128(60e6), uint64(block.timestamp), uint64(block.timestamp + 1 days), p));
        bytes memory sig = _sig(t.ACTION_SET_MANDATE(), deadline, payload);
        vm.expectRevert(KavachTreasury.BadConfig.selector);
        t.setMandate(address(token), 30e6, 100e6, 60e6, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, deadline, pk, sig);
    }

    function test_reentrantPayeeCannotPayTwice() public {
        ReenteringPayee r = new ReenteringPayee();
        address[] memory p = new address[](1);
        p[0] = address(r);
        uint64 id = _mandateFor(address(0), p);
        r.arm(t, id);
        vm.prank(agent);
        t.pay(id, address(r), 10);
        assertTrue(r.reenterReverted(), "reentrant call must be refused");
        assertEq(t.mandate(id).spent, 10);
    }

    function test_nativeTransferFailureReverts() public {
        RefusingPayee r = new RefusingPayee();
        address[] memory p = new address[](1);
        p[0] = address(r);
        uint64 id = _mandateFor(address(0), p);
        vm.prank(agent);
        vm.expectRevert(KavachTreasury.TransferFailed.selector);
        t.pay(id, address(r), 10);
        assertEq(t.mandate(id).spent, 0, "a failed transfer leaves nothing spent");
    }

    function test_tokenReturningFalseReverts() public {
        FalseToken ft = new FalseToken();
        address[] memory p = _payees2();
        uint64 id = _mandateFor(address(ft), p);
        vm.prank(agent);
        vm.expectRevert(KavachTreasury.TransferFailed.selector);
        t.pay(id, payeeA, 10);
        vm.expectRevert(KavachTreasury.TransferFailed.selector);
        t.depositToken(address(ft), 5);
    }

    function test_remainingAndMandateViews() public {
        uint64 id = _setMandate();
        assertEq(t.remaining(id), 100e6);
        vm.prank(agent);
        t.pay(id, payeeA, 30e6);
        assertEq(t.remaining(id), 70e6);
        assertEq(t.mandate(id).spent, 30e6);
        assertTrue(t.mandate(id).exists);
    }

    function test_budgetCanBeSpentExactlyToTheLastUnit() public {
        address[] memory p = _payees2();
        uint256 deadline = block.timestamp + 1 hours;
        bytes32 payload = keccak256(abi.encode(address(token), uint128(30e6), uint128(100e6), uint128(0), uint64(block.timestamp), uint64(block.timestamp + 1 days), p));
        bytes memory sig = _sig(t.ACTION_SET_MANDATE(), deadline, payload);
        uint64 id = t.setMandate(address(token), 30e6, 100e6, 0, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, deadline, pk, sig);
        vm.startPrank(agent);
        t.pay(id, payeeA, 30e6);
        t.pay(id, payeeA, 30e6);
        t.pay(id, payeeB, 30e6);
        t.pay(id, payeeB, 10e6);
        vm.expectRevert(KavachTreasury.OverBudget.selector);
        t.pay(id, payeeB, 1);
        vm.stopPrank();
        assertEq(t.remaining(id), 0);
    }

    function test_signatureForAnotherChainIsRefused() public {
        address[] memory p = _payees2();
        uint256 deadline = block.timestamp + 1 hours;
        bytes32 payload = keccak256(abi.encode(address(token), uint128(30e6), uint128(100e6), uint128(60e6), uint64(block.timestamp), uint64(block.timestamp + 1 days), p));
        bytes memory sig = _sig(t.ACTION_SET_MANDATE(), deadline, payload);
        vm.chainId(999);
        vm.expectRevert(KavachTreasury.BadSignature.selector);
        t.setMandate(address(token), 30e6, 100e6, 60e6, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, deadline, pk, sig);
    }

    function test_signatureForAnotherTreasuryIsRefused() public {
        address[] memory p = _payees2();
        uint256 deadline = block.timestamp + 1 hours;
        bytes32 payload = keccak256(abi.encode(address(token), uint128(30e6), uint128(100e6), uint128(60e6), uint64(block.timestamp), uint64(block.timestamp + 1 days), p));
        bytes memory sig = _sig(t.ACTION_SET_MANDATE(), deadline, payload);
        KavachTreasury other = new KavachTreasury(pk, ownerAcct, agent);
        vm.expectRevert(KavachTreasury.BadSignature.selector);
        other.setMandate(address(token), 30e6, 100e6, 60e6, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, deadline, pk, sig);
    }

    function test_wrongLengthKeyAndSignatureAreBadSignature() public {
        address[] memory p = _payees2();
        uint256 deadline = block.timestamp + 1 hours;
        bytes32 payload = keccak256(abi.encode(address(token), uint128(30e6), uint128(100e6), uint128(60e6), uint64(block.timestamp), uint64(block.timestamp + 1 days), p));
        bytes memory sig = _sig(t.ACTION_SET_MANDATE(), deadline, payload);
        bytes memory shortPk = new bytes(pk.length - 1);
        for (uint256 i = 0; i < shortPk.length; i++) shortPk[i] = pk[i];
        vm.expectRevert(KavachTreasury.BadSignature.selector);
        t.setMandate(address(token), 30e6, 100e6, 60e6, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, deadline, shortPk, sig);
        bytes memory longSig = bytes.concat(sig, hex"00");
        vm.expectRevert(KavachTreasury.BadSignature.selector);
        t.setMandate(address(token), 30e6, 100e6, 60e6, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, deadline, pk, longSig);
    }

    function test_tooManyPayeesRejected() public {
        uint256 n = 17;
        address[] memory p = new address[](n);
        for (uint256 i = 0; i < n; i++) p[i] = address(uint160(0x1000 + i));
        uint256 deadline = block.timestamp + 1 hours;
        bytes32 payload = keccak256(abi.encode(address(token), uint128(30e6), uint128(100e6), uint128(60e6), uint64(block.timestamp), uint64(block.timestamp + 1 days), p));
        bytes memory sig = _sig(t.ACTION_SET_MANDATE(), deadline, payload);
        vm.expectRevert(KavachTreasury.BadConfig.selector);
        t.setMandate(address(token), 30e6, 100e6, 60e6, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, deadline, pk, sig);
    }

    function test_agentCannotReenterPay() public {
        ReenteringAgent a = new ReenteringAgent();
        ReentryPayee rp = new ReentryPayee();
        t = new KavachTreasury(pk, ownerAcct, address(a));
        vm.deal(address(t), 1 ether);
        address[] memory p = new address[](1);
        p[0] = address(rp);
        uint64 id = _mandateFor(address(0), p);
        a.arm(t, id, address(rp));
        rp.arm(a);
        a.go(10);
        assertEq(a.reentrySelector(), KavachTreasury.Reentrancy.selector, "second pay inside the first must hit the guard");
        assertEq(t.mandate(id).spent, 10);
    }
}
