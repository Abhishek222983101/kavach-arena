// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Base} from "./Base.t.sol";

/// The TypeScript library (packages/guard) and this contract must build byte-identical messages: the vector file is shared.
contract VectorsTest is Base {
    function test_messageForMatchesTypeScriptVector() public {
        string memory json = vm.readFile("test/vectors/mandate.json");
        address treasury = vm.parseJsonAddress(json, ".treasury");
        uint256 chainId = vm.parseJsonUint(json, ".evmChainId");
        uint8 action = uint8(vm.parseJsonUint(json, ".action"));
        uint64 nonce = uint64(vm.parseJsonUint(json, ".nonce"));
        uint256 deadline = vm.parseJsonUint(json, ".deadline");
        bytes32 payload = vm.parseJsonBytes32(json, ".payload");
        bytes memory expected = vm.parseJsonBytes(json, ".signedBytesHex");
        vm.chainId(chainId);
        vm.etch(treasury, address(t).code); // messageFor reads only address(this), chainid and its arguments
        (bool ok, bytes memory ret) = treasury.staticcall(abi.encodeWithSignature("messageFor(uint8,uint64,uint256,bytes32)", action, nonce, deadline, payload));
        assertTrue(ok);
        bytes memory got = abi.decode(ret, (bytes));
        assertEq(keccak256(got), keccak256(expected));
    }

    function test_payloadHashMatchesTypeScript() public view {
        // the fixed mandate used by packages/guard/scripts/gen-vectors.ts
        address[] memory p = new address[](2);
        p[0] = address(uint160(0xb0b));
        p[1] = address(uint160(0xca201));
        bytes32 h = keccak256(abi.encode(address(0x97143B771D34ddb9130b807b135Ae675A5a963CA), uint128(15_000_000), uint128(30_000_000), uint128(30_000_000), uint64(1_800_000_000), uint64(1_800_086_400), p));
        assertEq(h, vm.parseJsonBytes32(vm.readFile("test/vectors/mandate.json"), ".payload"));
    }
}
