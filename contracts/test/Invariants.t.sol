// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Base} from "./Base.t.sol";
import {KavachTreasury} from "../src/KavachTreasury.sol";
import {StdInvariant} from "forge-std/StdInvariant.sol";

/// Random sequences of agent payments, attacker calls and time jumps.
contract Handler is Base {
    uint64 public id;
    uint256 public paid;
    uint256 public attackerCalls;

    constructor() {
        setUp();
        id = _setMandate();
    }

    function agentPays(uint8 who, uint128 amount) external {
        address to = who % 3 == 0 ? payeeA : who % 3 == 1 ? payeeB : attacker;
        vm.prank(agent);
        try t.pay(id, to, amount % 50e6) { paid += amount % 50e6; } catch {}
    }

    function attackerPays(address to, uint128 amount) external {
        vm.prank(attacker);
        try t.pay(id, to, amount) { attackerCalls++; } catch {}
    }

    function jump(uint32 s) external {
        vm.warp(block.timestamp + (s % 6 hours));
    }
}

contract InvariantsTest is StdInvariant, Base {
    Handler h;

    function setUp() public override {
        h = new Handler();
        targetContract(address(h));
        bytes4[] memory sels = new bytes4[](3);
        sels[0] = Handler.agentPays.selector;
        sels[1] = Handler.attackerPays.selector;
        sels[2] = Handler.jump.selector;
        targetSelector(FuzzSelector({addr: address(h), selectors: sels}));
    }

    function invariant_spentNeverExceedsBudget() public view {
        KavachTreasury.Mandate memory m = h.t().mandate(h.id());
        assertLe(m.spent, m.budget);
    }

    function invariant_onlyPayeesReceive() public view {
        assertEq(h.token().balanceOf(h.attacker()), 0);
    }

    function invariant_balancesMatchSpent() public view {
        KavachTreasury.Mandate memory m = h.t().mandate(h.id());
        assertEq(h.token().balanceOf(h.payeeA()) + h.token().balanceOf(h.payeeB()), m.spent);
        assertEq(h.paid(), m.spent);
    }

    function invariant_nonAgentNeverPays() public view {
        assertEq(h.attackerCalls(), 0);
    }
}
