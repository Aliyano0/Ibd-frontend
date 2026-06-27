# 011 - Product In Stock Field

**Status**: Implemented
**Date**: 2026-06-27
**Author**: IBD Development Team

## Overview

The `inStock` boolean field provides manual inventory control, allowing administrators to mark products as unavailable for purchase regardless of the `stockQuantity` value. This is useful for products that are temporarily unavailable, discontinued, or require manual restocking approval.

## Business Logic

### Stock vs InStock Distinction

- **`stockQuantity`**: Numeric inventory count (automatic)
- **`inStock`**: Manual availability flag (override)

A product is only available for purchase when **both** conditions are met:
- `inStock === true`
- `stockQuantity > 0`

### Use Cases

1. **Temporary Unavailability**: Product exists but cannot be sold temporarily
2. **Discontinued Items**: Keep product visible but prevent purchases
3. **Manual Approval**: Require admin approval before making restocked items available
4. **Seasonal Products**: Mark products as unavailable outside their season

## Backend Implementation

### Database Schema

**File**: `/mnt/c/Study/ibd-backend/prisma/schema.prisma`

```prisma
model Product {
  id                  String   @id @default(cuid())
  name                String
  inStock             Boolean  @default(true)  // Manual availability flag
  stockQuantity       Int      @default(0)     // Actual inventory count
  // ... other fields
}
```

**Default Value**: `true` (products are in stock by default)

### Validation

**File**: `/mnt/c/Study/ibd-backend/src/validators/product.validator.ts`

```typescript
export const createProductSchema = z.object({
  // ...
  inStock: z.boolean().default(true),
  stockQuantity: z.number().int().min(0).default(0),
  // ...
});

export const updateProductSchema = z.object({
  // ...
  inStock: z.boolean().default(true),
  stockQuantity: z.number().int().min(0).optional(),
  // ...
});
```

## Frontend Implementation

### Type Definition

**File**: `/mnt/c/Study/ibd-frontend/types/api.ts`

```typescript
export interface Product {
  id: string;
  name: string;
  inStock: boolean;
  stockQuantity: number;
  // ... other fields
}
```

### Admin Forms

#### Add Product Page

**File**: `/mnt/c/Study/ibd-frontend/app/admin/products/new/page.tsx`

**UI Component**: Toggle switch in "Product Attributes" section

```tsx
<div className="flex items-center justify-between p-3 border border-gray-200 rounded-xl">
  <div>
    <p className="font-jaldi font-bold text-sm text-ibd-dark">In Stock</p>
    <p className="font-jaldi text-xs text-gray-500">Product is available for purchase</p>
  </div>
  <button
    type="button"
    onClick={() => setFormData(prev => ({ ...prev, inStock: !prev.inStock }))}
    className={`relative w-12 h-6 rounded-full transition-colors ${
      formData.inStock ? "bg-ibd-navy" : "bg-gray-200"
    }`}
  >
    <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
      formData.inStock ? "translate-x-6" : "translate-x-0.5"
    }`} />
  </button>
</div>
```

**Default**: `true` (checked)

#### Edit Product Page

**File**: `/mnt/c/Study/ibd-frontend/app/admin/products/[id]/page.tsx`

**UI Component**: Checkbox in product details form

```tsx
<label className="flex items-center gap-2">
  <input
    type="checkbox"
    checked={formData.inStock}
    onChange={(e) => setFormData({ ...formData, inStock: e.target.checked })}
    className="w-4 h-4 text-ibd-navy border-gray-300 rounded focus:ring-ibd-navy"
  />
  <span className="font-jaldi text-sm">In Stock</span>
