# 060: Test cases, delivery prices by region (storefront)

Run 2026-12-14: 1,398 unit tests, type check, lint, format, production build; browser on the production build with a local
backend and database (375 px first, then 1440; sideways scroll checked on every page opened). Prices used were made up.

| # | Case | Result |
|---|---|---|
| S1 | Switch off: cart and methods as before; the province still starts on "Select province" | ✅ browser |
| A1 | Admin: switch blocked and missing regions named; seven cards for Standard, none for Overnight | ✅ browser |
| A2 | Admin: an offered region without a time is marked; saving all seven frees the switch | ✅ browser |
| A3 | Admin: with the switch on, leaving Gilgit-Baltistan without a method is refused | ✅ browser |
| C1 | Cart: "Delivery charges will be calculated at checkout", total before delivery, no amount | ✅ browser |
| C2 | Checkout before a province: prompt, no charge; Continue refused and the field focused | ✅ browser |
| C3 | Each of the eight regions: own charge and total; Overnight for Karachi only | ✅ browser |
| C4 | Karachi fixes the city; progress bar for Karachi, none for Punjab | ✅ browser |
| C5 | Overnight chosen, then Punjab: Standard is selected, with a note | ✅ browser |
| C6 | Reload keeps the province a guest chose | ✅ browser |
| C7 | Cash-on-delivery order to Lahore: review total equals the stored total, region stored | ✅ browser |
| C8 | Saved "Sindh / Lahore" address is asked about once and corrected | ✅ browser |
| C9 | Confirmed Sindh is remembered; an area of Karachi moves to the street address | ✅ unit |
| C10 | Changing region never shows the last region's charge, or "Free", while prices refresh | ✅ unit |
| R1 | Resumed checkout: with a province, without one, and with a method the region does not have | ✅ browser |
| B1 | Address book: prompt first; Karachi fills and fixes the city | ✅ browser |
| M1 | Manual order: method locked until a province is chosen, then that region's price | ✅ browser (order not saved) |
| W1 | Home, product, shipping page and FAQ say "in Karachi", and change at once when the switch is flipped | ✅ browser |
| L1 | Live check per region after rollout | ⬜ rollout |

Not checked: a real phone, and a signed-in order placed to the end.
