# 019 - Mobile Navigation Redesign

**Created:** 2026-07-20  
**Status:** Implemented  
**Component:** `components/Header.tsx`

## Overview

Redesigned the mobile and tablet navigation from an accordion-style dropdown menu to a modern side drawer (modal) with improved UX, better organization, and enhanced visual hierarchy.

## Changes

### 1. Mobile Header Layout Reorganization

**Previous Layout:**
```
[Logo] ---------------------------- [Search][Cart][Hamburger]
```

**New Layout:**
```
[Hamburger] [Search][Logo] --------------------- [Cart + Badge]
```

#### Header Elements (Mobile & Tablet)
- **Left:** Hamburger menu icon
- **Center-Left:** Small search icon (4x4)
- **Center:** IBD logo
- **Right:** Cart icon with quantity badge

#### Cart Badge
- Displays total quantity of items in cart
- Position: Top-right of cart icon (-top-1, -right-1)
- Style: Navy background, white text, 10px font
- Shows "99+" for quantities over 99
- Visible when `totalCartItems > 0`
- Uses Zustand cart store: `useCartStore((state) => state.totalItems())`

### 2. Side Drawer Menu

Replaced the accordion-style menu (height animation) with a full-height side drawer that slides in from the left.

#### Drawer Specifications
- **Width:** 85vw with max-width of 320px
- **Animation:** Slides from left (x: -100% → 0)
- **Duration:** 300ms with easeInOut
- **Backdrop:** Black overlay at 50% opacity
- **Position:** Fixed, full height
- **Z-index:** 50 (backdrop at 40)

#### Drawer Structure

**Header Section:**
- IBD logo (left)
- Close button (right) - X icon
- Border bottom

**Navigation Section (Scrollable):**
- Home
- Products
- About us
- Orders (only for logged-in users)

**Styling:**
- Active state: Navy text, bold, cream background
- Hover state: Navy text, light gray background
- Rounded corners (rounded-xl)
- Padding: py-3 px-4

**Account Section (Fixed Bottom):**
- Border top separator
- "MY ACCOUNT" label (uppercase, gray, small)

**For Logged-in Users:**
- Profile card with:
  - Profile icon
  - User name or email
  - "View profile" subtitle
  - Gray background with hover effect
  - Links to `/user`
- Logout button:
  - Border style
  - Calls `signOut({ callbackUrl: '/' })`
  - Closes drawer before logout

**For Guests:**
- Login button (border style)
- Sign Up button (navy background, primary CTA)
- Both full width, stacked vertically

### 3. Desktop Navigation

**No changes to desktop navigation**, but added cart badge for consistency:
- Cart icon now shows quantity badge on desktop too
- Same styling as mobile badge

### 4. Animations & Transitions

**Drawer:**
- Entry: Slides from -100% to 0 (left edge)
- Exit: Slides back to -100%
- Duration: 300ms easeInOut

**Backdrop:**
- Fade in/out: 250ms
- Click to close

**Hamburger Icon:**
- Transforms to X when menu is open
- Smooth 300ms transitions on all bars

### 5. Accessibility

- `aria-label` on hamburger: "Toggle navigation menu"
- `aria-expanded` on hamburger: reflects `menuOpen` state
- `aria-label` on close button: "Close menu"
- `aria-label` on search: "Search"
- `aria-label` on cart: "Shopping Cart"
- Keyboard support: ESC key closes search modal (existing)

### 6. Responsive Breakpoints

- **Mobile & Tablet (< md):** Side drawer navigation
- **Desktop (≥ md):** Horizontal navigation bar (unchanged)

The drawer is hidden at `md` breakpoint and above using `md:hidden`.

## Technical Implementation

### Dependencies
```typescript
import { signOut } from "next-auth/react";
import { useCartStore } from "@/store/useCartStore";
```

### State Management
```typescript
const cartItems = useCartStore((state) => state.items);
const totalCartItems = useCartStore((state) => state.totalItems());
```

### Cart Badge Component
```tsx
{totalCartItems > 0 && (
  <span className="absolute -top-1 -right-1 bg-ibd-navy text-white text-[10px] font-jaldi font-bold rounded-full w-4.5 h-4.5 flex items-center justify-center">
    {totalCartItems > 99 ? '99+' : totalCartItems}
  </span>
)}
```

### Drawer Animation
```tsx
<motion.div
  key="drawer-menu"
  initial={{ x: "-100%" }}
  animate={{ x: 0 }}
  exit={{ x: "-100%" }}
  transition={{ duration: 0.3, ease: "easeInOut" }}
  className="fixed top-0 left-0 bottom-0 w-[85vw] max-w-[320px] bg-white z-50 md:hidden shadow-2xl flex flex-col"
>
```

## User Experience Improvements

1. **Better Space Utilization:** Full-height drawer provides more room for navigation
2. **Clearer Hierarchy:** Two-section layout (navigation vs. account) is more intuitive
3. **Easier Access:** Hamburger on left is more ergonomic for thumb reach
4. **Visual Feedback:** Cart badge provides instant feedback on cart state
5. **Profile Context:** User sees their name/email in the account section
6. **Smooth Transitions:** Professional slide animations enhance perceived quality
7. **Backdrop Dismiss:** Click outside to close is standard mobile UX pattern

## Testing Checklist

- [ ] Drawer slides in/out smoothly on mobile
- [ ] Backdrop closes drawer when clicked
- [ ] Close button works
- [ ] All navigation links work and close drawer
- [ ] Cart badge shows correct quantity
- [ ] Cart badge updates when items added/removed
- [ ] Badge displays "99+" for quantities > 99
- [ ] Badge hidden when cart is empty
- [ ] Profile section shows user name for logged-in users
- [ ] Logout button works and redirects to home
- [ ] Login/SignUp buttons show for guests
- [ ] Drawer is hidden on desktop screens
- [ ] Search icon opens search modal
- [ ] Layout is responsive on all mobile devices
- [ ] No layout shift or flashing during load
- [ ] Animation performs smoothly (no jank)

## Browser Compatibility

- Chrome/Edge: ✓
- Safari (iOS): ✓
- Firefox: ✓
- Samsung Internet: ✓

Uses CSS transforms and Framer Motion for animations, which have excellent browser support.

## Performance Considerations

- Drawer content is only rendered when `menuOpen === true` (AnimatePresence)
- Cart store uses Zustand with localStorage persistence
- No unnecessary re-renders - cart selectors are optimized
- `totalCartItems()` is a computed value, not stored state

## Future Enhancements

- Add swipe gesture to open drawer
- Add haptic feedback on mobile
- Animate individual menu items with stagger effect
- Add "Recently Viewed" section in drawer
- Add quick category shortcuts in drawer
- Dark mode support for drawer

## Related Files

- `components/Header.tsx` - Main implementation
- `store/useCartStore.ts` - Cart state management
- `app/user/page.tsx` - Profile/Orders page
- `app/login/page.tsx` - Login page
- `app/register/page.tsx` - Registration page

## Migration Notes

No breaking changes. This is a pure UI enhancement that maintains all existing functionality while improving the mobile experience.
