# 066: Sentry reports only the shop's own errors

**Status:** built 2026-12-14. Progress: [066-Progress.md](./066-Progress.md). Tests: [066-sentry-noise-TEST-CASES.md](./066-sentry-noise-TEST-CASES.md).

## 1. Why

On 2026-12-13 and 14 the owner got three error e-mails, none about the shop: one from a visitor's browser extension (`M_ID`, script `/executors/200.js`, which this site does not have) and two from test runs on a developer's computer. A production build reports wherever it runs, because the Sentry address is in the code and only `NODE_ENV` was checked.

## 2. Change (`lib/sentryNoise.ts`)

- **Local runs are silent.** In the browser: the page's address is `localhost` or a home-network address. On the server: `AUTH_URL` or `NEXT_PUBLIC_API_URL` is one. If neither setting says "local", reporting stays on, so a missing setting cannot silence production.
- **Extension errors are dropped** (browser only): the script that failed is an extension's, and so is every other script in the stack except the oldest entry. That one may be ours because Sentry wraps timers and listeners with code from our bundle.

Extension scripts are listed one by one. "Anything that is not ours" would also hide errors of the payment provider's script. Add to the list when a new one shows up.

## 3. Limits

- Vercel preview builds still report, as before.
- An error that passes through several scripts of ours and fails inside an extension is kept.
