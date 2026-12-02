---
doc: current-state
last_updated: 2026-12-02
---
# Current state (real vs mocked)
| Area | State |
|---|---|
| Docs | v1 complete + landing map + build prompt |
| Repo | pnpm monorepo; apps/web = NiryatIQ shell (header, footer, metadata, placeholder landing done; landing components still carry NiryatIQ copy until P7.2); packages stubs; contracts (Foundry, empty) |
| CI | GitHub Actions `ci.yml` green (typecheck, tests, web build, forge) |
| Infra | Neon project `kavach-arena` (`weathered-band-69526312`, aws-ap-southeast-1), `DATABASE_URL` in `.env`, connection tested · Vercel project `kavach-arena` linked from `apps/web` (no deploy yet) · GitHub `Abhishek222983101/kavach-arena` (private, main) |
| Chain | nothing yet (P1) |
