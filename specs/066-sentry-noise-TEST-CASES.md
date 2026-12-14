# 066: Test cases — Sentry reports only the shop's own errors

Unit: `tests/unit/sentry-noise.test.ts`. The rest ran on a production build with every call to Sentry counted and blocked.

| # | Do | Expect | Result 2026-12-14 |
|---|---|---|---|
| 1 | Server errors, `AUTH_URL` = the live address | Calls to Sentry | ✅ 14 |
| 2 | Same errors, `AUTH_URL` = localhost | None | ✅ 0 |
| 3 | Error from our script, page on `localhost` | Not sent | ✅ |
| 4 | Error from our script, page on another host | Sent | ✅ |
| 5 | Error from `/executors/200.js`, page on another host | Not sent | ✅ |
| 6 | Error from the payment script, or with no stack | Sent | ✅ unit |
| 7 | Neither address set | Reporting stays on | ✅ unit |
