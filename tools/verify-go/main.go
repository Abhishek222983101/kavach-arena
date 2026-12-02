// verify-go: an independent, offline-signature check of every native transaction in the proof table.
// For each hash it fetches the raw transaction, the signer's classical key and registered ML-DSA-87 key, and verifies BOTH signatures
// with the QoreChain custody kit (github.com/qorechain/qorechain-custody-kit). Nothing here trusts the Kavach server or its TypeScript code.
//
//	go run . [path/to/proof.json]        (default: ../../evidence/proof.json)
package main

import (
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"time"

	ck "github.com/qorechain/qorechain-custody-kit/code/go"
	qs "github.com/qorechain/qoresign/go"
)

var (
	rest    = env("REST_URL", "https://api-testnet.qore.host")
	rpc     = env("RPC_URL", "https://rpc-testnet.qore.host")
	chainID = env("CHAIN_ID", "qorechain-diana")
	client  = &http.Client{Timeout: 30 * time.Second}
)

func env(k, d string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return d
}

func get(url string, out any) (int, error) {
	for i := 0; i < 5; i++ {
		r, err := client.Get(url)
		if err != nil {
			return 0, err
		}
		b, _ := io.ReadAll(r.Body)
		r.Body.Close()
		if r.StatusCode == 429 {
			time.Sleep(time.Duration(900*(i+1)) * time.Millisecond)
			continue
		}
		if out != nil && len(b) > 0 {
			if err := json.Unmarshal(b, out); err != nil {
				return r.StatusCode, err
			}
		}
		return r.StatusCode, nil
	}
	return 429, fmt.Errorf("rate limited")
}

type proof struct {
	Requirements []struct {
		Items []struct {
			Check string `json:"check"`
			Hash  string `json:"hash"`
			Label string `json:"label"`
		} `json:"items"`
	} `json:"requirements"`
}

func b64(s string) []byte { b, _ := base64.StdEncoding.DecodeString(s); return b }

const registerMsg = "/qorechain.pqc.v1.MsgRegisterPQCKeyV2"

func unhex(v any) []byte { b, _ := ck.FromHex(fmt.Sprint(v)); return b }

// verify returns the signer, the custody-kit result, and for a key-registration transaction the outcome of the proof-of-possession check
// (registration is signed classically; the ML-DSA-87 key proves itself with a proof of possession instead of a hybrid layer).
func verify(hash string) (signer string, res ck.VerifyTxResult, pop string, err error) {
	var rpcTx struct {
		Result struct {
			Tx string `json:"tx"`
		} `json:"result"`
	}
	if _, err = get(rpc+"/tx?hash=0x"+hash, &rpcTx); err != nil || rpcTx.Result.Tx == "" {
		return "", res, "", fmt.Errorf("raw transaction not found")
	}
	raw := b64(rpcTx.Result.Tx)
	if os.Getenv("TAMPER") != "" { // demonstration: change one byte of the transaction; verification must then fail
		raw[len(raw)/3] ^= 0x01
	}
	var tr struct {
		TxResponse struct {
			Events []struct {
				Type       string                        `json:"type"`
				Attributes []struct{ Key, Value string } `json:"attributes"`
			} `json:"events"`
		} `json:"tx_response"`
	}
	if _, err = get(rest+"/cosmos/tx/v1beta1/txs/"+hash, &tr); err != nil {
		return "", res, "", err
	}
	for _, e := range tr.TxResponse.Events {
		for _, a := range e.Attributes {
			if e.Type == "tx" && a.Key == "fee_payer" {
				signer = a.Value
			}
		}
	}
	if signer == "" {
		return "", res, "", fmt.Errorf("no fee payer in events")
	}
	var acc struct {
		Info struct {
			AccountNumber string `json:"account_number"`
			PubKey        struct {
				Type string `json:"@type"`
				Key  string `json:"key"`
			} `json:"pub_key"`
		} `json:"info"`
	}
	if _, err = get(rest+"/cosmos/auth/v1beta1/account_info/"+signer, &acc); err != nil {
		return signer, res, "", err
	}
	var pq struct {
		Found   bool `json:"found"`
		Account struct {
			PublicKey string `json:"public_key"`
		} `json:"account"`
	}
	get(rest+"/qorechain/pqc/v1/account/"+signer, &pq)
	var num uint64
	fmt.Sscanf(acc.Info.AccountNumber, "%d", &num)
	kt := "secp256k1"
	if strings.Contains(acc.Info.PubKey.Type, "ethsecp256k1") {
		kt = "eth_secp256k1"
	}
	args := ck.VerifyTxArgs{TxBytes: raw, ChainID: chainID, AccountNumber: num, ClassicalPublicKey: b64(acc.Info.PubKey.Key), ClassicalKeyType: kt, SignBytesVersion: "either"}
	dec, derr := ck.DecodeTx(raw)
	if derr == nil && len(dec.Messages) > 0 && dec.Messages[0].TypeURL == registerMsg {
		// classical signature through the kit, then the proof of possession through qoresign
		res, err = ck.VerifyTx(args)
		f := dec.Messages[0].Fields
		okPop, perr := qs.VerifyProofOfPossession(chainID, signer, unhex(f["public_key"]), unhex(f["proof_of_possession"]))
		if perr != nil || !okPop {
			return signer, res, "INVALID", err
		}
		return signer, res, "pop-valid", err
	}
	if pq.Found {
		args.PqPublicKey = b64(pq.Account.PublicKey)
	}
	res, err = ck.VerifyTx(args)
	return signer, res, "", err
}

