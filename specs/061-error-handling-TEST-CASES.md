# Spec 061 test cases

## §1 Admin order list

Local production build, local backend, temporary local database.

| # | Case | Result |
|---|---|---|
| 1 | Collect with the request failing: message shown, question stays open, nothing unhandled, nothing for Sentry | ✅ |
| 2 | Same dialog with the network back: collected, dialog closes | ✅ |
| 3 | Collect after the session ended: nothing unhandled | ✅ |
| 4 | Copy ID without a clipboard: message | ✅ unit |
| 5 | Site unreachable: return to tab, Refresh, Update Status, Save Note, Log out: nothing unhandled | ✅ |
| 6 | Case 1 at 375px | ✅ |