</label>
```

### Customer-Facing Display

#### Out of Stock Overlay

When `inStock === false`, products display an "Out of Stock" overlay on product cards and detail pages.

**Product Grid/List Cards**:
```tsx
{!product.inStock && (
  <div className="absolute inset-0 bg-white/60 z-10 flex items-center justify-center">
    <span className="bg-gray-800 text-white font-jaldi text-xs px-3 py-1 rounded-full uppercase tracking-wide">
      Out of Stock
    </span>
  </div>
)}
```

**Product Detail Page**:
```tsx
{!product.inStock && (
  <span className="bg-gray-800 text-white font-jaldi font-bold text-[0.65rem] px-3 py-1 rounded-full uppercase tracking-wide">
    Out of Stock
  </span>
)}
```

#### Add to Cart Behavior

**File**: `/mnt/c/Study/ibd-frontend/components/Buttons.tsx`

```tsx
<button
  disabled={!product.inStock}
  className="... disabled:opacity-50 disabled:cursor-not-allowed"
>
  {product.inStock ? "Add to Cart" : "Out of Stock"}
</button>
```

When `inStock === false`:
- Add to Cart button is disabled
- Button text changes to "Out of Stock"
- Visual opacity reduced to indicate unavailability

## UI Locations

### Admin Panel
1. **Add Product Form** (`/admin/products/new`): Toggle switch
2. **Edit Product Form** (`/admin/products/[id]`): Checkbox

### Customer-Facing
1. **Product Grid Card** (`components/ProductGridCard.tsx`): Overlay + disabled button
2. **Product List Card** (`components/ProductListCard.tsx`): Overlay + disabled button
3. **Product Detail Page** (`app/product/[id]/ProductDetailClient.tsx`): Badge + disabled button
4. **Featured Section** (`components/FeaturedSection.tsx`): Overlay + disabled button
5. **New Arrivals** (`components/NewArrivals.tsx`): Overlay + disabled button

## Data Flow

### Creating a Product
1. Admin sets `inStock` toggle in add form (default: `true`)
2. Form submits `inStock` boolean to backend
3. Backend validates with Zod schema
4. Prisma creates record with `inStock` value

### Updating Stock Status
1. Admin toggles `inStock` checkbox in edit form
2. Form submits updated `inStock` value
3. Backend validates and updates database
4. Frontend immediately reflects change in UI

### Customer View
1. Product data fetched from API includes `inStock` field
2. Component checks `product.inStock` value
3. Conditionally renders:
   - Out of Stock overlay (if `false`)
   - Disabled Add to Cart button (if `false`)
   - Stock status text in product details

## Testing Checklist

### Admin Panel
- [ ] Create product with inStock = true (default)
- [ ] Create product with inStock = false
- [ ] Toggle inStock on edit page
- [ ] Verify toggle state persists after save
- [ ] Verify toggle switch visual states

### Customer Display
- [ ] Product with inStock = false shows overlay
- [ ] Product with inStock = true shows no overlay
- [ ] Add to Cart disabled when inStock = false
- [ ] Add to Cart enabled when inStock = true AND stockQuantity > 0
- [ ] Button text changes to "Out of Stock" when unavailable
- [ ] Overlay displays on grid, list, and detail views

### Edge Cases
- [ ] Product with inStock = true but stockQuantity = 0 (should be unavailable)
- [ ] Product with inStock = false but stockQuantity > 0 (should be unavailable)
- [ ] Toggle inStock while product is in cart (cart should validate)

## Future Enhancements

1. **Automatic Toggle**: Set `inStock = false` when `stockQuantity` reaches 0
2. **Restock Notifications**: Email customers when out-of-stock products become available
3. **Inventory Alerts**: Notify admins when products go out of stock
4. **Bulk Operations**: Batch update inStock status for multiple products
5. **Stock History**: Track inStock status changes over time
6. **API Filtering**: Add `inStock` parameter to products API for filtering
7. **Pre-order Support**: Allow orders for out-of-stock items with future availability date

## Related Features

- **Stock Quantity** (spec 001): Numeric inventory management
- **Low Stock Threshold** (spec 001): Automatic low inventory alerts
- **Product Badges** (spec 002): Visual indicators for product status
- **Discount Pricing** (spec 009): Price management system

## Migration Notes

The `inStock` field already exists in the database schema with a default value of `true`. No migration is required for existing products as they will automatically have `inStock = true`.
