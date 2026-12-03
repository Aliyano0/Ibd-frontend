# 057 — Progress: API host move (storefront half)

Spec: [057-api-host-migration.md](./057-api-host-migration.md) · Backend: `ibd-backend/specs/060-Progress.md`

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 1. Impact review | Where the storefront uses the API address | ✅ done | 2026-12-03 | Only `NEXT_PUBLIC_API_URL`; needs a rebuild (§1) |
| 2. Repeated-code audit | Read-only | ✅ done | 2026-12-03 | 20.7 %; 8 candidates (§3), each its own spec |
| 3. Vercel switch | Change the variable, redeploy | ⬜ owner | | After backend 060 §6 cutover steps 1 to 3 |
| 4. Checks after the switch | §2 | ⬜ | | |
