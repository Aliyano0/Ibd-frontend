# 060: Delivery prices by province and region (storefront)

**Status:** phases 3-5 built 2026-12-14 on `feat/delivery-regions`, not released. What changed from this plan: §7.
Backend half, with the data, price rule, API, rollout and owner decisions:
`ibd-backend/specs/063-delivery-prices-by-region.md`. Progress: `060-Progress.md`.

## 1. Goal

The shop delivers all over Pakistan, and every region has its own delivery charge and time (Karachi and the rest of
Sindh apart). The shopper chooses a province at checkout and then sees the delivery methods, charges and times for it.
The cart shows no delivery amount. The owner edits charges and times in the admin dashboard. Free delivery is Karachi's
existing threshold; other regions have it only if the owner adds a threshold. Cash on delivery is offered everywhere.

## 2. Rules

- Every call goes through a Server Action. The server's quote is the price shown; the browser never decides it.
- With the backend switch `regionalDelivery` off, or absent (older backend), shopper screens behave as today.
- Every screen works from 375 px up; browser-checked at 375 first, then tablet and desktop.
- Before writing code, read the relevant guides in `node_modules/next/dist/docs/` (`AGENTS.md`).

## 3. Screens (switch on)

### 3.1 Cart

- In place of a delivery amount: **"Delivery charges will be calculated at checkout."**
- The total is labelled as goods only ("Total before delivery").
- No free-delivery progress bar or "Rs. X more for free delivery": it depends on the province.

### 3.2 Checkout

- The province list becomes **Province / region** (backend spec §3.1), with "Karachi" and "Sindh (outside Karachi)"
  separate, and an empty first choice, "Select a province". Nothing is preselected for a new address (today it is
  "Sindh"). Choosing Karachi fills the city with "Karachi" and sends province "Sindh". A saved address with a readable
  province selects it.
- **Before a province is chosen:** the delivery step shows **"Select a province first to see delivery options and
  charges."** The order summary shows "Delivery: select a province", the total is goods only, and the order cannot be
  placed. Pressing continue points at the province field.
- **After:** only the methods offered for the region, each with its charge and time. A selected method that is not
  offered there is dropped, with a short note. The free-delivery progress bar appears only when that region and method
  have a threshold (Karachi today; others once the owner adds one).
- **Overnight delivery shows for Karachi only.** Changing the province away from Karachi with Overnight selected
  drops it, with the note above.
- Payment methods, cash on delivery included, are the same in every region.
- Review and totals come from the quote, which carries the destination (`app/actions/quote.ts`, `lib/basketQuote.ts`:
  the destination is part of the request key, so a change of province re-quotes).

### 3.3 Admin → Shipping (admin only)

Per method, one card per region (not a wide table, so it works on phones):

| Card | Fields |
|---|---|
| Karachi | Offered; today's fields: charge, charge below threshold, free-delivery threshold, delivery time |
| Each of the other seven | Offered; delivery charge; delivery time (for example "3-5 business days"); **free delivery from (optional)**, empty at first, with "leave empty for no free delivery" |

- A "Karachi only" method (Overnight) shows only the Karachi card.
- Method settings include "Karachi only" and "Offered in Karachi".
- Cards can be filled in **before** the switch is turned on. The switch sits above, disabled while any region has no
  method, naming the missing ones.

### 3.4 Other screens

| Screen | Change |
|---|---|
| Resumed saved checkout | Province restored from the address; without one, the "select a province" state. A changed charge is reported as today |
| Account address book | Province becomes the same list. A saved address whose province cannot be read asks the shopper to choose |
| Manual order form (staff) | Same list; "Select a province first" until chosen, then that region's methods and fee. The admin's fee override stays |
| Order views (admin, tracking, account) | Show the region beside the delivery fee where the order has one |

## 4. Wording elsewhere

Nothing outside checkout may quote one delivery charge for everyone or say "Karachi only" about the shop.

| Place | Becomes |
|---|---|
| Top banner (`AnnouncementBanner`) | "Delivering all over Pakistan · Free delivery in Karachi over Rs. X", X from the data; the second part goes if Karachi has no threshold |
| `app/shipping-and-returns` | All over Pakistan, with each region's charges, delivery times and any free-delivery threshold, read from the data |
| `app/faq` | All over Pakistan; free delivery in Karachi over Rs. X; charges for other provinces are shown at checkout |
| Home page and product page (free-delivery amount, delivery estimate, descriptions) | Free delivery said only "in Karachi"; otherwise "Delivery charges are calculated at checkout" |
| Product structured data (`ProductSchema`, which states one delivery price) | States no price |

With the switch off all of these stay as today. `lib/shipping.ts` keeps one rule for charges, taking a region.

## 5. Phases

Backend spec §4: phase 3 (admin dashboard), phase 4 (shopper screens and manual orders), phase 5 (wording).

## 6. Planned checks

- Unit: cart note and goods-only total; the "select a province" state; which methods are shown per region; request key
  includes the destination; switch off matches today.
- Browser, 375 px first:
  - cart; checkout before and after choosing a province;
  - Karachi against Sindh outside Karachi, and two other provinces, each with its own charge and time;
  - free delivery in Karachi at its threshold; none elsewhere until a threshold is added in the dashboard, then at it;
  - Overnight shown for Karachi and no other region; change province after choosing a method;
  - cash on delivery outside Karachi; saved address; resumed checkout with and without a province; manual order;
  - dashboard: edit a charge and time and see checkout follow; leave the threshold empty; wrong roles.
- The total on the review step equals the placed order's total.
- Format, typecheck, lint, tests, production build.

## 7. Changes made while building (2026-12-14)

- **No default province** (owner): every address form starts on "Select province", whether the switch is on or off. A guest
  form saved in the browser before this release drops its old "Sindh".
- **Rural note** (owner): "Rural area? Please message us on WhatsApp before ordering, to check delivery availability and
  payment options." Under the province at checkout (not for Karachi), on the shipping page and in the FAQ.
- **Old saved addresses:** a saved address that says Sindh, with a city other than Karachi, has its province asked for at
  checkout. Another province corrects the saved address; "Sindh" is remembered in that browser.
- **Karachi** fixes the city field, at checkout, in the address book and on manual orders.
- **Product structured data** keeps its delivery price, which is labelled as Karachi's (§4 said to remove it).
- `methodsForRegion` gives each method its region's price and time, so price, progress-bar and method components did not
  need to learn about regions.
