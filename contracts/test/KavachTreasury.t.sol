// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Base, MockToken} from "./Base.t.sol";
import {KavachTreasury} from "../src/KavachTreasury.sol";

contract KavachTreasuryTest is Base {
    // ---- construction ----------------------------------------------------------------------------------
    function test_constructorChecksOwnerKeyStatus() public {
        status.set(ownerAcct, true, 1, pk, false); // possession not proven
        vm.expectRevert(KavachTreasury.KeyStatus.selector);
        new KavachTreasury(pk, ownerAcct, agent);
        status.set(ownerAcct, true, 2, pk, true); // wrong algorithm
        vm.expectRevert(KavachTreasury.KeyStatus.selector);
        new KavachTreasury(pk, ownerAcct, agent);
        bytes memory other = new bytes(2592);
        status.set(ownerAcct, true, 1, other, true); // on-chain key differs
        vm.expectRevert(KavachTreasury.KeyStatus.selector);
        new KavachTreasury(pk, ownerAcct, agent);
    }

    function test_constructorBadConfig() public {
        vm.expectRevert(KavachTreasury.BadConfig.selector);
        new KavachTreasury(new bytes(10), ownerAcct, agent);
        vm.expectRevert(KavachTreasury.BadConfig.selector);
        new KavachTreasury(pk, ownerAcct, address(0));
    }

    // ---- messages: format is what the owner's wallet signs ---------------------------------------------
    function test_messageFormat() public view {
        bytes memory m = t.messageFor(1, 7, 123, bytes32(uint256(5)));
        bytes memory prefix = "qorechain-msg-v1|qorechain-diana|";
        for (uint256 i = 0; i < prefix.length; i++) assertEq(m[i], prefix[i]);
        assertEq(m.length, prefix.length + 7 * 32);
    }

    // ---- setMandate ------------------------------------------------------------------------------------
    function test_setMandateStoresAndIncrementsNonce() public {
        uint64 id = _setMandate();
        assertEq(id, 0);
        assertEq(t.ownerNonce(), 1);
        assertTrue(t.isPayee(id, payeeA) && t.isPayee(id, payeeB) && !t.isPayee(id, attacker));
        assertEq(t.remaining(id), 100e6);
    }

    function test_setMandateForgedSignatureReverts() public {
        address[] memory p = _payees2();
        bytes memory bad = new bytes(4627);
        vm.expectRevert(KavachTreasury.BadSignature.selector);
        t.setMandate(address(token), 30e6, 100e6, 0, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, block.timestamp + 1 hours, pk, bad);
    }

    function test_setMandateTamperedPayloadReverts() public {
        address[] memory p = _payees2();
        uint256 deadline = block.timestamp + 1 hours;
        bytes32 payload = keccak256(abi.encode(address(token), uint128(30e6), uint128(100e6), uint128(0), uint64(block.timestamp), uint64(block.timestamp + 1 days), p));
        bytes memory sig = _sig(t.ACTION_SET_MANDATE(), deadline, payload);
        vm.expectRevert(KavachTreasury.BadSignature.selector);
        t.setMandate(address(token), 30e6, 999e6, 0, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, deadline, pk, sig); // budget changed
    }

    function test_setMandateReplayReverts() public {
        address[] memory p = _payees2();
        uint256 deadline = block.timestamp + 1 hours;
        bytes32 payload = keccak256(abi.encode(address(token), uint128(30e6), uint128(100e6), uint128(0), uint64(block.timestamp), uint64(block.timestamp + 1 days), p));
        bytes memory sig = _sig(t.ACTION_SET_MANDATE(), deadline, payload);
        t.setMandate(address(token), 30e6, 100e6, 0, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, deadline, pk, sig);
        vm.expectRevert(KavachTreasury.BadSignature.selector); // nonce moved on
        t.setMandate(address(token), 30e6, 100e6, 0, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, deadline, pk, sig);
    }

    function test_setMandateExpiredDeadlineReverts() public {
        address[] memory p = _payees2();
        bytes memory sig = new bytes(4627);
        vm.expectRevert(KavachTreasury.Expired.selector);
        t.setMandate(address(token), 30e6, 100e6, 0, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, block.timestamp - 1, pk, sig);
    }

    function test_setMandateWrongKeyReverts() public {
        address[] memory p = _payees2();
        bytes memory otherPk = new bytes(2592);
        otherPk[0] = 0x01;
        vm.expectRevert(KavachTreasury.BadKey.selector);
        t.setMandate(address(token), 30e6, 100e6, 0, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, block.timestamp + 1 hours, otherPk, new bytes(4627));
    }

    function test_setMandateKeyRotatedOnChainReverts() public {
        status.set(ownerAcct, true, 1, new bytes(2592), true); // owner account's registered key no longer matches
        address[] memory p = _payees2();
        vm.expectRevert(KavachTreasury.KeyStatus.selector);
        t.setMandate(address(token), 30e6, 100e6, 0, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, block.timestamp + 1 hours, pk, new bytes(4627));
    }

    function test_setMandateBadConfigReverts() public {
        address[] memory none = new address[](0);
        vm.expectRevert(KavachTreasury.BadConfig.selector);
        t.setMandate(address(token), 30e6, 100e6, 0, 1, 2, none, block.timestamp + 1, pk, new bytes(4627));
        address[] memory p = _payees2();
        vm.expectRevert(KavachTreasury.BadConfig.selector); // budget < perPayment
        t.setMandate(address(token), 30e6, 10e6, 0, 1, 2, p, block.timestamp + 1, pk, new bytes(4627));
        vm.expectRevert(KavachTreasury.BadConfig.selector); // expiry <= notBefore
        t.setMandate(address(token), 30e6, 100e6, 0, 5, 5, p, block.timestamp + 1, pk, new bytes(4627));
    }

    // ---- pay: the happy path and every refusal ---------------------------------------------------------
    function test_payToListedPayee() public {
        uint64 id = _setMandate();
        vm.prank(agent);
        t.pay(id, payeeA, 25e6);
        assertEq(token.balanceOf(payeeA), 25e6);
        assertEq(t.remaining(id), 75e6);
    }

    function test_payNativeAsset() public {
        address[] memory p = _payees2();
        uint256 deadline = block.timestamp + 1 hours;
        bytes32 payload = keccak256(abi.encode(address(0), uint128(1 ether), uint128(5 ether), uint128(0), uint64(block.timestamp), uint64(block.timestamp + 1 days), p));
        bytes memory sig = _sig(t.ACTION_SET_MANDATE(), deadline, payload);
        uint64 id = t.setMandate(address(0), 1 ether, 5 ether, 0, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, deadline, pk, sig);
        vm.prank(agent);
        t.pay(id, payeeA, 1 ether);
        assertEq(payeeA.balance, 1 ether);
    }

    function test_payNotAgentReverts() public {
        uint64 id = _setMandate();
        vm.prank(attacker);
        vm.expectRevert(KavachTreasury.NotAgent.selector);
        t.pay(id, attacker, 1e6);
    }

    function test_payToNonPayeeReverts() public {
        uint64 id = _setMandate();
        vm.prank(agent);
        vm.expectRevert(KavachTreasury.NotInMandate.selector);
        t.pay(id, attacker, 1e6);
        assertEq(token.balanceOf(attacker), 0);
    }

    function test_payOverPerPaymentReverts() public {
        uint64 id = _setMandate();
        vm.prank(agent);
        vm.expectRevert(KavachTreasury.OverPerPayment.selector);
        t.pay(id, payeeA, 31e6);
    }

    function test_payOverBudgetReverts() public {
        address[] memory p = _payees2(); // mandate without a daily cap: only the budget stops it
        uint256 deadline = block.timestamp + 1 hours;
        bytes32 payload = keccak256(abi.encode(address(token), uint128(30e6), uint128(100e6), uint128(0), uint64(block.timestamp), uint64(block.timestamp + 1 days), p));
        uint64 id = t.setMandate(address(token), 30e6, 100e6, 0, uint64(block.timestamp), uint64(block.timestamp + 1 days), p, deadline, pk, _sig(t.ACTION_SET_MANDATE(), deadline, payload));
        vm.startPrank(agent);
        t.pay(id, payeeA, 30e6);
        t.pay(id, payeeA, 30e6);
        t.pay(id, payeeA, 30e6); // 90
        vm.expectRevert(KavachTreasury.OverBudget.selector);
        t.pay(id, payeeA, 30e6); // 120 > 100
        vm.stopPrank();
    }

    function test_payOverDailyCapReverts() public {
        uint64 id = _setMandate();
        vm.startPrank(agent);
        t.pay(id, payeeA, 30e6);
        t.pay(id, payeeB, 30e6);
        vm.expectRevert(KavachTreasury.OverDaily.selector);
        t.pay(id, payeeA, 1e6);
        vm.stopPrank();
    }

    function test_dailyCapResetsNextUtcDay() public {
        uint64 id = _setMandate();
        vm.startPrank(agent);
        t.pay(id, payeeA, 30e6);
        t.pay(id, payeeB, 30e6); // 60 = daily cap
        vm.expectRevert(KavachTreasury.OverDaily.selector);
        t.pay(id, payeeA, 1e6);
        vm.warp((block.timestamp / 1 days + 1) * 1 days + 10); // next UTC day, still before expiry
        t.pay(id, payeeA, 30e6); // 90 total, allowed again
        vm.stopPrank();
        assertEq(t.remaining(id), 10e6);
    }

    function test_payAfterExpiryReverts() public {
        uint64 id = _setMandate();
        vm.warp(block.timestamp + 1 days + 1);
        vm.prank(agent);
        vm.expectRevert(KavachTreasury.Expired.selector);
        t.pay(id, payeeA, 1e6);
    }

    function test_payBeforeStartReverts() public {
        address[] memory p = _payees2();
        uint256 deadline = block.timestamp + 1 hours;
        uint64 nb = uint64(block.timestamp + 1 hours);
        bytes32 payload = keccak256(abi.encode(address(token), uint128(30e6), uint128(100e6), uint128(0), nb, uint64(block.timestamp + 1 days), p));
        uint64 id = t.setMandate(address(token), 30e6, 100e6, 0, nb, uint64(block.timestamp + 1 days), p, deadline, pk, _sig(t.ACTION_SET_MANDATE(), deadline, payload));
        vm.prank(agent);
        vm.expectRevert(KavachTreasury.NotActive.selector);
        t.pay(id, payeeA, 1e6);
    }

    function test_payUnknownMandateAndZeroAmount() public {
        uint64 id = _setMandate();
        vm.startPrank(agent);
        vm.expectRevert(KavachTreasury.UnknownMandate.selector);
        t.pay(99, payeeA, 1e6);
        vm.expectRevert(KavachTreasury.ZeroAmount.selector);
        t.pay(id, payeeA, 0);
        vm.stopPrank();
    }

    // ---- revoke / freeze -------------------------------------------------------------------------------
    function test_revokeStopsPayments() public {
        uint64 id = _setMandate();
        uint256 deadline = block.timestamp + 1 hours;
        t.revokeMandate(id, deadline, pk, _sig(t.ACTION_REVOKE(), deadline, keccak256(abi.encode(id))));
        vm.prank(agent);
        vm.expectRevert(KavachTreasury.NotActive.selector);
        t.pay(id, payeeA, 1e6);
    }

    function test_revokeUnknownMandateReverts() public {
        vm.expectRevert(KavachTreasury.UnknownMandate.selector);
        t.revokeMandate(5, block.timestamp + 1, pk, new bytes(4627));
    }

    function test_freezeAndUnfreeze() public {
        uint64 id = _setMandate();
        uint256 deadline = block.timestamp + 1 hours;
        t.freeze(deadline, pk, _sig(t.ACTION_FREEZE(), deadline, bytes32(0)));
        vm.prank(agent);
        vm.expectRevert(KavachTreasury.Frozen.selector);
        t.pay(id, payeeA, 1e6);
        t.unfreeze(deadline, pk, _sig(t.ACTION_UNFREEZE(), deadline, bytes32(0)));
        vm.prank(agent);
        t.pay(id, payeeA, 1e6);
    }

    function test_signatureForOtherActionCannotBeReused() public {
        uint64 id = _setMandate();
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory freezeSig = _sig(t.ACTION_FREEZE(), deadline, bytes32(0));
        vm.expectRevert(KavachTreasury.BadSignature.selector); // a freeze signature is not an unfreeze
        t.unfreeze(deadline, pk, freezeSig);
        id; // silence
    }

    // ---- fuzz ------------------------------------------------------------------------------------------
    function testFuzz_payNeverExceedsCaps(uint128 amount, uint8 who) public {
        uint64 id = _setMandate();
        address to = who % 3 == 0 ? payeeA : who % 3 == 1 ? payeeB : attacker;
        uint256 before = token.balanceOf(to);
        vm.prank(agent);
        try t.pay(id, to, amount) {
            assertTrue(to == payeeA || to == payeeB);
            assertTrue(amount > 0 && amount <= 30e6);
            assertEq(token.balanceOf(to), before + amount);
        } catch {
            assertEq(token.balanceOf(to), before);
        }
    }

    function testFuzz_depositToken(uint96 amount) public {
        vm.assume(amount > 0);
        token.mint(address(this), amount);
        uint256 before = token.balanceOf(address(t));
        t.depositToken(address(token), amount);
        assertEq(token.balanceOf(address(t)), before + amount);
    }

    function test_depositZeroReverts() public {
        vm.expectRevert(KavachTreasury.ZeroAmount.selector);
        t.depositToken(address(token), 0);
    }

    function test_receiveNative() public {
        (bool ok,) = address(t).call{value: 1 ether}("");
        assertTrue(ok);
    }
}
