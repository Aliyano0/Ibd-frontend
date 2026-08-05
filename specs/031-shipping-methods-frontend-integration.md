# Spec 031: Shipping Methods Frontend Integration

**Related Backend Spec:** 016-order-total-validation-system.md  
**Date:** 2026-08-04  
**Status:** Implemented  

---

## Overview

This spec documents the frontend integration of dynamic shipping methods management system. Previously, shipping options were hardcoded in the checkout page. Now they are fetched from the backend API and can be managed by admins through a dedicated UI.

## Problems Solved

### 1. Hardcoded Shipping Options
**Before:**
```typescript
// CheckoutClient.tsx (old)
const SHIPPING_OPTIONS = [
  { id: "standard",  label: "Standard Delivery", duration: "5–7 business days", price: 0 },
  { id: "express",   label: "Express Delivery",   duration: "2–3 business days", price: 150 },
  { id: "overnight", label: "Overnight Delivery", duration: "Next business day",  price: 350 },
];
```

**Issues:**
- Required code deployment to change shipping costs
- No admin control
- Cannot disable methods temporarily
- No regional pricing support

**After:**
- Shipping methods fetched from `/api/v1/shipping-methods`
- Admin can manage through UI at `/admin/shipping-methods`
- Changes reflect immediately without deployment

---

## Implementation

### 1. Server Actions

**File:** `app/actions/shippingMethods.ts`

```typescript
'use server';

import { apiClient } from '@/lib/api-client';
import { handleApiError } from '@/lib/errors';
import type { ApiResponse, ShippingMethod } from '@/types/api';

/**
 * Get active shipping methods (public)
 */
export async function getShippingMethods(): Promise<ApiResponse<{ shippingMethods: ShippingMethod[] }>> {
  try {
    const response = await apiClient<{ shippingMethods: ShippingMethod[] }>('/shipping-methods', {
      requireAuth: false,
    });
    return response;
  } catch (error: any) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: undefined,
    };
  }
}
```

**File:** `app/actions/adminShipping.ts`

```typescript
'use server';

import { apiClient } from '@/lib/api-client';
import { handleApiError } from '@/lib/errors';
import type { ApiResponse, ShippingMethod } from '@/types/api';

export interface CreateShippingMethodData {
  name: string;
  code: string;
  description?: string;
  duration: string;
  baseCost: number;
  isActive?: boolean;
  displayOrder?: number;
}

export interface UpdateShippingMethodData {
  name?: string;
  code?: string;
  description?: string;
  duration?: string;
  baseCost?: number;
  isActive?: boolean;
  displayOrder?: number;
}

// Get all shipping methods (admin only)
export async function getAllShippingMethodsAdmin(): Promise<ApiResponse<{ shippingMethods: ShippingMethod[] }>>

// Create shipping method (admin only)
export async function createShippingMethod(data: CreateShippingMethodData): Promise<ApiResponse<ShippingMethod>>

// Update shipping method (admin only)
export async function updateShippingMethod(id: string, data: UpdateShippingMethodData): Promise<ApiResponse<ShippingMethod>>

// Delete shipping method (admin only)
export async function deleteShippingMethod(id: string): Promise<ApiResponse<void>>
```

---

### 2. Type Definitions

**File:** `types/api.ts`

```typescript
export interface ShippingMethod {
  id: string;
  name: string;
  code: string;
  description?: string;
  duration: string;
  baseCost: number;
  isActive?: boolean;
  displayOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}
```

---

### 3. Checkout Page Integration

**File:** `app/checkout/CheckoutClient.tsx`

**Key Changes:**

#### State Management
```typescript
const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
const [shippingMethodsLoading, setShippingMethodsLoading] = useState(true);
const [shippingId, setShippingId] = useState<string>("");
```

#### Fetch Shipping Methods
```typescript
useEffect(() => {
  const loadShippingMethods = async () => {
    setShippingMethodsLoading(true);
    try {
      const response = await getShippingMethods();
      if (response.success && response.data) {
        const methods = response.data.shippingMethods;
        setShippingMethods(methods);

        // Auto-select first method
        if (methods.length > 0 && !shippingId) {
          setShippingId(methods[0].id);
        }
      } else {
        console.error('Failed to load shipping methods:', response.message);
        triggerToast('Failed to load shipping options');
      }
    } catch (error) {
      console.error('Error loading shipping methods:', error);
    } finally {
      setShippingMethodsLoading(false);
    }
  };

  if (isHydrated) {
    loadShippingMethods();
  }
}, [isHydrated]);
```