func main() {
	path := "../../evidence/proof.json"
	if len(os.Args) > 1 {
		path = os.Args[1]
	}
	b, err := os.ReadFile(path)
	if err != nil {
		fmt.Println("cannot read", path, err)
		os.Exit(2)
	}
	var p proof
	if err := json.Unmarshal(b, &p); err != nil {
		fmt.Println("bad proof file:", err)
		os.Exit(2)
	}
	seen := map[string]bool{}
	ok, bad, skipped := 0, 0, 0
	fmt.Printf("%-16s %-16s %-9s %-9s %s\n", "tx", "signer", "classical", "ML-DSA-87", "claim")
	for _, r := range p.Requirements {
		for _, it := range r.Items {
			if it.Check != "tx" || strings.HasPrefix(it.Hash, "0x") || seen[it.Hash] {
				if it.Check == "tx" && strings.HasPrefix(it.Hash, "0x") && !seen[it.Hash] {
					skipped++
					seen[it.Hash] = true
				}
				continue
			}
			seen[it.Hash] = true
			signer, res, pop, err := verify(it.Hash)
			pqs := "none"
			if pop != "" {
				pqs = pop
			} else if res.Pq != nil {
				pqs = map[bool]string{true: "valid", false: "INVALID"}[res.Pq.Valid]
			}
			cls := map[bool]string{true: "valid", false: "INVALID"}[res.Classical]
			if err != nil {
				cls, pqs = "error", err.Error()
			}
			short := signer
			if len(short) > 14 {
				short = short[:8] + ".." + short[len(short)-4:]
			}
			valid := err == nil && ((pop == "" && res.Valid && res.Pq != nil && res.Pq.Valid) || (pop == "pop-valid" && res.Classical))
			if valid {
				ok++
			} else {
				bad++
			}
			label := it.Label
			if len(label) > 60 {
				label = label[:60]
			}
			fmt.Printf("%-16s %-16s %-9s %-9s %s\n", it.Hash[:14], short, cls, pqs, label)
			time.Sleep(300 * time.Millisecond)
		}
	}
	fmt.Printf("\n%d native transactions fully valid (secp256k1 + ML-DSA-87; key registrations: secp256k1 + proof of possession), %d not valid, %d EVM transactions skipped (they carry an Ethereum signature, not a hybrid one)\n", ok, bad, skipped)
	if bad > 0 {
		os.Exit(1)
	}
}
