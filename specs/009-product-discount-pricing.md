# Feature Specification: Product Discount Pricing

**Feature ID:** 009
**Feature Name:** Product Discount Pricing with Original Price
**Date Created:** 2026-06-25
**Status:** Implemented

## Overview

This feature adds support for discount pricing on products by introducing an optional `originalPrice` field. When set, this allows the system to display the original price alongside the current discounted price, helping customers see the savings they're getting.

## Business Requirements

- Products should support an optional original price field for showing discounts
- The original price should be higher than or equal to the current price (validation on frontend)
- Discount percentage can be calculated: `(originalPrice - price) / originalPrice * 100`
- The field is completely optional - products without discounts don't need it set
- Backend should validate that originalPrice is positive if provided

## Technical Implementation

### Database Schema Changes

**File:** `/mnt/c/Study/ibd-backend/prisma/schema.prisma`

Added new field to Product model:

```prisma
model Product {
  // ... existing fields
  price               Decimal  @db.Decimal(10, 2)
  originalPrice       Decimal? @db.Decimal(10, 2)  // NEW: Optional field for discount pricing
  // ... rest of fields
}
```

**Migration:** `20260625235155_add_original_price_to_products`

### Backend Updates

#### 1. Validation Schemas

**File:** `/mnt/c/Study/ibd-backend/src/validators/product.validator.ts`

**Create Product Schema:**
```typescript
export const createProductSchema = z.object({
  // ... existing fields
  price: z.number().positive('Price must be positive'),
  originalPrice: z.number().positive('Original price must be positive').optional(),
  // ... rest of fields
});
```

**Update Product Schema:**
```typescript
export const updateProductSchema = z.object({
  // ... existing fields
  price: z.number().positive().optional(),
  originalPrice: z.number().positive().optional().nullable(),
  // ... rest of fields
});
```

### Frontend Updates

#### 1. Type Definitions

**File:** `/mnt/c/Study/ibd-frontend/types/api.ts`

```typescript
export interface Product {
  id: string;
  name: string;
  // ... other fields
  price: string | number;
  originalPrice?: string | number | null;  // NEW: Optional discount price field
  // ... rest of fields
}
```

#### 2. Product Creation Form

**File:** `/mnt/c/Study/ibd-frontend/app/admin/products/new/page.tsx`

**Form State:**
```typescript
const [formData, setFormData] = useState({
  // ... existing fields
  price: "",
  originalPrice: "",  // NEW: Added to form state
  // ... rest of fields
});
```

**Form UI - Pricing Section:**
```tsx
<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
  <div>
    <label>Price (Rs.) *</label>
    <input type="number" name="price" required />
    <p className="text-xs text-gray-400">Current selling price</p>
  </div>

  <div>
    <label>Original Price (Rs.)</label>
    <input type="number" name="originalPrice" />
    <p className="text-xs text-gray-400">Optional: Price before discount</p>
  </div>

  {/* Stock fields */}
</div>
```

**Submission:**
```typescript
const productData = {
  // ... existing fields
  price: parseFloat(formData.price),
  originalPrice: formData.originalPrice ? parseFloat(formData.originalPrice) : undefined,
  // ... rest of fields
};
```

#### 3. Product Edit Form

**File:** `/mnt/c/Study/ibd-frontend/app/admin/products/[id]/page.tsx`

Similar updates to the product edit form:
- Added `originalPrice` to form state
- Added originalPrice input field in the pricing section
- Handles optional originalPrice in form submission

## Usage Examples

### Creating a Product with Discount

```typescript
const productData = {
  name: "Premium Notebook",
  sku: "NB-001",
  price: 450,                    // Current discounted price
  originalPrice: 600,            // Original price before discount
  categoryId: "books-category-id",
  // ... other fields
};
```

**Discount calculation:** (600 - 450) / 600 * 100 = 25% off

### Creating a Product without Discount

```typescript
const productData = {
  name: "Regular Pen",
  sku: "PEN-001",
  price: 50,                     // Regular price
  originalPrice: undefined,      // No discount - field not set
  categoryId: "stationery-category-id",
  // ... other fields
};
```

## Frontend Display Recommendations

When displaying products, check if `originalPrice` exists:

```tsx
{product.originalPrice && product.originalPrice > product.price && (
  <div className="pricing">
    <span className="line-through text-gray-400">
      Rs. {product.originalPrice}
    </span>
    <span className="text-red-600 font-bold">
      Rs. {product.price}
    </span>
    <span className="badge">
      {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% OFF
    </span>
  </div>
)}
```

## Validation Rules

1. **Backend:**
   - `originalPrice` must be positive if provided
   - Field is optional and nullable

2. **Frontend:**
   - `originalPrice` input accepts decimal values
   - No client-side validation that originalPrice > price (business decision)
   - Field can be left empty (treated as undefined)

## Database Migration

```sql
-- Migration: 20260625235155_add_original_price_to_products
ALTER TABLE "products"
ADD COLUMN "originalPrice" DECIMAL(10,2);
```

## Testing Checklist

- [x] Database migration applied successfully
- [x] Backend validates positive originalPrice when provided
- [x] Backend accepts null/undefined originalPrice
- [x] Frontend form includes originalPrice field
- [x] Product creation with originalPrice works
- [x] Product creation without originalPrice works
- [x] Product update can set originalPrice
- [x] Product update can clear originalPrice (set to null)
- [x] TypeScript types updated and compile successfully
- [x] Build passes without errors

## Related Features

- **Product Management:** Core product CRUD operations
- **Category Management:** Products are organized by categories (Books, Stationery)
- **Admin Dashboard:** Product listing should show discount indicators

## Future Enhancements

1. **Discount Validation:** Add frontend validation to ensure originalPrice >= price
2. **Bulk Discount Operations:** Admin feature to apply discounts to multiple products
3. **Scheduled Discounts:** Time-based discount periods (start/end dates)
4. **Discount Analytics:** Track which discounted products perform best
5. **Customer Display:** Implement discount badges and strikethrough pricing on product pages

## Notes

- The `originalPrice` field is intentionally optional to support both regular and discounted products
- No automatic discount calculation is implemented - prices are set manually by admins
- The field stores the full original price, not the discount amount or percentage