#### Calculate Total
```typescript
const selectedShippingMethod = shippingMethods.find((m) => m.id === shippingId);
const shippingCost = selectedShippingMethod?.baseCost ?? 0;
const discount = promoValidation?.valid ? (promoValidation.discountAmount ?? 0) : 0;
const total = subtotal() + shippingCost - discount;
```

#### Render Shipping Options
```typescript
<div className="space-y-2.5">
  {shippingMethods.map((opt) => (
    <label 
      key={opt.id} 
      onClick={() => setShippingId(opt.id)}
      className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
        shippingId === opt.id ? "border-ibd-navy bg-ibd-navy/5" : "border-gray-100 hover:border-gray-200"
      }`}
    >
      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
        shippingId === opt.id ? "border-ibd-navy" : "border-gray-300"
      }`}>
        {shippingId === opt.id && <div className="w-2 h-2 rounded-full bg-ibd-navy" />}
      </div>
      <div className="flex-1">
        <div className="flex items-center justify-between">
          <span className="font-jaldi font-bold text-sm text-ibd-dark">{opt.name}</span>
          <span className="font-jaldi font-bold text-sm text-ibd-navy">
            {opt.baseCost === 0 ? "Free" : `Rs. ${opt.baseCost.toLocaleString()}`}
          </span>
        </div>
        <span className="font-jaldi text-xs text-gray-400">{opt.duration}</span>
      </div>
    </label>
  ))}
</div>
```

#### Send Shipping Method ID in Order
```typescript
const orderData: CreateOrderData = {
  // ... other fields
  shippingMethodId: shippingId,
  expectedTotal: total,
  notes: `Shipping: ${selectedShippingMethod?.name ?? 'Standard'}`,
};
```

---

### 4. Admin Shipping Methods Page

**File:** `app/admin/shipping-methods/page.tsx`

**Features:**

#### 1. List All Shipping Methods
- Displays all shipping methods (active and inactive)
- Shows: name, code, duration, base cost, display order, active status
- Card-based layout with hover effects
- Color-coded status badges (green for active, gray for inactive)

#### 2. Create Shipping Method
- "Add Method" button opens modal
- Form fields:
  - Name (required)
  - Code (required, auto-lowercase, no spaces)
  - Duration (required)
  - Base Cost (required, number input)
  - Description (optional)
  - Display Order (optional, default 0)
  - Is Active (checkbox, default true)
- Real-time validation
- Shows loading state during submission
- Success/error messages

#### 3. Edit Shipping Method
- "Edit" button on each card opens modal
- Pre-fills form with existing data
- Same validation as create
- Updates reflect immediately

#### 4. Delete Shipping Method
- "Delete" button on each card
- Confirmation modal with warning
- Handles error when method is in use
- Suggests setting to inactive instead

#### 5. Loading & Error States
- Loading spinner while fetching
- Empty state with prompt to create first method
- Error messages for API failures
- Form validation errors

**Key Code Sections:**

```typescript
export default function AdminShippingMethodsPage() {
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  
  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingMethod, setEditingMethod] = useState<ShippingMethod | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  
  // Form state
  const [formData, setFormData] = useState<CreateShippingMethodData>({
    name: "",
    code: "",
    description: "",
    duration: "",
    baseCost: 0,
    isActive: true,
    displayOrder: 0,
  });
  const [formLoading, setFormLoading] = useState(false);
  
  // CRUD operations
  const handleSubmit = async (e: React.FormEvent) => { /* ... */ };
  const handleDelete = async (id: string) => { /* ... */ };
  
  // Renders: header, list, create/edit modal, delete confirmation
}
```

---

## User Flows

### Customer Flow (Checkout)

1. **Add items to cart**
2. **Navigate to checkout** (`/checkout`)
3. **Fill shipping information**
4. **Select shipping method:**
   - See loading state while methods fetch
   - View all active shipping methods
   - Each shows: name, duration, cost
   - First method auto-selected
   - Click to select different method
   - Order total updates in real-time
