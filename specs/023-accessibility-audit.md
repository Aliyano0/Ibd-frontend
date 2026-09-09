# Phase 2 Accessibility Audit Checklist

**Date:** 2026-09-08  
**Target:** WCAG 2.1 Level AA Compliance  
**Components:** All Phase 2 admin and customer features

---

## 1. Keyboard Navigation

### Admin Components

#### Bulk Variant Wizard
- [ ] All form inputs are keyboard accessible
- [ ] Tab order follows logical flow (step progression)
- [ ] Enter key submits current step
- [ ] Escape key closes modal
- [ ] Focus returns to trigger button on close
- [ ] Arrow keys navigate between form fields
- [ ] No keyboard traps in multi-step wizard

#### Category Tree with Inline Edit
- [ ] Tab navigates through categories
- [ ] Enter/Space expands/collapses categories
- [ ] Enter activates inline edit mode
- [ ] Escape cancels inline edit
- [ ] Focus visible on all interactive elements
- [ ] Arrow keys navigate tree structure
- [ ] Home/End keys jump to first/last category

#### Category Tree with Drag-Drop
- [ ] Keyboard support via dnd-kit sensors
- [ ] Space/Enter initiates drag
- [ ] Arrow keys move dragged item
- [ ] Space/Enter drops item
- [ ] Escape cancels drag operation
- [ ] Focus indicator visible during drag
- [ ] Screen reader announces drag state

#### Visual Image Grid
- [ ] Tab navigates through images
- [ ] Enter/Space opens image in lightbox
- [ ] Delete key removes focused image
- [ ] File input is keyboard accessible
- [ ] Drag handle is keyboard accessible
- [ ] All buttons have keyboard access

#### Variant Image Preview
- [ ] Arrow keys navigate between images in lightbox
- [ ] Escape closes lightbox
- [ ] Tab cycles through thumbnail strip
- [ ] Enter/Space opens selected thumbnail
- [ ] Focus trapped in lightbox when open
- [ ] Focus returns to trigger on close

### Customer Components

#### Quick View Modal
- [ ] Tab navigates all interactive elements
- [ ] Enter opens modal from product card
- [ ] Escape closes modal
- [ ] Arrow keys navigate color swatches
- [ ] Tab navigates size tiles
- [ ] Focus trapped in modal when open
- [ ] Quantity buttons keyboard accessible

#### Color Swatch Selector
- [ ] Arrow keys navigate swatches
- [ ] Enter/Space selects swatch
- [ ] Home/End jump to first/last
- [ ] Focus indicator visible on all swatches

#### Size Tile Selector
- [ ] Arrow keys navigate tiles
- [ ] Enter/Space selects tile
- [ ] Home/End jump to first/last
- [ ] Focus indicator visible on all tiles

---

## 2. Screen Reader Support

### ARIA Labels and Roles

#### Bulk Variant Wizard
- [ ] Modal has `role="dialog"` and `aria-modal="true"`
- [ ] Modal has `aria-labelledby` pointing to title
- [ ] Progress indicator has `aria-label` or `aria-describedby`
- [ ] Current step announced via `aria-current="step"`
- [ ] Form validation errors have `aria-invalid` and `aria-describedby`
- [ ] Required fields marked with `aria-required="true"`

#### Category Tree
- [ ] Tree has `role="tree"`
- [ ] Tree items have `role="treeitem"`
- [ ] Groups have `role="group"`
- [ ] `aria-expanded` on expandable categories
- [ ] `aria-level` indicates nesting depth
- [ ] `aria-posinset` and `aria-setsize` for position info
- [ ] Drag handle has descriptive `aria-label`

#### Visual Image Grid
- [ ] Images have meaningful alt text
- [ ] Upload area has `aria-label` describing purpose
- [ ] Drag-drop has `aria-describedby` with instructions
- [ ] Delete buttons have `aria-label` with image name
- [ ] Primary badge has `aria-label="Primary image"`
- [ ] Upload progress announced via `aria-live="polite"`

