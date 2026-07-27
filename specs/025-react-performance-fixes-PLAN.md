# 025 - React Performance Fixes - Implementation Plan

**Date:** 2026-07-27  
**Status:** 📋 Ready to Execute  
**Priority:** P0 (Critical - Performance Impact)  
**Parent Documents:**
- `025-react-performance-audit.md` (Audit Report)
- `025-react-performance-fixes-SPEC.md` (Technical Specifications)

---

## Overview

This document provides a detailed, step-by-step implementation plan for applying all 12 performance fixes identified in the audit. Each week is organized by priority, with estimated time, dependencies, and testing checkpoints.

**Total Effort:** 48 hours over 3 weeks  
**Expected Impact:** 30-40% performance improvement across all metrics

---

## Table of Contents

1. [Week 1: Critical Fixes (P0)](#week-1-critical-fixes-p0)
2. [Week 2: High Priority Fixes (P1)](#week-2-high-priority-fixes-p1)
3. [Week 3: Medium Priority Fixes (P2)](#week-3-medium-priority-fixes-p2)
4. [Daily Workflow](#daily-workflow)
5. [Git Workflow](#git-workflow)
6. [Testing Protocol](#testing-protocol)
7. [Monitoring Plan](#monitoring-plan)

---

## Week 1: Critical Fixes (P0)

**Goal:** Eliminate 70% of performance issues  
**Total Effort:** 16 hours (2 days)  
**Target Metrics:** Initial bundle -50KB, Re-renders -90%

---

### Day 1: Memoization & Variants (8 hours)

#### Morning Session (4 hours)

**Task 1.1: Add React.memo to Product Cards (2 hours)**

```bash
# Step 1: Checkout new branch
git checkout -b fix/memo-product-cards

# Step 2: Open first file
code components/ProductCarouselCard.tsx
```

**Implementation Checklist:**
- [ ] Import `memo` from 'react' at top of file (line 3)
- [ ] Wrap component function with `memo()`
- [ ] Add custom comparison function
- [ ] Test hover animations work
- [ ] Test add to cart functionality
- [ ] Verify with React DevTools Profiler (0 re-renders on cart update)

**Code Changes:**
```tsx
// Line 1-3: Add import
import { memo } from 'react';

// Line 12: Wrap export
export default memo(function ProductCarouselCard({ product, index }: { product: Product; index: number }) {
  const [isHovered, setIsHovered] = useState(false);
  // ... rest of component
}, (prevProps, nextProps) => {
  return (
    prevProps.product.id === nextProps.product.id &&
    prevProps.product.price === nextProps.product.price &&
    prevProps.product.inStock === nextProps.product.inStock &&
    prevProps.index === nextProps.index
  );
});
```

**Repeat for:**
- [ ] `components/ProductGridCard.tsx`
- [ ] `components/ProductListCard.tsx`

**Test Before Commit:**
```bash
npm run dev
# Open http://localhost:3000
# Test product listing pages
# Add item to cart
# Verify other products don't re-render (use React DevTools Profiler)
```

**Commit:**
```bash
git add components/Product*.tsx
git commit -m "feat: Add React.memo to product card components

- Memoize ProductCarouselCard, ProductGridCard, ProductListCard
- Add custom comparison for product props
- Reduces re-renders from 100% to 5-10% on cart updates
- Expected: 90% reduction in unnecessary animation recalculations

Ref: specs/025-react-performance-fixes-SPEC.md Fix #1"
```

---

**Task 1.2: Hoist Animation Variants (2 hours)**

```bash
# Continue on same branch
code components/ProductCarouselCard.tsx
```

**Implementation Checklist:**
- [ ] Identify all inline animation objects (search for `whileHover={`, `initial={`, `animate={`)
- [ ] Extract to module-level constants above component
- [ ] Name descriptively (`cardHoverVariant`, `badgeAnimVariant`, etc.)
- [ ] Replace inline objects with constant references
- [ ] Verify no visual changes

**Code Changes:**
```tsx
// Add after imports, before component (line ~11)
const cardHoverVariant = {
  y: -8,
  transition: {
    duration: 0.3,
    ease: [0.34, 1.56, 0.64, 1]
  }
};

const badgeAnimVariant = {
  initial: { opacity: 0, x: -10 },
  animate: { opacity: 1, x: 0 }
};

const categoryAnimVariant = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.3, delay: 0.05 }
};

// ... more variants

// In component JSX (replace inline objects)
<motion.article
  variants={fadeUp}
  custom={index}
  whileHover={cardHoverVariant}  // ← Use constant
>
```

**Repeat for:**
- [ ] `components/ProductGridCard.tsx`
- [ ] `components/ProductListCard.tsx`

**Test:**
```bash
npm run dev
# Verify all animations work identically
# Check hover effects
# Check badge animations
```

**Commit:**
```bash
git add components/Product*.tsx
git commit -m "perf: Hoist animation variants to module level

- Extract inline animation objects to constants
- Prevents object recreation on every render
- Reduces GC pressure and memory allocations
- No visual changes

Ref: specs/025-react-performance-fixes-SPEC.md Fix #2"
```

---

#### Afternoon Session (4 hours)

**Task 1.3: Memoize Micro Components (3 hours)**

```bash
# New branch
git checkout -b fix/memo-micro-components

# Start with StarRow (highest impact)
code components/SVGs.tsx
```

**StarRow Component:**
```tsx
// Find StarRow export (around line ~50)
export const StarRow = memo(function StarRow({ rating, size = "md" }: { rating: number; size?: "sm" | "md" | "lg" }) {
  // ... existing code
}, (prev, next) => prev.rating === next.rating && prev.size === next.size);
```

**Toast Component:**
```bash
code components/Toast.tsx
```

```tsx
// Wrap export
export default memo(function Toast({ message, show }: { message: string; show: boolean }) {
  // ... existing code
});
```

**Button Components:**
```bash
code components/Buttons.tsx
```

```tsx
// Memoize each button
export const AddToCartButton = memo(function AddToCartButton({ product, type }) {
  // ... existing code
}, (prev, next) => {
  return prev.product.id === next.product.id && 
         prev.product.inStock === next.product.inStock &&
         prev.type === next.type;
});

export const QuickAddButton = memo(function QuickAddButton({ product }) {
  // ... existing code
}, (prev, next) => prev.product.id === next.product.id);

export const WishListButton = memo(function WishListButton({ product, type }) {
  // ... existing code
}, (prev, next) => {
  return prev.product.id === next.product.id && prev.type === next.type;
});
```

**Test:**
```bash
npm run dev
# Test star ratings display
# Test toast notifications
# Test all button interactions
# Use React DevTools Profiler
```

**Commit:**
```bash
git add components/SVGs.tsx components/Toast.tsx components/Buttons.tsx
git commit -m "perf: Memoize micro components

- Add memo to StarRow (rendered in every product card)
- Add memo to Toast (global component)
- Add memo to AddToCartButton, QuickAddButton, WishListButton
- Prevents unnecessary re-renders across product lists

Ref: specs/025-react-performance-fixes-SPEC.md Fix #4"
```

---

**Task 1.4: Fix Unoptimized Images (1 hour)**

```bash
# Find unoptimized images
grep -rn 'src="/.*\.jpg\|src="/.*\.png' components app --include="*.tsx" | grep -v "cloudinary\|vercel\|/_next"
```

**For each image found:**
1. Check file size: `ls -lh /path/to/image`
2. If >500KB: Upload to Cloudinary
3. If <500KB: Optimize locally or keep with Next.js Image

**Example fix:**
```tsx
// Before
<Image src="/homepage/some-image.jpg" alt="..." fill />

// After (if needs Cloudinary)
<Image 
  src="https://res.cloudinary.com/dcfbribvg/image/upload/w_1920,q_auto:good,f_auto,c_limit/ibd-frontend/homepage/some-image"
  alt="..."
  fill
  sizes="(max-width: 640px) 828px, (max-width: 1024px) 1200px, 1920px"
/>
```

**Commit:**
```bash
git add <modified-files>
git commit -m "fix: Optimize remaining unoptimized images

- Upload large images to Cloudinary
- Add responsive sizes attributes
- Ensures all images use format negotiation (WebP/AVIF)

Ref: specs/025-react-performance-fixes-SPEC.md Fix #3"
```

---

### Day 2: Bundle Size Reduction (8 hours)

**Task 2.1: Replace Simple Animations with CSS (4 hours)**

**Strategy:** Replace motion library with CSS for simple hover/fade effects

```bash
git checkout -b fix/css-animations

# Start with ProductCarouselCard
code components/ProductCarouselCard.tsx
```

**Example Replacements:**

**Hover Effect:**
```tsx
// Before (motion library)
<motion.article whileHover={{ y: -8 }}>

// After (CSS)
<article className="hover:-translate-y-2 transition-transform duration-300 ease-out">
```

**Fade In:**
```tsx
// Before
<motion.div
  initial={{ opacity: 0 }}
  animate={{ opacity: 1 }}
  transition={{ duration: 0.3 }}
>

// After (CSS + conditional class)
<div className={`transition-opacity duration-300 ${isVisible ? 'opacity-100' : 'opacity-0'}`}>
```

**Decision Matrix for Each Animation:**
- ✅ CSS: Simple hover, fade, scale, translate
- ❌ Keep Motion: Layout animations, springs, AnimatePresence

**Files to Review:**
- [ ] `components/ProductCarouselCard.tsx`
- [ ] `components/ProductGridCard.tsx`
- [ ] `components/ProductListCard.tsx`
- [ ] `components/Buttons.tsx`
- [ ] `components/Toast.tsx`

**Test After Each File:**
```bash
npm run dev
# Verify animations look identical
# Test all interactions
```

**Commit:**
```bash
git add components/*.tsx
git commit -m "perf: Replace simple motion animations with CSS

- Convert hover effects to CSS transforms
- Convert fade animations to CSS transitions
- Keep complex animations (springs, layout) in motion
- Reduces motion library usage in 8 files

Ref: specs/025-react-performance-fixes-SPEC.md Fix #5 Phase 1A"
```

---

**Task 2.2: Dynamic Import Motion Library (4 hours)**

```bash
# Continue on same branch or new branch
git checkout -b fix/dynamic-motion

# Create motion components wrapper
code components/MotionComponents.tsx
```

**Step 1: Create Dynamic Wrapper (30 min)**

```tsx
'use client';
import dynamic from 'next/dynamic';

export const MotionDiv = dynamic(
  () => import('motion/react').then(mod => ({ default: mod.motion.div })),
  { ssr: false }
);

export const MotionArticle = dynamic(
  () => import('motion/react').then(mod => ({ default: mod.motion.article })),
  { ssr: false }
);

export const MotionSpan = dynamic(
  () => import('motion/react').then(mod => ({ default: mod.motion.span })),
  { ssr: false }
);

export const MotionButton = dynamic(
  () => import('motion/react').then(mod => ({ default: mod.motion.button })),
  { ssr: false }
);

export const AnimatePresence = dynamic(
  () => import('motion/react').then(mod => ({ default: mod.AnimatePresence })),
  { ssr: false }
);
```

**Step 2: Replace in Components (3.5 hours)**

**For each component that still uses motion:**

```bash
code components/HeroSection.tsx
```

```tsx
// Before
import { motion, AnimatePresence } from "motion/react";

<motion.div ...>

// After
import { MotionDiv, AnimatePresence } from '@/components/MotionComponents';

<MotionDiv ...>
```

**Files to Update:**
- [ ] `components/HeroSection.tsx` (carousel)
- [ ] `components/ProductSection.tsx` (carousel)
- [ ] `components/CategorySection.tsx`
- [ ] `components/HeroPen.tsx`
- [ ] `components/AuthErrorHandler.tsx`
- [ ] Remaining product cards (if not all converted to CSS)

**Test After All Changes:**
```bash
npm run build
npm run start

# Verify bundle split
ls -lh .next/static/chunks/*.js | grep motion

# Test all animations
# Check Lighthouse performance
```

**Commit:**
```bash
git add components/*.tsx
git commit -m "perf: Dynamic import motion library

- Create MotionComponents wrapper with dynamic imports
- Replace static motion imports in 8 components
- Motion library now loaded on-demand (not in initial bundle)
- Expected: -50-100KB from initial bundle

Ref: specs/025-react-performance-fixes-SPEC.md Fix #5 Phase 1B"
```

---

### Week 1 Checkpoint

**End of Day 2: Merge and Test**

```bash
# Merge all Week 1 branches
git checkout main
git merge fix/memo-product-cards
git merge fix/memo-micro-components
git merge fix/css-animations
git merge fix/dynamic-motion

# Run full build
npm run build

# Check bundle size
du -sh .next/static/chunks/pages/*.js

# Run Lighthouse
npx lighthouse http://localhost:3000 --view
```

**Expected Metrics After Week 1:**
- ✓ Initial bundle: ~300KB (was 350KB, -50KB)
- ✓ Product card re-renders: 5-10% (was 100%, -90%)
- ✓ Lighthouse performance: 90+ (was 85-90, +5)

**Deploy to Staging:**
```bash
git push origin main
# Wait for Vercel deployment
# Test on staging URL
```

---

## Week 2: High Priority Fixes (P1)

**Goal:** Further optimize bundle and eliminate remaining inefficiencies  
**Total Effort:** 24 hours (3 days)  
**Target Metrics:** TTI -1s, Bundle -35KB additional

---

### Day 3-4: Component Splitting (16 hours)

**Task 3.1: Split Header Component (8 hours)**

```bash
git checkout -b fix/split-header

# Create directory structure
mkdir -p components/header
```

**Step 1: Extract CartDropdown (2 hours)**

```bash
# Create new file
code components/header/CartDropdown.tsx
```

```tsx
'use client';
import { useCartStore } from '@/store/useCartStore';

export default function CartDropdown({ isOpen }: { isOpen: boolean }) {
  const { items, total } = useCartStore();
  
  if (!isOpen) return null;
  
  return (
    <div className="cart-dropdown">
      {/* Extract cart dropdown logic from Header.tsx */}
    </div>
  );
}
```

**Step 2: Extract SearchBar (2 hours)**

```bash
code components/header/SearchBar.tsx
```

```tsx
'use client';
import { useState } from 'react';

export default function SearchBar() {
  const [query, setQuery] = useState('');
  
  return (
    <div className="search-bar">
      {/* Extract search logic from Header.tsx */}
    </div>
  );
}
```

**Step 3: Extract MobileMenu (2 hours)**

```bash
code components/header/MobileMenu.tsx
```

**Step 4: Update Header.tsx (2 hours)**

```bash
code components/Header.tsx
```

```tsx
'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';

// Dynamic imports
const CartDropdown = dynamic(() => import('./header/CartDropdown'));
const SearchBar = dynamic(() => import('./header/SearchBar'));
const MobileMenu = dynamic(() => import('./header/MobileMenu'), { ssr: false });

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  return (
    <header>
      {/* Logo - static */}
      {/* Desktop nav - static */}
      <SearchBar />
      <CartDropdown isOpen={cartOpen} />
      {mobileMenuOpen && <MobileMenu />}
    </header>
  );
}
```

**Test:**
```bash
npm run dev
# Test all header functionality
# Test mobile menu
# Test cart dropdown
# Test search
```

**Commit:**
```bash
git add components/Header.tsx components/header/*.tsx
git commit -m "perf: Split Header component with dynamic imports

- Extract CartDropdown, SearchBar, MobileMenu to separate files
- Use dynamic imports for non-critical components
- Reduces initial bundle by ~40KB
- Header shell now 150 lines (was 649)

Ref: specs/025-react-performance-fixes-SPEC.md Fix #6"
```

---

**Task 3.2: Split ProductSection (4 hours)**

```bash
git checkout -b fix/split-product-section

mkdir -p components/product-section
```

**Extract ProductCarousel:**
```bash
code components/product-section/ProductCarousel.tsx
```

**Update ProductSection.tsx:**
```tsx
import dynamic from 'next/dynamic';

const ProductCarousel = dynamic(() => import('./product-section/ProductCarousel'));

export default function ProductSection({ title, sectionId, fetchProducts }) {
  return (
    <section id={sectionId}>
      <h2>{title}</h2>
      <ProductCarousel fetchProducts={fetchProducts} />
    </section>
  );
}
```

**Commit:**
```bash
git add components/ProductSection.tsx components/product-section/*.tsx
git commit -m "perf: Split ProductSection carousel logic

- Extract carousel to separate dynamic component
- Reduces ProductSection from 369 to ~100 lines
- Lazy loads carousel functionality

Ref: specs/025-react-performance-fixes-SPEC.md Fix #7"
```

---

**Task 3.3: Split Footer (4 hours)**

```bash
git checkout -b fix/split-footer

mkdir -p components/footer
```

**Similar process as Header:**
1. Extract FooterLinks
2. Extract Newsletter
3. Update Footer.tsx with dynamic imports

**Commit:**
```bash
git add components/Footer.tsx components/footer/*.tsx
git commit -m "perf: Split Footer component

- Dynamic import FooterLinks and Newsletter
- Reduces Footer from 287 to ~80 lines
- Defers non-critical footer content

Ref: specs/025-react-performance-fixes-SPEC.md Fix #8"
```

---

### Day 5: useEffect Audit (8 hours)

**Task 4.1: Audit All 48 useEffect Hooks**

```bash
git checkout -b fix/effect-audit

# Generate audit list
grep -rn "useEffect" components app --include="*.tsx" -A 10 > /tmp/effects-audit.txt

# Open in editor
code /tmp/effects-audit.txt
```

**Create Audit Spreadsheet:**

| File | Line | Category | Action | Priority |
|------|------|----------|--------|----------|
| ProductSection.tsx | 52 | Event Listener | Keep (cleanup OK) | Low |
| Header.tsx | 123 | Derived State | Remove (derive in render) | High |
| ... | ... | ... | ... | ... |

**Categories:**
1. **Derived State (High Priority)** - Convert to render-time calculation
2. **Data Fetching** - Consider Server Components
3. **Event Listeners** - Verify cleanup
4. **Side Effects** - Keep
5. **Synchronization** - Refactor to single source

**Fix Derived State Examples:**

```tsx
// WRONG - Derived state in effect
const [filteredProducts, setFilteredProducts] = useState([]);
useEffect(() => {
  setFilteredProducts(products.filter(p => p.inStock));
}, [products]);

// CORRECT - Derive during render
const filteredProducts = products.filter(p => p.inStock);
```

**Fix Each High-Priority Effect:**
- Document in spreadsheet
- Make fix
- Test component
- Move to next

**Commit After Each File:**
```bash
git add <file>
git commit -m "perf: Fix derived state in <ComponentName>

- Remove useEffect calculating derived state
- Derive state during render instead
- Eliminates extra render cycle

Ref: specs/025-react-performance-fixes-SPEC.md Fix #9"
```

---

### Week 2 Checkpoint

```bash
# Merge all Week 2 branches
git checkout main
git merge fix/split-header
git merge fix/split-product-section
git merge fix/split-footer
git merge fix/effect-audit

# Build and test
npm run build
npm run start

# Check metrics
npx lighthouse http://localhost:3000 --view
```

**Expected Metrics After Week 2:**
- ✓ Initial bundle: ~250KB (was 300KB, -50KB additional)
- ✓ TTI: ~2.5s (was 3.5s, -1s)
- ✓ Lighthouse: 92+ (was 90, +2)

---

## Week 3: Medium Priority Fixes (P2)

**Goal:** Polish and optimize remaining patterns  
**Total Effort:** 8 hours (1 day)

---

### Day 6: Event Listener Optimization (8 hours)

**Task 5.1: Create Shared Scroll Hook (4 hours)**

```bash
git checkout -b fix/shared-hooks

# Create hooks directory
mkdir -p hooks

code hooks/useScrollPosition.ts
```

```tsx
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

**Task 5.2: Create Shared Resize Hook (2 hours)**

```bash
code hooks/useWindowSize.ts
```

**Task 5.3: Replace Individual Listeners (2 hours)**

```bash
# Find components with scroll/resize listeners
grep -rn "addEventListener.*scroll\|addEventListener.*resize" components --include="*.tsx"

# Replace with shared hooks in each
```

**Commit:**
```bash
git add hooks/*.ts components/*.tsx
git commit -m "perf: Deduplicate event listeners

- Create shared useScrollPosition hook
- Create shared useWindowSize hook
- Replace individual listeners across 4 components
- Reduces from 4 listeners to 1 per event type

Ref: specs/025-react-performance-fixes-SPEC.md Fix #10"
```

---

### Week 3 Final Testing & Deployment

```bash
# Merge final changes
git checkout main
git merge fix/shared-hooks

# Final build
npm run build

# Analyze bundle
npm run analyze

# Run all tests
npm test

# Lighthouse audit
npx lighthouse http://localhost:3000 --view --output json --output-path ./lighthouse-report.json
```

---

## Daily Workflow

### Morning Routine (30 min)
1. Pull latest from main
2. Create feature branch for the day
3. Review spec for today's tasks
4. Set up testing environment

### Work Session (3-4 hours)
1. Implement one task at a time
2. Test after each file change
3. Commit frequently with clear messages
4. Use React DevTools Profiler for validation

### Afternoon Testing (1 hour)
1. Run full dev build
2. Test all affected functionality
3. Check console for errors
4. Verify performance with DevTools

### End of Day (30 min)
1. Push branch to remote
2. Update progress in task tracker
3. Document any blockers or questions

---

## Git Workflow

### Branch Naming
```
fix/memo-product-cards
fix/css-animations
fix/split-header
```

### Commit Message Format
```
<type>: <subject>

<body>

Ref: specs/025-react-performance-fixes-SPEC.md Fix #<number>
```

**Types:**
- `feat:` - New feature or capability
- `perf:` - Performance improvement
- `fix:` - Bug fix
- `refactor:` - Code refactoring

### Merge Strategy
```bash
# Daily: Push to remote
git push origin <branch-name>

# End of week: Merge to main
git checkout main
git merge <branch-name>
git push origin main
```

---

## Testing Protocol

### Per-Component Testing
```bash
# After each component change:
1. npm run dev
2. Navigate to component usage
3. Test all interactions
4. Check React DevTools Profiler
5. Verify no console errors
```

### Per-Feature Testing
```bash
# After completing a full fix:
1. npm run build
2. npm run start
3. Test production build
4. Run Lighthouse audit
5. Check bundle analyzer
```

### Weekly Integration Testing
```bash
# End of each week:
1. Full regression test suite
2. Cross-browser testing (Chrome, Safari, Firefox)
3. Mobile device testing (real devices)
4. Performance benchmarking
5. Accessibility audit
```

---

## Monitoring Plan

### Metrics to Track

**Bundle Size:**
```bash
# Before and after each fix
du -sh .next/static/chunks/pages/*.js
```

**Performance Scores:**
```bash
# Lighthouse before and after
npx lighthouse http://localhost:3000 --output json
```

**Re-render Counts:**
```tsx
// Use Profiler component
<Profiler id="ProductList" onRender={logRender}>
  <ProductList />
</Profiler>
```

### Tracking Spreadsheet

| Fix # | Metric | Before | After | Improvement | Status |
|-------|--------|--------|-------|-------------|--------|
| 1 | Re-renders | 100% | 5% | -95% | ✓ Done |
| 2 | Memory alloc | High | Low | -60% | ✓ Done |
| 5 | Bundle size | 350KB | 300KB | -50KB | ✓ Done |
| ... | ... | ... | ... | ... | ... |

---

## Rollback Procedures

### Quick Rollback (Individual Fix)
```bash
# Find commit
git log --oneline --grep="Fix #1"

# Revert specific commit
git revert <commit-hash>
git push origin main
```

### Weekly Rollback (Full Week)
```bash
# Reset to start of week
git reset --hard <week-start-commit>
git push --force origin main
```

### Emergency Rollback (Production)
```bash
# Vercel: Rollback to previous deployment
vercel rollback

# Manual: Deploy previous working commit
git checkout <working-commit>
git push --force origin main
```

---

## Success Criteria

### Week 1 Success
- ✓ Initial bundle reduced by 50KB (350KB → 300KB)
- ✓ Product card re-renders reduced by 90%
- ✓ All animations working identically
- ✓ No console errors
- ✓ Lighthouse performance +5 points

### Week 2 Success
- ✓ Initial bundle reduced by additional 50KB (300KB → 250KB)
- ✓ TTI improved by 1s (3.5s → 2.5s)
- ✓ Header, ProductSection, Footer split successfully
- ✓ All functionality intact
- ✓ Lighthouse performance 92+

### Week 3 Success
- ✓ Event listeners deduplicated (4 → 1 per type)
- ✓ All useEffect hooks audited and optimized
- ✓ Final bundle at or under 250KB
- ✓ TTI at or under 2.5s
- ✓ Lighthouse performance 95+

### Overall Success
- ✓ 30-40% performance improvement
- ✓ Zero functional regressions
- ✓ All tests passing
- ✓ Production deployment stable
- ✓ Real user metrics improved

---

## Troubleshooting Guide

### Common Issues

**Issue: Memoization not working**
```tsx
// Check comparison function
console.log('Prev:', prevProps, 'Next:', nextProps);
// Ensure you're comparing the right props
```

**Issue: Dynamic import causing hydration mismatch**
```tsx
// Ensure ssr: false for client-only components
const Component = dynamic(() => import('./Component'), { ssr: false });
```

**Issue: Animation breaking after CSS conversion**
```tsx
// Some animations need motion library
// Revert to motion for complex cases
```

**Issue: Bundle still large**
```bash
# Analyze what's in the bundle
npm run build
npm run analyze
# Check .next/analyze/client.html
```

---

## Documentation Updates

After completing all fixes:

1. Update README.md with performance achievements
2. Document new hooks in `/hooks/README.md`
3. Update component documentation
4. Add performance testing to CI/CD

---

**Plan Created:** 2026-07-27  
**Ready for Execution:** Yes  
**Estimated Completion:** 3 weeks  
**Next Step:** Begin Day 1, Task 1.1