5. **Continue to payment and review**
6. **Place order**
   - Backend validates total
   - Includes shipping method ID
   - Order stored with method reference

### Admin Flow (Management)

1. **Login as admin**
2. **Navigate to** `/admin/shipping-methods`
3. **View all methods** (active and inactive)
4. **Create new method:**
   - Click "Add Method"
   - Fill form with method details
   - Submit and see success message
   - New method appears immediately
5. **Edit existing method:**
   - Click "Edit" on method card
   - Modify fields
   - Submit changes
   - Updates reflect immediately
6. **Deactivate method:**
   - Edit method
   - Uncheck "Active"
   - Method hidden from checkout but preserved
7. **Delete unused method:**
   - Click "Delete"
   - Confirm in modal
   - Method removed if no orders use it
   - Error shown if in use

---

## UI/UX Improvements

### Checkout Page

**Before:**
- Hardcoded list of 3 options
- Static pricing
- No loading states

**After:**
- Dynamic list from API
- Loading spinner during fetch
- Empty state if no methods
- Error handling for API failures
- Real-time total recalculation
- Visual feedback on selection
- Displays free shipping clearly

### Admin Page

**Features:**
- Modern card-based layout
- Color-coded status badges
- Responsive grid (1-3 columns based on screen size)
- Icons for duration, cost, display order
- Hover effects on cards
- Modal forms for create/edit
- Confirmation modals for delete
- Toast/banner notifications for success/errors
- Loading states for async operations
- Validation feedback

---

## Edge Cases Handled

### 1. No Shipping Methods Available
**Scenario:** Admin disables all methods  
**Handling:**
- Checkout shows "No shipping methods available"
- Cannot proceed to place order
- Admin sees message in empty state

### 2. Shipping Method Deleted During Checkout
**Scenario:** User has method selected, admin deletes it  
**Handling:**
- Backend validates method exists before order creation
- Returns error if not found
- User prompted to refresh and select valid method

### 3. Price Changed During Checkout
**Scenario:** User loads checkout, admin changes cost, user submits  
**Handling:**
- Backend validates expectedTotal vs calculated
- Rejects if mismatch > 0.01
- User sees error: "Price mismatch detected. Please refresh your cart and try again."

### 4. Delete Method in Use
**Scenario:** Admin tries to delete method used by orders  
**Handling:**
- Backend counts orders using method
- Rejects delete with message: "Cannot delete shipping method. X orders use this method. Set to inactive instead."
- Admin modal shows error
- Method remains in list

### 5. Duplicate Code
**Scenario:** Admin creates method with existing code  
**Handling:**
- Backend validates code uniqueness
- Returns error: "Shipping method code already exists"
- Form shows validation error

---

## Testing Checklist

### Checkout Integration
- ☐ Methods load on page mount
- ☐ Loading state displays
- ☐ Empty state if no methods
- ☐ First method auto-selected
- ☐ Selection changes update total
- ☐ Free shipping displays correctly
- ☐ Shipping cost added to order total
- ☐ Method ID sent with order request
- ☐ Order fails if invalid method
- ☐ Price mismatch detected

### Admin Page - Read
- ☐ All methods display (active & inactive)
- ☐ Status badges correct
- ☐ Loading state on mount
- ☐ Empty state if no methods
- ☐ Error handling for API failures

### Admin Page - Create
- ☐ Modal opens on "Add Method" click
- ☐ Form fields required/optional correct
- ☐ Code auto-formats (lowercase, no spaces)
- ☐ Number inputs validated
- ☐ Duplicate code error shown
- ☐ Success message on create
- ☐ Method appears in list
- ☐ Method available on checkout immediately

### Admin Page - Update
- ☐ Modal pre-fills with existing data
- ☐ Can update name, cost, status, etc.
- ☐ Success message on update
- ☐ Changes reflect in list
- ☐ New cost applies to new orders
- ☐ Invalid ID error handled

### Admin Page - Delete
- ☐ Confirmation modal appears
- ☐ Can cancel deletion
- ☐ Success on delete unused method
- ☐ Error if method in use
- ☐ Method removed from list on success
- ☐ Method no longer on checkout

### Responsive Design
- ☐ Desktop (1920px+): 3 columns
- ☐ Tablet (768px-1919px): 2 columns
- ☐ Mobile (<768px): 1 column
- ☐ Modals responsive
- ☐ Forms usable on mobile

