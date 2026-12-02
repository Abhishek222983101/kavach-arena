// MsgConvertCoin (/cosmos.evm.erc20.v1): bank coin -> ERC-20 form. Not in the SDK registry, so encoded here (fields: coin=1, receiver=2, sender=3).
import { qorechainRegistry } from "@qorechain/sdk";

const te = new TextEncoder();
const varint = (n: number) => { const o: number[] = []; while (n > 127) { o.push((n & 127) | 128); n >>>= 7; } o.push(n); return o; };
const lenField = (num: number, b: Uint8Array) => [(num << 3) | 2, ...varint(b.length), ...b];
const strField = (num: number, s: string) => lenField(num, te.encode(s));

export const CONVERT_COIN_TYPE_URL = "/cosmos.evm.erc20.v1.MsgConvertCoin";
const MsgConvertCoinType = {
  fromPartial: (o: any) => o,
  decode: () => { throw new Error("decode not needed"); },
  encode: (m: { coin: { denom: string; amount: string }; receiver: string; sender: string }) => ({
    finish: () => {
      const coin = Uint8Array.from([...strField(1, m.coin.denom), ...strField(2, m.coin.amount)]);
      return Uint8Array.from([...lenField(1, coin), ...strField(2, m.receiver), ...strField(3, m.sender)]);
    },
  }),
};
export const kavachRegistry = qorechainRegistry([[CONVERT_COIN_TYPE_URL, MsgConvertCoinType as any]]);
export const convertCoinMsg = (sender: string, receiver: string, denom: string, amount: string) =>
  ({ typeUrl: CONVERT_COIN_TYPE_URL, value: { coin: { denom, amount }, receiver, sender } });
