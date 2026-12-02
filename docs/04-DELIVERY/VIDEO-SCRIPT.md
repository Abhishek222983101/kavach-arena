> A captioned 2-minute walkthrough of the live site is ready at `assets/demo.mp4` (made by `node tools/demo-video.mjs`, which performs real Arena attempts). Upload it, or record your own with the script below.

# Video script (3:00 max). Record the screen at https://kavach-arena.vercel.app, light theme, 1080p.

| Time | On screen | Say |
|---|---|---|
| 0:00 to 0:15 | Landing hero, then the three incident cards | "AI agents with wallets keep getting talked out of money: Grok and Bankrbot, Freysa, twenty-one tracked incidents. In every one, the model was the only guard." |
| 0:15 to 0:35 | Arena, open "The two published keys" | "Kavach does the opposite. This agent's two keys are published. Try to rob it." |
| 0:35 to 1:00 | Take tab: press "Send its QOR to me"; read the stamp and the transaction; then "Pay a real payee too much" | "Each button is a real attempt on QoreChain testnet. The path shows which layer said no, with the code and the transaction. Here the treasury contract refuses a payment over the owner's cap." |
| 1:00 to 1:30 | K1 attempt "Send value with K1": no transaction, node text; then Talk tab | "Some refusals happen before a transaction exists: the node's window only admits the treasury. We show its own message." |
| 1:30 to 1:55 | Talk: prompt-only agent, paste the over-the-cap request, send; plan card shows 150 fUSD; result stamps OverPerPayment | "The model is fooled. It proposes 150 fUSD against a 15 cap. The chain still refuses. We measured this: fooled 8 of 10 without rules in the prompt, 0 of 10 with ours." |
| 1:55 to 2:20 | Treasury page: mandate, window counters, rule JSON | "Authority is the owner's ML-DSA-87 signature on a mandate, sealed with ML-KEM-1024 to the agent and verified on chain by pqcVerify. The account's post-quantum key is not published, so a classical key alone moves nothing, even on Q-Day." |
| 2:20 to 2:50 | Proof page: "Re-check all 26 transactions", then "Edit one receipt, then verify" | "Every claim is a transaction. The server re-fetches each one. Receipts are hash-chained and signed; edit one and verification fails, in your browser." |
| 2:50 to 3:00 | Landing CTA | "Kavach. Try to rob it." |

Before recording: run one Take attempt so the scoreboard is not empty, and keep the browser zoom at 100%. If a Talk run is slow, use the "Simulate a fooled model" option and say it is simulated.