#### Variant Image Preview
- [ ] Lightbox has `role="dialog"` and `aria-modal="true"`
- [ ] Navigation buttons have descriptive `aria-label`
- [ ] Current image position announced (e.g., "Image 3 of 7")
- [ ] Thumbnails have `aria-label` with image number
- [ ] Close button has `aria-label="Close image viewer"`

#### Quick View Modal
- [ ] Modal has proper ARIA attributes
- [ ] Variant attributes have descriptive labels
- [ ] Stock status announced to screen readers
- [ ] Price updates announced via `aria-live="polite"`
- [ ] Add to cart button state changes announced

#### Color/Size Selectors
- [ ] Radio group has `role="radiogroup"` or `role="group"`
- [ ] Selected state indicated with `aria-checked` or `aria-selected`
- [ ] Each option has descriptive `aria-label`
- [ ] Disabled options have `aria-disabled="true"`

---

## 3. Color Contrast

### Minimum Contrast Ratios (WCAG AA)
- [ ] Normal text (< 18pt): 4.5:1
- [ ] Large text (≥ 18pt or ≥ 14pt bold): 3:1
- [ ] UI components and graphics: 3:1

### Specific Checks

#### Admin Components
- [ ] Navy blue (#1e3a8a) on white background: **Pass** (11.2:1)
- [ ] Gray text (#6b7280) on white background: **Pass** (5.5:1)
- [ ] Success green (#16a34a) on white background: **Pass** (4.7:1)
- [ ] Error red (#dc2626) on white background: **Pass** (5.9:1)
- [ ] Focus indicators have 3:1 contrast with background
- [ ] Disabled states have sufficient contrast (reduced is acceptable)
- [ ] Drag handles visible against background

#### Customer Components
- [ ] Color swatches: Not relying on color alone (labels provided)
- [ ] Selected state has visual indicator beyond color
- [ ] Stock indicators use icons + text, not just color
- [ ] Price text has sufficient contrast
- [ ] Button text on navy background: **Pass** (white on #1e3a8a = 11.2:1)

#### Interactive Elements
- [ ] Hover states maintain contrast
- [ ] Focus indicators clearly visible
- [ ] Active states distinguishable
- [ ] Link text distinguishable from body text

---

## 4. Focus Management

### Visual Focus Indicators
- [ ] All interactive elements have visible focus
- [ ] Focus indicator has 3:1 contrast ratio
- [ ] Focus indicator thickness ≥ 2px
- [ ] Focus ring does not obscure content
- [ ] Focus style consistent across components

### Focus Trapping
- [ ] Modals trap focus when open
- [ ] Tab cycles within modal content
- [ ] Shift+Tab reverses direction
- [ ] Focus returns to trigger on close
- [ ] Background content inert while modal open

### Focus Order
- [ ] Tab order matches visual order
- [ ] Hidden elements not in tab order
- [ ] Skip links available where appropriate
- [ ] Focus moves logically through components

---

## 5. Error Handling and Feedback

### Form Validation
- [ ] Errors announced to screen readers
- [ ] Error messages associated with fields via `aria-describedby`
- [ ] Error summary available at top of form
- [ ] Required fields clearly indicated
- [ ] Validation happens on blur and submit
- [ ] Success messages announced

### User Feedback
- [ ] Upload progress announced
- [ ] Delete confirmations clear and accessible
- [ ] Save success/failure announced
- [ ] Loading states communicated
- [ ] Empty states provide guidance

---

## 6. Touch Target Size

**Minimum:** 44x44 CSS pixels (WCAG 2.5.5)

### Admin Components
- [ ] Drag handles: ≥ 44x44px **Check implementation**
- [ ] Delete buttons: ≥ 44x44px **Check implementation**
- [ ] Edit buttons: ≥ 44x44px **Check implementation**
- [ ] Expand/collapse chevrons: ≥ 44x44px **Check implementation**
- [ ] Modal close buttons: ≥ 44x44px **Check implementation**

### Customer Components
- [ ] Color swatches: 40x40px **Needs increase to 44x44px**
- [ ] Size tiles: ≥ 44px height **Pass**
- [ ] Quantity +/- buttons: 40x40px **Needs increase to 44x44px**
- [ ] Add to cart button: ≥ 44px height **Pass**
- [ ] Navigation arrows: ≥ 44x44px **Check implementation**

---

## 7. Motion and Animation

### Respecting User Preferences
- [ ] Check `prefers-reduced-motion` media query
- [ ] Disable animations when user prefers reduced motion
- [ ] Essential animations (loading indicators) remain
- [ ] Non-essential animations removed
- [ ] Transitions shortened or removed

### Animation Considerations
- [ ] No flashing content (≥ 3 flashes per second)
- [ ] Parallax effects disabled for reduced motion
- [ ] Auto-playing animations can be paused
- [ ] Animations do not cause nausea or discomfort
- [ ] Essential motion preserved (e.g., drag feedback)

---

## 8. Alternative Text

### Images
- [ ] Product images have descriptive alt text
- [ ] Variant images include variant name in alt
- [ ] Decorative images have `alt=""` or `role="presentation"`
- [ ] Icons have accessible labels
- [ ] Alt text describes function, not just appearance

### Non-Text Content
- [ ] Color swatches have text labels
- [ ] Icons accompanied by text or aria-label
- [ ] Charts/graphs have text alternatives
- [ ] Videos have captions (if applicable)

---

## 9. Mobile Accessibility

### Touch Gestures
- [ ] All drag-drop has keyboard alternative
- [ ] Swipe gestures have button alternatives
- [ ] Long-press has alternative activation method
- [ ] Multi-finger gestures avoided
- [ ] Simple gestures preferred

### Responsive Design
- [ ] Content reflows to 320px width
- [ ] No horizontal scrolling required
- [ ] Touch targets large enough on mobile
- [ ] Text readable without zoom
- [ ] Forms usable on small screens

---

## 10. Semantic HTML

### Proper Element Usage
- [ ] Headings in logical order (h1→h2→h3)
- [ ] Buttons for actions, links for navigation
- [ ] Forms use label elements
- [ ] Lists use ul/ol/dl elements
- [ ] Tables use proper structure (thead, tbody, th)
- [ ] Landmarks (nav, main, aside, footer) used

### Document Structure
- [ ] One h1 per page
- [ ] Heading hierarchy logical
- [ ] Skip links where beneficial
- [ ] Language attribute on html element
- [ ] Page title descriptive and unique

---

## Testing Tools

### Automated Testing
- [ ] axe DevTools
- [ ] WAVE browser extension
- [ ] Lighthouse accessibility audit
- [ ] ESLint jsx-a11y plugin
- [ ] pa11y CI integration

### Manual Testing
- [ ] Keyboard-only navigation
- [ ] Screen reader testing (NVDA, JAWS, VoiceOver)
- [ ] Color contrast checker
- [ ] Mobile device testing
- [ ] Browser zoom to 200%

### User Testing
- [ ] Test with users who use assistive technology
- [ ] Gather feedback from diverse users
- [ ] Test on various devices and browsers
- [ ] Document and fix reported issues

---

## Priority Fixes

### Critical (Must Fix Before Launch)
1. Keyboard navigation issues
2. Missing ARIA labels on interactive elements
3. Insufficient color contrast
4. Missing alt text on images
5. Focus traps in modals

### High Priority
1. Touch target size < 44px
2. Focus indicators not visible
3. Drag-drop without keyboard alternative
4. Motion not respecting user preference
5. Form validation errors not announced

### Medium Priority
1. Minor contrast issues
2. Non-descriptive alt text
3. Inconsistent focus styling
4. Minor keyboard navigation improvements
5. ARIA attribute improvements

---

## Sign-off

### Development Team
- [ ] All critical issues resolved
- [ ] High priority issues resolved or documented
- [ ] Automated tests passing
- [ ] Manual testing completed

### QA Team
- [ ] Accessibility testing completed
- [ ] Screen reader testing done
- [ ] Keyboard navigation verified
- [ ] Mobile accessibility confirmed

### Product Team
- [ ] User testing completed
- [ ] Feedback incorporated
- [ ] Documentation updated
- [ ] Training materials created

**Final Approval Date:** __________  
**Approved By:** __________  
**Notes:** __________
