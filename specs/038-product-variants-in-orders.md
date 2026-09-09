# 038 - Product Variants Display in Cart and Checkout

**Feature:** Product Variants Awareness in Frontend Cart and Checkout Flow  
**Status:** Implemented  
**Date:** 2026-09-09  
**Priority:** High  
**Related Backend Spec:** 022-product-variants-in-orders.md

## Overview

This feature enhances the frontend cart and checkout experience by displaying product variant information (such as size, color, or other attributes) throughout the user journey. When customers add product variants to their cart, they can now clearly see which variant they selected at every step from cart to order confirmation.

## Problem Statement

Previously, the frontend cart and checkout flow did not display variant-specific information:

- Cart items showed only the base product name without variant details
- Customers couldn't distinguish between different variants of the same product in their cart
- Checkout summary didn't indicate which variant was being purchased
- Order confirmation page lacked variant context

This led to:
- Customer confusion about which variant they ordered
- Increased support inquiries ("Which size did I order?")
- Potential order errors when customers ordered wrong variants

## Solution

### Type System Updates

#### Updated `CartItem` Interface (`types/api.ts`)

```typescript
export interface CartItem {
  id: string;
  cartId: string;
  productId: string;
  variantId?: string | null;
  product: Product;
  variant?: ProductVariant | null;     // Backend provides full variant object
  quantity: number;
  price?: number;
  effectivePrice?: number;              // NEW: Actual price (variant or product)
  subtotal?: number;
  itemTotal?: number;
  createdAt?: string;
  updatedAt?: string;
}
```

#### Updated `OrderItem` Interface (`types/api.ts`)

```typescript
export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  variantId?: string | null;
  productName: string;
  sku: string;
  variantName?: string | null;                        // NEW: Variant name
  variantAttributes?: Record<string, string> | null;   // NEW: Attributes
  quantity: number;
  unitPrice: string | number;
  totalPrice: string | number;
  price: number;
  product?: Product;
  variant?: ProductVariant | null;
  createdAt?: string;
}
```

#### Cart Store Interface (`store/useCartStore.ts`)

```typescript
export interface CartItem {
  id: string;
  slug: string;
  name: string;
  price: string;
  priceValue: number;
  image: string;
  category: string;
  quantity: number;
  cartItemId?: string;
  variantId?: string;           // Variant ID if selected
  variantLabel?: string;        // NEW: Human-readable variant info
}
```

**Note:** `variantLabel` is a formatted string like "Size: Large, Color: Blue" that's easy to display in the UI.

## UI Component Changes

### 1. Cart Page (`app/(protected)/cart/page.tsx`)

#### Mobile Layout Update

```tsx
<div className="flex-1 min-w-0">
  <span className="font-jaldi text-xs text-ibd-navy uppercase tracking-widest">
    {item.category}
  </span>
  <Link href={`/product/${item.slug}`} target="_blank">
    <h3 className="font-jaldi font-bold text-sm text-ibd-dark leading-snug mt-0.5">
      {item.name}
    </h3>
  </Link>
  {item.variantLabel && (
    <p className="font-jaldi text-xs text-gray-500 mt-0.5">
      {item.variantLabel}
    </p>
  )}
  <p className="font-jaldi font-bold text-ibd-navy text-sm mt-1">
    {item.price}
  </p>
  {/* ... quantity controls ... */}
</div>
```

#### Desktop Layout Update

```tsx
<div className="min-w-0">
  <span className="font-jaldi text-xs text-ibd-navy uppercase tracking-widest">
    {item.category}
  </span>
  <Link href={`/product/${item.slug}`} target="_blank">
    <h3 className="font-jaldi font-bold text-sm text-ibd-dark leading-snug mt-0.5 truncate">
      {item.name}
    </h3>
  </Link>
  {item.variantLabel && (
    <p className="font-jaldi text-xs text-gray-500 mt-0.5 truncate">
      {item.variantLabel}
    </p>
  )}
</div>
```

**Visual Design:**
- Variant label appears below product name
- Uses smaller font size (text-xs) and gray color (text-gray-500)
- Truncates on desktop to prevent overflow
- Maintains clean, scannable layout

### 2. Checkout Order Summary (`app/(protected)/checkout/components/OrderSummary.tsx`)

```tsx
<div className="flex-1 min-w-0">
  <h3 className="font-jaldi text-sm font-bold text-ibd-dark truncate">
    {item.name}
  </h3>
  <p className="font-jaldi text-xs text-gray-500 truncate">
    {item.category}
  </p>
  {item.variantLabel && (
    <p className="font-jaldi text-xs text-gray-600 truncate mt-0.5">
      {item.variantLabel}
    </p>
  )}
  <div className="flex items-center justify-between mt-1">
    <span className="font-jaldi text-xs text-gray-500">Qty: {item.quantity}</span>
    <span className="font-jaldi text-sm font-bold text-ibd-navy">
      Rs. {(item.priceValue * item.quantity).toLocaleString()}
    </span>
  </div>
</div>
```

**Design Notes:**
- Variant info uses slightly darker gray (text-gray-600) to differentiate from category
- Maintains consistent spacing with `mt-0.5`
- All text truncates to prevent breaking sidebar layout

## User Experience Flow

### Adding Variant to Cart

1. User selects variant on product detail page (e.g., "A4 Size - Blue Cover")
2. Product is added to cart with `variantId` and `variantLabel`
3. Cart badge updates to show item count

### Viewing Cart

1. User navigates to cart page
2. Each cart item displays:
   - Product image
   - Category
   - Product name (bold)
   - **Variant label** (new, below name, gray text)
   - Price
   - Quantity controls
   - Total price

