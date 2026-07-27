# 025 - React Performance Fixes - Technical Specifications

**Date:** 2026-07-26  
**Status:** 📋 Specification Phase  
**Priority:** P0 (Critical - Performance Impact)  
**Parent:** `025-react-performance-audit.md`

---

## Overview

This document provides detailed technical specifications for fixing the 12 performance violations identified in the React Performance Audit. Each fix includes exact code changes, testing requirements, and rollback procedures.

---

## Table of Contents

1. [P0 Fixes - Week 1 (Critical)](#p0-fixes---week-1-critical)
2. [P1 Fixes - Week 2 (High Priority)](#p1-fixes---week-2-high-priority)
3. [P2 Fixes - Week 3 (Medium Priority)](#p2-fixes---week-3-medium-priority)
4. [Testing Requirements](#testing-requirements)
5. [Rollback Procedures](#rollback-procedures)

---

## P0 Fixes - Week 1 (Critical)

### Fix 1: Memoize Product Card Components

**Violation:** `rerender-memo`  
**Priority:** P0  
**Effort:** 2 hours  
**Files:** 3

#### Affected Files
1. `components/ProductCarouselCard.tsx`
2. `components/ProductGridCard.tsx`
3. `components/ProductListCard.tsx`

#### Technical Specification

**Before:**
```tsx
export default function ProductCarouselCard({ product, index }: { product: Product; index: number }) {
  const [isHovered, setIsHovered] = useState(false);
  // component code
}
```

**After:**
```tsx
import { memo } from 'react';

export default memo(function ProductCarouselCard({ product, index }: { product: Product; index: number }) {
  const [isHovered, setIsHovered] = useState(false);
  // component code
}, (prevProps, nextProps) => {
  // Custom comparison for shallow equality
  return (
    prevProps.product.id === nextProps.product.id &&
    prevProps.product.price === nextProps.product.price &&
    prevProps.product.inStock === nextProps.product.inStock &&
    prevProps.product.images === nextProps.product.images &&
    prevProps.index === nextProps.index
  );
});
```

#### Implementation Steps
1. Import `memo` from 'react' at top of file
2. Wrap component function with `memo()`
3. Add custom comparison function for `product` object
4. Test re-render behavior with React DevTools Profiler

#### Testing Requirements
- ✓ Component renders correctly
- ✓ Hover animations work
- ✓ Add to cart functionality intact
- ✓ Wishlist toggle works
- ✓ Re-renders ONLY when product.id or relevant props change
- ✓ Does NOT re-render when parent state changes

#### Performance Validation
```tsx
// Test with React DevTools Profiler
// Before: 20 cards re-render on cart update
// After: 0-1 cards re-render on cart update
```

#### Rollback
```bash
git revert <commit-hash>
# Or manually remove memo() wrapper
```

---

### Fix 2: Hoist Animation Variants

**Violation:** `rendering-hoist-jsx`  
**Priority:** P0  
**Effort:** 2 hours  
**Files:** 3

#### Affected Files
1. `components/ProductCarouselCard.tsx`
2. `components/ProductGridCard.tsx`
3. `components/ProductListCard.tsx`

#### Technical Specification

**Before:**
```tsx
export default memo(function ProductCarouselCard({ product, index }) {
  return (
    <motion.article
      variants={fadeUp}
      custom={index}
      whileHover={{
        y: -8,
        transition: {
          duration: 0.3,
          ease: [0.34, 1.56, 0.64, 1]
        }
      }}
    >
```

**After:**
```tsx
// MODULE LEVEL - outside component
const cardHoverVariant = {
  y: -8,
  transition: {
    duration: 0.3,
    ease: [0.34, 1.56, 0.64, 1]
  }
};

const badgeVariants = {
  initial: { opacity: 0, x: -10 },
  animate: { opacity: 1, x: 0 }
};

const overlayVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 }
};

// COMPONENT
export default memo(function ProductCarouselCard({ product, index }) {
  return (
    <motion.article
      variants={fadeUp}
      custom={index}
      whileHover={cardHoverVariant}
    >
```

#### Implementation Steps
1. Identify all inline animation objects
2. Extract to module-level constants above component
3. Reference constants in component JSX
4. Ensure no behavior changes

#### Variants to Hoist Per File

**ProductCarouselCard.tsx:**
- `cardHoverVariant` (whileHover)
- `badgeVariants` (badge animations)
- `overlayVariants` (out of stock overlay)
- `categoryAnimVariant` (category fade-in)
- `priceAnimVariant` (price fade-in)
- `discountVariant` (discount badge pop)

**ProductGridCard.tsx:**
- Same as above

**ProductListCard.tsx:**
- Similar pattern (list layout specific)

#### Testing Requirements
- ✓ All animations work identically
- ✓ No visual regressions
- ✓ Hover states functional
- ✓ Memory usage reduced (check DevTools Memory profiler)

---

### Fix 3: Fix Unoptimized Local Images

**Violation:** Image optimization  
**Priority:** P0  
**Effort:** 1 hour  
**Files:** 3 (to be identified)

#### Discovery Required
```bash
grep -rn 'src="/.*\.jpg\|src="/.*\.png' components app --include="*.tsx" | grep -v "cloudinary\|vercel\|/_next"
```

#### Technical Specification

**Current Pattern (Wrong):**
```tsx
<Image src="/homepage/hero-section-image.jpg" alt="..." fill />
```

**Fix Option A - Upload to Cloudinary:**
```tsx
// 1. Upload to Cloudinary with script
// 2. Replace with Cloudinary URL
<Image 
  src="https://res.cloudinary.com/dcfbribvg/image/upload/w_1920,q_auto:good,f_auto,c_limit/ibd-frontend/homepage/[name]"
  alt="..."
  fill
  sizes="(max-width: 640px) 828px, (max-width: 1024px) 1200px, 1920px"
/>
```

**Fix Option B - Optimize and Keep Local:**
```bash
# Use ImageOptim or similar to compress
# Convert to WebP/AVIF
# Ensure Next.js Image component is used
```

#### Implementation Steps
1. Identify 3 unoptimized images
2. For each image:
   - Check file size
   - If >500KB: Upload to Cloudinary
   - If <500KB: Optimize locally
3. Update component code
4. Test image loading

#### Testing Requirements
- ✓ Images load correctly
- ✓ Responsive sizes work
- ✓ No visual quality loss
- ✓ PageSpeed Insights shows optimized

---

### Fix 4: Memoize Micro Components

**Violation:** `rerender-memo`  
**Priority:** P0  
**Effort:** 3 hours  
**Files:** 5+

#### Affected Components
1. `components/SVGs.tsx` → `StarRow`
2. `components/Toast.tsx`
3. `components/HeroPen.tsx`
4. `components/Buttons.tsx` → All button components

#### Technical Specification

**StarRow Component:**
```tsx
// Before
export function StarRow({ rating, size = "md" }: { rating: number; size?: "sm" | "md" | "lg" }) {
  // render stars
}

// After
export const StarRow = memo(function StarRow({ rating, size = "md" }: { rating: number; size?: "sm" | "md" | "lg" }) {
  // render stars
}, (prev, next) => prev.rating === next.rating && prev.size === next.size);
```

**Toast Component:**
```tsx
// Before
export default function Toast({ message, show }: { message: string; show: boolean }) {
  // toast logic
}

// After
export default memo(function Toast({ message, show }: { message: string; show: boolean }) {
  // toast logic
});
```

**Button Components:**
```tsx
// AddToCartButton, QuickAddButton, WishListButton
export const AddToCartButton = memo(function AddToCartButton({ 
  product, 
  type 
}: { 
  product: Product; 
  type: "grid" | "list" 
}) {
  // button logic
}, (prev, next) => {
  return prev.product.id === next.product.id && 
         prev.product.inStock === next.product.inStock &&
         prev.type === next.type;
});
```

#### Implementation Steps
1. Add memo to StarRow (used in every product card)
2. Add memo to Toast (global component)
3. Add memo to all 3 button components
4. Add memo to HeroPen if needed
5. Test thoroughly

#### Testing Requirements
- ✓ StarRow renders correct number of stars
- ✓ Toast appears/disappears correctly
- ✓ Buttons remain clickable
- ✓ No re-render when parent updates (use Profiler)

---

### Fix 5: Dynamic Import Motion Library (Critical Files)

**Violation:** `bundle-dynamic-imports`  
**Priority:** P0  
**Effort:** 8 hours  
**Files:** 8 (Phase 1)

#### Phase 1 Files (Week 1)
1. `components/ProductCarouselCard.tsx`
2. `components/ProductGridCard.tsx`
3. `components/ProductListCard.tsx`
4. `components/Buttons.tsx`
5. `components/Toast.tsx`
6. `components/AuthErrorHandler.tsx`
7. `components/CategorySection.tsx`
8. `components/HeroPen.tsx`

#### Technical Specification

**Approach A - Dynamic Component Wrapper:**
```tsx
// Create wrapper: components/MotionComponents.tsx
'use client';
import dynamic from 'next/dynamic';
import { ComponentType } from 'react';

// Create dynamic motion components
export const MotionDiv = dynamic(
  () => import('motion/react').then(mod => ({ default: mod.motion.div })),
  { ssr: false, loading: () => <div className="motion-loading" /> }
);

export const MotionArticle = dynamic(
  () => import('motion/react').then(mod => ({ default: mod.motion.article })),
  { ssr: false, loading: () => <div className="motion-loading" /> }
);

export const MotionSpan = dynamic(
  () => import('motion/react').then(mod => ({ default: mod.motion.span })),
  { ssr: false, loading: () => <span className="motion-loading" /> }
);

export const MotionButton = dynamic(
  () => import('motion/react').then(mod => ({ default: mod.motion.button })),
  { ssr: false, loading: () => <button className="motion-loading" /> }
);

// AnimatePresence needs special handling
export const AnimatePresence = dynamic(
  () => import('motion/react').then(mod => ({ default: mod.AnimatePresence })),
  { ssr: false }
);
```

**Usage in Components:**
```tsx
// Before
import { motion } from "motion/react";

<motion.article whileHover={...}>
  <motion.span>Badge</motion.span>
</motion.article>

// After
import { MotionArticle, MotionSpan } from '@/components/MotionComponents';

<MotionArticle whileHover={...}>
  <MotionSpan>Badge</MotionSpan>
</MotionArticle>
```

**Approach B - CSS Transitions (Preferred for Simple Animations):**
```tsx
// For simple hover effects, use CSS instead
// Before (motion library)
<motion.article whileHover={{ y: -8 }}>

// After (CSS transitions)
<article className="hover:-translate-y-2 transition-transform duration-300">
```

#### Implementation Strategy

**Phase 1A - Replace Simple Animations with CSS (4h):**
- Product card hover effects → CSS transforms
- Button hover states → CSS transitions
- Badge animations → CSS keyframes

**Phase 1B - Dynamic Import Complex Animations (4h):**
- Carousel slide transitions (HeroSection)
- AnimatePresence usage
- Complex spring animations

#### Decision Matrix

| Animation Type | Use Motion? | Use CSS? |
|----------------|-------------|----------|
| Hover lift/scale | ❌ | ✅ Yes |
| Fade in/out | ❌ | ✅ Yes |
| Slide transitions | ✅ Yes | ❌ |
| Spring animations | ✅ Yes | ❌ |
| Layout animations | ✅ Yes | ❌ |
| Carousel slides | ✅ Yes | ❌ |

#### Testing Requirements
- ✓ Bundle size reduced by 50-100KB
- ✓ All animations work identically
- ✓ No layout shift during loading
- ✓ Lighthouse performance improved
- ✓ No hydration errors

#### Rollback
Keep motion library imports commented for quick rollback:
```tsx
// import { motion } from "motion/react"; // Rollback: uncomment this
import { MotionDiv } from '@/components/MotionComponents';
```

---

## P1 Fixes - Week 2 (High Priority)

### Fix 6: Split Header Component

**Violation:** `bundle-dynamic-imports`  
**Priority:** P1  
**Effort:** 8 hours  
**Files:** 1 → 5

#### Current State
- `components/Header.tsx` - 649 lines, all static

#### Target Architecture
```
components/
  Header.tsx (main shell - 150 lines)
  header/
    CartDropdown.tsx (dynamic)
    SearchBar.tsx (dynamic)
    MobileMenu.tsx (dynamic)
    DesktopNav.tsx (static - always visible)
    UserMenu.tsx (dynamic)
```

#### Technical Specification

**Header.tsx (Main Shell):**
```tsx
'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import DesktopNav from './header/DesktopNav';

// Dynamic imports
const CartDropdown = dynamic(() => import('./header/CartDropdown'), {
  loading: () => <div className="w-10 h-10 animate-pulse bg-gray-200 rounded" />
});

const SearchBar = dynamic(() => import('./header/SearchBar'), {
  loading: () => <div className="w-64 h-10 animate-pulse bg-gray-200 rounded" />
});

const MobileMenu = dynamic(() => import('./header/MobileMenu'), {
  ssr: false // Mobile menu doesn't need SSR
});

const UserMenu = dynamic(() => import('./header/UserMenu'));

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  return (
    <header>
      {/* Logo - static */}
      <DesktopNav />
      <SearchBar />
      <CartDropdown isOpen={cartOpen} />
      {mobileMenuOpen && <MobileMenu />}
      <UserMenu />
    </header>
  );
}
```

#### Component Boundaries

**CartDropdown.tsx:**
- Cart items list
- Subtotal calculation
- Checkout button
- Remove item functionality

**SearchBar.tsx:**
- Search input
- Search suggestions
- Recent searches
- Search submit

**MobileMenu.tsx:**
- Mobile navigation links
- Category menu
- User profile link
- Close button

**DesktopNav.tsx (Static):**
- Logo
- Main navigation links
- Always visible, no dynamic import

**UserMenu.tsx:**
- User avatar/name
- Dropdown menu
- Logout button

#### Implementation Steps
1. Create `components/header/` directory
2. Extract CartDropdown logic to new file
3. Extract SearchBar logic to new file
4. Extract MobileMenu logic to new file
5. Extract UserMenu logic to new file
6. Keep DesktopNav static (critical above-fold content)
7. Update Header.tsx to use dynamic imports
8. Test all functionality
9. Verify bundle split in `npm run build`

#### Bundle Impact
- **Before:** Header.tsx = ~50KB in main bundle
- **After:** Header shell = ~15KB, components lazy loaded
- **Savings:** ~35KB from initial bundle

#### Testing Requirements
- ✓ Cart dropdown opens correctly
- ✓ Search works
- ✓ Mobile menu toggles
- ✓ User menu functional
- ✓ No hydration mismatches
- ✓ Bundle analyzer shows split chunks

---

### Fix 7: Split ProductSection Carousel

**Violation:** `bundle-dynamic-imports`  
**Priority:** P1  
**Effort:** 4 hours  
**Files:** 1 → 3

#### Current State
- `components/ProductSection.tsx` - 369 lines

#### Target Architecture
```
components/
  ProductSection.tsx (shell - 100 lines)
  product-section/
    ProductCarousel.tsx (dynamic)
    ScrollControls.tsx (dynamic)
```

#### Technical Specification

**ProductSection.tsx (Shell):**
```tsx
'use client';
import { Suspense } from 'react';
import dynamic from 'next/dynamic';

const ProductCarousel = dynamic(() => import('./product-section/ProductCarousel'), {
  loading: () => <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
    {[...Array(8)].map((_, i) => (
      <div key={i} className="animate-pulse bg-gray-200 h-80 rounded-lg" />
    ))}
  </div>
});

export default function ProductSection({ title, sectionId, fetchProducts }) {
  return (
    <section id={sectionId}>
      <h2>{title}</h2>
      <ProductCarousel fetchProducts={fetchProducts} />
    </section>
  );
}
```

**ProductCarousel.tsx:**
- All carousel logic
- Scroll handling
- Product card rendering
- Arrow buttons (dynamic import)

**ScrollControls.tsx:**
- Left/right arrows
- Scroll position tracking
- Smooth scroll animation

#### Implementation Steps
1. Create `components/product-section/` directory
2. Extract carousel logic
3. Extract scroll controls
4. Update ProductSection.tsx
5. Test carousel functionality

---

### Fix 8: Dynamic Import Footer

**Violation:** `bundle-dynamic-imports`  
**Priority:** P1  
**Effort:** 4 hours  
**Files:** 1 → 3

#### Target Architecture
```
components/
  Footer.tsx (shell - 80 lines)
  footer/
    FooterLinks.tsx (dynamic)
    Newsletter.tsx (dynamic)
```

#### Technical Specification

**Footer.tsx:**
```tsx
import dynamic from 'next/dynamic';

const FooterLinks = dynamic(() => import('./footer/FooterLinks'));
const Newsletter = dynamic(() => import('./footer/Newsletter'), {
  ssr: false // Newsletter form doesn't need SSR
});

export default function Footer() {
  return (
    <footer>
      <FooterLinks />
      <Newsletter />
      {/* Copyright - static */}
      <div className="text-center py-4">
        © 2026 Iqbal Book Depot. All rights reserved.
      </div>
    </footer>
  );
}
```

---

### Fix 9: Audit and Fix useEffect Hooks

**Violation:** `rerender-derived-state-no-effect`  
**Priority:** P1  
**Effort:** 8 hours  
**Files:** Multiple

#### Audit Process

**Step 1: Categorize All 48 useEffect Hooks**

Run this analysis:
```bash
grep -rn "useEffect" components app --include="*.tsx" -A 5 | tee /tmp/effects-audit.txt
```

**Categories:**
1. **Derived State** (anti-pattern) - Calculate in render instead
2. **Data Fetching** (consider RSC) - Move to server components
3. **Event Listeners** (may be fine) - Ensure cleanup
4. **Side Effects** (correct usage) - Keep as-is
5. **Synchronization** (may need refactor) - Use single source of truth

**Step 2: Fix Each Category**

**Anti-Pattern Example:**
```tsx
// WRONG - Derived state in effect
const [filteredProducts, setFilteredProducts] = useState([]);
useEffect(() => {
  setFilteredProducts(products.filter(p => p.category === selectedCategory));
}, [products, selectedCategory]);

// CORRECT - Derive during render
const filteredProducts = products.filter(p => p.category === selectedCategory);
```

**Data Fetching Example:**
```tsx
// CONSIDER - Client-side fetch in effect
useEffect(() => {
  fetchCategories().then(setCategories);
}, []);

// BETTER - Server Component or SWR
import useSWR from 'swr';
const { data: categories } = useSWR('/api/categories', fetcher);
```

#### Implementation Steps
1. Create spreadsheet of all 48 effects
2. Categorize each one
3. Fix derived state patterns (highest priority)
4. Review data fetching patterns
5. Verify event listener cleanup
6. Test each fix

---

## P2 Fixes - Week 3 (Medium Priority)

### Fix 10: Deduplicate Event Listeners

**Violation:** `client-event-listeners`  
**Priority:** P2  
**Effort:** 4 hours

#### Technical Specification

**Create Shared Hooks:**
```tsx
// hooks/useScrollPosition.ts
import { useEffect, useState } from 'react';

let listeners: Set<(position: number) => void> = new Set();
let scrollPosition = 0;

// Single global listener
if (typeof window !== 'undefined') {
  window.addEventListener('scroll', () => {
    scrollPosition = window.scrollY;
    listeners.forEach(listener => listener(scrollPosition));
  }, { passive: true });
}

export function useScrollPosition() {
  const [position, setPosition] = useState(scrollPosition);

  useEffect(() => {
    listeners.add(setPosition);
    return () => { listeners.delete(setPosition); };
  }, []);

  return position;
}
```

**Usage:**
```tsx
// Before - Multiple components add listeners
useEffect(() => {
  const handleScroll = () => { /* ... */ };
  window.addEventListener('scroll', handleScroll);
  return () => window.removeEventListener('scroll', handleScroll);
}, []);

// After - Shared hook
import { useScrollPosition } from '@/hooks/useScrollPosition';
const scrollY = useScrollPosition();
```

---

## Testing Requirements

### Unit Tests
```tsx
// Example test for memoization
import { render, screen } from '@testing-library/react';
import { ProductCarouselCard } from '@/components/ProductCarouselCard';

describe('ProductCarouselCard memoization', () => {
  it('should not re-render when parent updates', () => {
    const product = { id: '1', name: 'Test', price: 100 };
    const renderSpy = jest.fn();
    
    function TestComponent({ count }: { count: number }) {
      renderSpy();
      return <ProductCarouselCard product={product} index={0} />;
    }
    
    const { rerender } = render(<TestComponent count={1} />);
    expect(renderSpy).toHaveBeenCalledTimes(1);
    
    rerender(<TestComponent count={2} />);
    // Product card should NOT re-render
    expect(renderSpy).toHaveBeenCalledTimes(1);
  });
});
```

### Performance Tests
```tsx
// Use React DevTools Profiler
import { Profiler } from 'react';

<Profiler id="ProductList" onRender={(id, phase, actualDuration) => {
  console.log(`${id} ${phase} took ${actualDuration}ms`);
}}>
  <ProductList />
</Profiler>
```

### Bundle Size Tests
```bash
npm run build
# Check .next/analyze/client.html
# Verify motion library is in separate chunk
```

---

## Rollback Procedures

### Quick Rollback (Per Fix)
```bash
# Identify commit hash for specific fix
git log --oneline --grep="Fix 1: Memoize Product Cards"

# Revert that specific commit
git revert <commit-hash>

# Push revert
git push origin main
```

### Full Rollback (All Fixes)
```bash
# Revert to audit completion
git log --oneline | grep "025-react-performance-audit"
git reset --hard <commit-before-fixes>

# Force push (use with caution)
git push --force origin main
```

### Partial Rollback (Component Level)
```tsx
// Keep memoization wrapper commented for emergency
// export default memo(function ProductCard(...) { }); // New
export default function ProductCard(...) { } // Old - uncomment if issues
```

---

## Success Metrics

### Before Fixes
- Initial bundle: ~350KB
- TTI: ~3.5s
- Re-renders: 100% of list on interaction
- Memory: High allocation rate

### After All Fixes
- Initial bundle: ~250KB (-28%)
- TTI: ~2.2s (-37%)
- Re-renders: 5-10% of list (-90%)
- Memory: Stable allocation

### Monitoring
```bash
# Track bundle size
npm run build && ls -lh .next/static/chunks/pages/*.js

# Lighthouse CI
npx lighthouse https://iqbalbookdepot.com --view

# Real User Monitoring
# Check Vercel Analytics dashboard
```

---

**Specifications Completed:** 2026-07-26  
**Next:** Implementation Plan  
**Related:** `025-react-performance-fixes-PLAN.md`