---

## Performance Considerations

1. **Checkout Page:**
   - Methods fetched once on mount
   - No re-fetching on re-render
   - Minimal state updates
   - Total calculated in real-time (no API call)

2. **Admin Page:**
   - Methods cached in state
   - Only re-fetches after mutations (create, update, delete)
   - Modal state doesn't trigger list re-render

3. **API Calls:**
   - Public endpoint no auth required
   - Admin endpoints require auth token
   - Responses are small (shipping methods typically < 10 items)

---

## Security

1. **Public Endpoint:**
   - `/api/v1/shipping-methods` - no auth required
   - Only returns active methods
   - Safe for unauthenticated users

2. **Admin Endpoints:**
   - `/api/v1/shipping-methods/admin/*` - requires admin role
   - Authorization checked in backend middleware
   - Frontend checks but backend enforces

3. **Order Validation:**
   - Backend validates shipping method exists
   - Backend validates total calculation
   - Prevents price manipulation

---

## Future Enhancements

1. **Regional Pricing:**
   - Different costs based on city/region
   - Already designed in backend schema
   - Frontend would show appropriate cost based on address

2. **Conditional Availability:**
   - Show methods based on cart contents
   - E.g., heavy items might not qualify for express
   - Requires additional backend logic

3. **Estimated Delivery Date:**
   - Calculate delivery date based on method duration
   - Show on checkout and in order confirmation
   - "Estimated delivery: Aug 12, 2026"

4. **Bulk Operations:**
   - Enable/disable multiple methods at once
   - Update display order via drag-and-drop
   - Bulk cost adjustments

5. **Shipping Zones:**
   - Define zones (e.g., Karachi, Punjab, Rest of Pakistan)
   - Different methods/costs per zone
   - More granular than regional pricing

---

## Documentation

### For Developers
- API endpoints documented in backend spec 016
- Type definitions in `types/api.ts`
- Server actions follow standard pattern
- Admin page uses same UI patterns as other admin pages

### For Admins
- Access at `/admin/shipping-methods`
- Add, edit, delete methods
- Set methods to inactive instead of deleting if in use
- Changes reflect immediately on checkout
- Lower display order = appears first

### For Support
- Orders now include `shippingMethodId` field
- Can query orders by shipping method
- Historical shipping cost preserved in order
- If method deleted, order still has the data

---

## Migration Notes

**From Hardcoded to Dynamic:**

1. ✅ Backend endpoints deployed
2. ✅ Database seeded with initial methods
3. ✅ Frontend fetches from API
4. ✅ Admin UI deployed
5. ✅ Checkout sends method ID
6. ✅ Orders store method reference

**No Breaking Changes:**
- Old orders still readable
- New orders use new system
- Checkout gracefully handles empty methods

---

## Success Metrics

1. **Flexibility:**
   - ✅ Admin can change costs without deployment
   - ✅ Admin can enable/disable methods
   - ✅ Changes reflect immediately

2. **Data Integrity:**
   - ✅ All orders store shipping method reference
   - ✅ Total validation prevents price manipulation
   - ✅ Historical data preserved

3. **User Experience:**
   - ✅ Customers see all available methods
   - ✅ Clear display of costs and duration
   - ✅ Smooth selection and checkout flow

4. **Admin Experience:**
   - ✅ Easy to manage methods via UI
   - ✅ Clear feedback on actions
   - ✅ Safe deletion (prevents if in use)

---

## Related Files

### Frontend
- `app/actions/shippingMethods.ts` - Public methods API
- `app/actions/adminShipping.ts` - Admin CRUD API
- `app/checkout/CheckoutClient.tsx` - Checkout integration
- `app/admin/shipping-methods/page.tsx` - Admin UI
- `types/api.ts` - Type definitions

### Backend (Reference)
- `src/routes/shippingMethod.routes.ts` - API routes
- `src/controllers/shippingMethod.controller.ts` - Controllers
- `src/services/shippingMethod.service.ts` - Business logic
- `src/validators/shippingMethod.validator.ts` - Input validation

---

## Approval

**Implemented By:** Claude (Kiro)  
**Date:** 2026-08-04  
**Status:** ✅ Complete  
**Test Cases:** See `016-order-total-validation-system-TEST-CASES.md`