**Example Display:**
```
Notebook
Stationery
A4 Size - Blue Cover        ← Variant label
Rs. 150
[- 2 +]                     Total: Rs. 300
```

### Checkout Summary

1. User proceeds to checkout
2. Order summary sidebar shows:
   - Product thumbnail
   - Product name
   - Category
   - **Variant label** (new)
   - Quantity and price

### Order Confirmation

Order confirmation emails display variant information (handled by backend):
- Variant name below product name
- Variant attributes as pills/chips
- Both customer and admin emails include variant details

## Responsive Design

### Mobile (< 768px)
- Variant label appears below product name
- Full-width layout with image on left
- Variant text doesn't wrap, uses single line with ellipsis if needed

### Tablet (768px - 1023px)
- Similar to desktop grid layout
- Variant label truncates to fit column width

### Desktop (≥ 1024px)
- Grid layout with dedicated columns
- Variant label in product column with truncation
- Maintains alignment across all rows

## Edge Cases Handled

### No Variant Selected
- `variantLabel` is undefined
- No variant text displayed
- Layout remains consistent

### Long Variant Labels
- Text truncates with ellipsis (`truncate` class)
- Prevents layout breaking
- Full text visible on hover (browser default)

### Multiple Variants of Same Product
- Each appears as separate cart line item
- Distinguished by different variant labels
- Proper quantity and pricing per variant

### Variant Price Different from Base Price
- Backend provides `effectivePrice`
- Frontend uses correct price for calculations
- Cart total reflects variant pricing

## Styling Guidelines

### Typography
- **Product Name:** `font-bold text-sm text-ibd-dark`
- **Variant Label:** `font-jaldi text-xs text-gray-500` (cart) or `text-gray-600` (checkout)
- **Category:** `text-xs text-ibd-navy uppercase tracking-widest`

### Spacing
- Variant label: `mt-0.5` below product name
- Maintains consistent vertical rhythm
- Doesn't disrupt existing spacing system

### Colors
- Gray-500 (#6B7280) for cart variant labels
- Gray-600 (#4B5563) for checkout variant labels
- Matches existing color scheme

## Testing Scenarios

### Cart Page
- [ ] Add product without variant → no variant label shown
- [ ] Add product with variant → variant label displays correctly
- [ ] Add multiple variants of same product → each shows distinct label
- [ ] Variant label truncates on long text
- [ ] Mobile and desktop layouts both show variant info
- [ ] Variant label matches what was selected on product page

### Checkout
- [ ] Order summary shows variant labels
- [ ] Variant info visible throughout checkout steps
- [ ] Review step shows correct variant details
- [ ] Pricing calculations use variant prices

### Edge Cases
- [ ] Empty cart → no errors
- [ ] Cart with mix of variant/non-variant items → both display correctly
- [ ] Very long variant labels → truncate properly
- [ ] Special characters in variant attributes → render correctly

## Accessibility

- Variant labels use semantic HTML (paragraph tags)
- Text color meets WCAG contrast requirements (gray-500/600 on white)
- Screen readers announce variant information after product name
- No color-only information (text is readable regardless)

## Performance Considerations

- No additional API calls required (variant data comes with cart response)
- Rendering performance unaffected (simple conditional rendering)
- No images or heavy assets added
- Text truncation is CSS-based (no JS computation)

## Browser Compatibility

- Works in all modern browsers (Chrome, Firefox, Safari, Edge)
- CSS truncation supported in all target browsers
- No polyfills required
- Responsive design tested across devices

## Known Limitations

1. **No variant images in cart:** Currently uses base product image, not variant-specific image
2. **No attribute chips in frontend:** Attributes shown as plain text, unlike email templates
3. **Truncation without tooltip:** Full text only visible via browser default, no custom tooltip

## Future Enhancements

1. **Variant Images:** Show variant-specific images in cart
2. **Attribute Chips:** Render attributes as styled chips like in emails
3. **Quick Variant Change:** Allow changing variant from cart without going back to product page
4. **Variant Comparison:** Side-by-side comparison of variants in cart
5. **Variant Filters:** Filter order history by variant attributes

## Migration Notes

**No breaking changes:**
- Existing cart items without variants work unchanged
- New variant display is additive (conditional rendering)
- No localStorage or data migration required
- Backward compatible with existing cart state

## Files Modified

### Type Definitions
- `/types/api.ts` - Added variant fields to CartItem and OrderItem

### Store
- `/store/useCartStore.ts` - Already had variantId and variantLabel support

### UI Components
- `/app/(protected)/cart/page.tsx` - Added variant display to both mobile and desktop layouts
- `/app/(protected)/checkout/components/OrderSummary.tsx` - Added variant display to order summary

## Related Documentation

- **Backend Spec:** `ibd-backend/specs/022-product-variants-in-orders.md`
- **Email Templates:** See backend email.service.ts for variant display in emails
- **Product Variants Schema:** See Prisma schema for ProductVariant model

## Support and Troubleshooting

### Variant Not Displaying
1. Check that `variantLabel` is set when adding to cart
2. Verify backend is returning variant data in cart response
3. Ensure conditional rendering `{item.variantLabel && ...}` is present

### Layout Issues
1. Confirm `truncate` class is applied
2. Check parent container has `min-w-0` for truncation to work
3. Verify spacing classes (mt-0.5) are correct

### Pricing Discrepancies
1. Ensure backend sends `effectivePrice` with variant price
2. Check cart calculations use correct price field
3. Verify variant price is properly parsed as number

---

**Implementation Complete:** Product variants are now fully displayed throughout the frontend cart and checkout flow, providing clear visibility into which variants customers have selected.
