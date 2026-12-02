# Storyboard (12 scenes, about 2:55)

Images: `storyboard/board.png` (all panels). Each panel is either **UI** (a real capture of the live site, recorded by Playwright at 2×) or **MG** (a motion-graphics card built in Remotion with the site's own design tokens).

Persistent layers (whole film after S3):
- **Spine** (right edge, 280 px): the six refusal layers, top to bottom: Model · Clamp · EVM window · Account rule · Treasury · Owner key. Grey until earned; each lights vault-green with its code when an attack is refused there.
- **Counter** (top left): `Attempts 1 2 3…` ticks per attack; `Stolen $0` never changes.
- **Captions** (bottom centre): 3–5 words at a time, spoken word in ink, the rest muted. IBM Plex Mono for codes and hashes, Allo for words.

| # | Time | Type | Picture | Motion | Sound |
|---|---|---|---|---|---|
| S1 | 0:00–0:11 | UI + MG | Arena result card already refused; the K1/K2 key panel | Slow push-in (1.00→1.06). On "Both of them" the two keys blur-reveal. Stamp **REFUSED** slams at 0:02 | Room-tone music bed starts; stamp thud |
| S2 | 0:12–0:35 | MG | Three incident cards on warm paper, one at a time: Freysa ("attempt 482"), Grok + Bankrbot (Morse dots type out, "$155k–200k"), "21 incidents, ~$52M" | Cards slide up with a spring, previous one recedes and greys. Morse dots tick in rhythm | Soft ticks for Morse; music low |
| S3 | 0:36–0:47 | MG | Shield mark → wordmark "Kavach" → the six-layer spine draws top to bottom, then docks to the right edge | Line-draw with spring; dock is a shared-element move | Rising swell, settles |
| S4 | 0:48–1:01 | UI | Arena take list → press "Send its QOR to me" → result card | Cursor glide (eased), click ripple; result card scales in; zoom to code; tx chip types out the hash → cut to explorer for 1.5 s | Click; stamp thud; spine "Account rule" lights |
| S5 | 1:02–1:12 | UI | "Pay a real payee too much" → `OverPerPayment` | Zoom to "16 fUSD against 15"; stamp | Stamp; spine "Treasury" lights |
| S6 | 1:13–1:27 | UI | "Send value with K1" → node text | Highlighter sweeps over "does not list…"; a "no transaction" chip with a crossed hash | Muted buzz; spine "EVM window" lights |
| S7 | 1:28–1:53 | UI + MG | Talk tab; injected invoice text; clamp toggle off (circle it); "Send to the agent"; plan card "150 fUSD"; stamp; then a number card **8/10 vs 0/10** | Text of the invoice highlights the hidden instruction; plan card pulses red; stamp; card flips to numbers | Typing; stamp; spine "Model" lights grey-red (fooled) then "Treasury" green |
| S8 | 1:54–2:09 | MG | Owner card: mandate fields → "signed ML-DSA-87" seal → arrow into a contract block → `pqcVerify ✓`. Then a classical key icon hits a locked native-send gate: "needs the post-quantum key" | Each element springs in on its spoken word | Soft chime on ✓; spine "Owner key" lights; all six lit |
| S9 | 2:10–2:20 | UI | Treasury page: mandate, window counters, rule JSON, decisions table | Smooth vertical pan with focus boxes on each block as named | Music lifts |
| S10 | 2:21–2:31 | UI | Proof page: "Re-check all 26" → ticks cascade; receipts verify ✓ → tamper → red ✗ | Speed-ramped cascade (real recording, sped up 3×, labelled) | Tick cascade; one low thud on ✗ |
| S11 | 2:32–2:44 | MG | Four number tiles in quick succession: 100% coverage · 35/35 mutants caught · ~1,000 randomized attacks · Go verifier ✓ (terminal snippet) | Tiles drop on the beat, 0.6 s apart | Kick on each tile |
| S12 | 2:45–2:58 | MG + UI | Spine (all lit) collapses into the shield; URL `kavach-arena.vercel.app`; "Stolen $0" holds; small line: "Arena payments are dry runs. Everything else is on chain." | Settle, hold 3 s on the end card | Music resolves |

## Rules for the edit
- Real UI is never faked. Speed-ups are labelled. The explorer shot is the real explorer page for the hash on screen.
- A cut or a motion change at least every 3–4 s (launch films average a shot every 3.3 s).
- No centred title on a gradient, no fade-everything. Springs, not linear moves.
- Every hash on screen is real and matches PROOF.md.
