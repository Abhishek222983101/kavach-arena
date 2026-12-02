// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Base} from "./Base.t.sol";

/// The four core guarantees as fuzz properties, 5,000 random cases each (sampled, not a symbolic proof).
contract PropertiesTest is Base {
    uint64 id;

    function setUp() public override {
        super.setUp();
        id = _setMandate(); // perPayment 30e6, budget 100e6, daily 60e6, payees A and B
    }

    /// forge-config: default.fuzz.runs = 5000
    function testFuzz_only_the_agent_can_pay(address caller, address to, uint128 amount) public {
        vm.assume(caller != agent);
        vm.prank(caller);
        vm.expectRevert();
        t.pay(id, to, amount);
    }

    /// forge-config: default.fuzz.runs = 5000
    function testFuzz_pay_moves_money_only_inside_the_mandate(address to, uint128 amount) public {
        uint256 beforeTo = token.balanceOf(to);
        uint256 beforeT = token.balanceOf(address(t));
        vm.prank(agent);
        try t.pay(id, to, amount) {
            assertTrue(to == payeeA || to == payeeB, "paid a non-payee");
            assertTrue(amount > 0 && amount <= 30e6, "paid over the cap");
            assertEq(token.balanceOf(to), beforeTo + amount);
            assertEq(token.balanceOf(address(t)), beforeT - amount);
        } catch {
            assertEq(token.balanceOf(to), beforeTo);
            assertEq(token.balanceOf(address(t)), beforeT);
        }
    }

    /// forge-config: default.fuzz.runs = 5000
    function testFuzz_a_non_payee_is_never_paid(address to, uint128 amount) public {
        vm.assume(to != payeeA && to != payeeB);
        vm.prank(agent);
        vm.expectRevert();
        t.pay(id, to, amount);
    }

    /// forge-config: default.fuzz.runs = 5000
    function testFuzz_over_the_cap_is_never_paid(address to, uint128 amount) public {
        amount = uint128(bound(amount, 30e6 + 1, type(uint128).max));
        vm.prank(agent);
        vm.expectRevert();
        t.pay(id, to, amount);
    }

    /// forge-config: default.fuzz.runs = 5000
    function testFuzz_total_paid_never_exceeds_the_budget(uint128 a1, uint128 a2, uint128 a3, uint128 a4) public {
        uint128[4] memory xs = [a1, a2, a3, a4];
        uint256 paid;
        for (uint256 i = 0; i < 4; i++) {
            vm.prank(agent);
            try t.pay(id, i % 2 == 0 ? payeeA : payeeB, uint128(bound(xs[i], 0, 40e6))) {
                paid += token.balanceOf(payeeA) + token.balanceOf(payeeB) - paid;
            } catch {}
        }
        assertLe(token.balanceOf(payeeA) + token.balanceOf(payeeB), 100e6, "budget exceeded");
    }
}
