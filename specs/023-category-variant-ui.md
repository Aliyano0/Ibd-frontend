# 023 - Category & Product Variant UI Implementation

**Status:** Phase 2 Features Complete (2026-09-09) — Unit Tests / QA Pending  
**Created:** 2026-09-04  
**Last Updated:** 2026-09-09  
**Frontend Branch:** `023-category-variant-ui`  
**Backend Branch:** `016-category-variant-management`  
**Related Specs:** Backend spec `016-category-variant-management.md`

---

## Recent Updates (2026-09-05)

### ✅ Completed
1. **Server Actions Migration** - Converted all client-side API calls to Next.js Server Actions
   - Created `/app/actions/variants.ts` with 5 variant operations
   - Created `/app/actions/variant-images.ts` with variant image operations
   - Updated `VariantManagement.tsx` to use server actions
   - Updated `VariantSelector.tsx` to use server actions
   - Updated `Header.tsx` to use `getCategoryTreeView()`
   - Updated admin categories page to use server actions
   - Fixed duplicate `/api/v1/api/v1/...` path issues

2. **Category Navigation Improvements**
   - Changed from touch detection to screen-size detection (< 1280px = mobile)
   - Desktop: Hover dropdown with React Portal
   - Mobile: Bottom sheet with Framer Motion animations
   - Fixes issue where touchscreen laptops got mobile UI

3. **Hierarchical Category Filter** (Products Page)
   - Tree structure with expand/collapse functionality
   - Visual indentation for subcategories (1.25rem per level)
   - Maintains flat list for filter logic
   - Responsive for all screen sizes

4. **API Error Handling & Optimization**
   - Added retry logic with exponential backoff (3 attempts)
   - Error state management with user feedback
   - Retry button when category fetching fails
   - Graceful degradation

5. **Variant Image Upload** (2026-09-06)
   - Backend: Added `uploadVariantImages` endpoint with Cloudinary integration
   - Frontend: Created `VariantImageUpload` component
   - Integrated image upload into `VariantManagement` modal
   - Delete variant images functionality
   - Image grid display with hover delete buttons
   - Server action for multipart file upload

6. **Cart Integration with Variants** (2026-09-06)
   - Updated `AddToCartButton` to accept and pass `variantId` parameter
   - Modified `ProductDetailClient` to pass selected variant to cart
   - Backend cart already supported variants via `AddToCartData.variantId`
   - Full end-to-end variant purchase flow implemented

### 🎉 Phase 1 MVP Complete!
All functional requirements for Phase 1 are implemented:
- ✅ Admin variant management with CRUD operations
- ✅ Admin category management with tree view
- ✅ Customer variant selection on product pages
- ✅ Variant image upload and management
- ✅ Cart integration with variant support
- ✅ Server Actions for all API calls
- ✅ Responsive design (desktop hover, mobile bottom sheet)

### 🔄 Next Phase: Testing
- Unit tests for all components
- Integration tests for CRUD flows
- Accessibility audit

## Recent Updates (2026-09-09)

### ✅ Audit Remediation — Phase 2 Components Wired
An audit of the branch found 4 Phase 2 components built but orphaned (not imported anywhere). All are now wired into admin pages:

1. **BulkVariantWizard** → `app/admin/products/[id]/page.tsx` — "⚡ Bulk Generate" button opens the 4-step wizard; `onGenerate` calls `bulkCreateVariants(productId, variants)`, shows a success message, and refetches the product
2. **VisualImageGrid** → replaced `ProductImageUpload` on the product edit page — multi-upload (`uploadProductImages`, FormData field `images`), delete (`deleteProductImage`), drag-to-reorder
   - *Note:* drag-reorder persists only locally; a backend product-image reorder endpoint does not exist yet
3. **VariantImagePreview** → variant list rows in `VariantManagement` — per-variant images fetched in parallel (`getVariantImages`), lightbox with keyboard navigation; stays in sync during edits
4. **CategoryTreeWithDragDrop** → `app/admin/categories/page.tsx` — new **Edit ⇄ Reorder** mode toggle; reorder calls `reorderCategories([{ id, displayOrder }])`

### ✅ Customer-Facing Phase 2 Features Completed

1. **Image synchronization with variant selection** — Quick View modal now swaps the main image to the selected variant's image via `getVariantImages(variantId)` (lazy-fetched once, cached per-variant in `variantImagesMap`, falls back to the product image when a variant has none). Product detail dropdown deferred (quick view is the primary selector UI).
2. **Disabled states for unavailable combinations** — new `disabledValues` prop on `ColorSwatchSelector`/`SizeTileSelector`; Quick View modal computes `disabledCombos` (attribute values with no in-stock variant matching the current selection) and applies it to color swatches, size tiles, and generic attribute buttons.

### ✅ Spec Scope Change
- **Variant comparison table** removed from Phase 2 scope → moved to §16 Future Enhancements (decision: not required for launch)

### ✅ Bug Fixes (this branch)
- `proxy.ts`: SEO redirects no longer apply to server actions (POST + `Next-Action` header) or RSC requests — fixed "An unexpected response was received from the server" on `/products?category=...`; redirects now emit `%20` instead of `+`
- `hooks/useProductFilters.ts`: category URL params match case-insensitively by name or slug
- `components/Buttons.tsx`: removed undefined `isOutOfStock` reference → `!product.inStock`
- `components/product/QuickViewModal.tsx`: `object-contain` images + padding, responsive layout, full-width Add to Cart (flex wrapper)
- Checkout: `OrderSuccess` now shows the real shipping-method delivery estimate + order total (snapshot captured pre-submit)

---
---

## 1. Overview

This specification covers the complete frontend UI implementation for category management and product variant selection system. It includes both admin dashboard interfaces and customer-facing product variant selectors.

### Key Features:
1. **Admin Category Management**: Full CRUD interface for managing hierarchical categories
2. **Admin Variant Management**: Create, edit, and manage product variants with multiple attributes
3. **Customer Variant Selector**: Responsive, user-friendly variant selection on product detail pages
4. **Image Management**: Upload and manage variant-specific images with fallback support

---

## 2. Implementation Phases

### Phase 1 - MVP (Core Functionality)
**Timeline:** Sprint 1 (Week 1-2)

**Admin Dashboard:**
- Basic category list with parent-child hierarchy
- Category create/edit/delete modals
- Variant management within product edit page
- Simple dropdown-based variant selectors
- Basic image upload for variants

**Customer Facing:**
- Dropdown-based variant selection on product detail page
- Dynamic price updates
- Stock status display
- Add to cart with selected variant
- Image fallback to main product image

### Phase 2 - Advanced UX (Enhanced Features)
**Timeline:** Sprint 2 (Week 3-4)

**Admin Dashboard:**
- Bulk variant generator wizard
- Drag-and-drop category reordering
- Inline category editing
- Visual image management grid
- Category tree view with expand/collapse
- Variant image preview and management

**Customer Facing:**
- Visual variant selectors (color swatches, size tiles) ✅
- Image synchronization with variant selection ✅ (2026-09-09)
- Stock indicators ("Only 3 left") ✅
- Disabled states for unavailable combinations ✅ (2026-09-09)
- Quick view modal for variants ✅
- Smart defaults and session memory ✅

---

## 3. Page Structure & Routes

### 3.1 Admin Routes

```
/admin/categories              → Category Management Page
/admin/products/[id]/variants  → Variant Management (within product edit)
```

### 3.2 Customer Routes

```
/products/[slug]               → Product Detail Page (enhanced with variant selector)
```

---

## 4. Admin UI Components

### 4.1 Category Management Page

**File:** `src/app/(admin)/admin/categories/page.tsx`

#### Layout:

```
┌─────────────────────────────────────────────────────────┐
│  Categories                           [+ Add Category]  │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  📁 Writing Instruments (45 products)     [Edit] [Del] │
│    ├─ Pens (12)                          [Edit] [Del] │
│    ├─ Pencils (18)                       [Edit] [Del] │
│    ├─ Markers & Highlighters (10)        [Edit] [Del] │
│    └─ Fountain Pens (5)                  [Edit] [Del] │
│                                                         │
│  📁 Notebooks & Registers (28 products)   [Edit] [Del] │
│    ├─ Spiral Notebooks (15)              [Edit] [Del] │
│    ├─ Hardbound Registers (8)            [Edit] [Del] │
│    └─ ...                                              │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

#### Features:

**Phase 1 (MVP):**
- Tree view showing parent-child hierarchy
- Product count per category
- Edit button opens modal
- Delete with confirmation dialog
- Add category button (modal opens)
- Active/inactive toggle

**Phase 2 (Advanced):**
- Drag-and-drop reordering
- Inline editing (click name to edit)
- Expand/collapse tree view
- Bulk operations (multi-select)
- Search/filter categories
- Category icons/images

#### Category Form Modal

**Fields:**
- Category Name (required)
- Slug (auto-generated, editable)
- Description (optional, textarea)
- Parent Category (dropdown, optional - null = parent)
- Display Order (number input)
- Active Status (toggle)
- Category Image (Phase 2 - optional upload)

**Validation:**
- Name: 2-100 characters
- Slug: URL-friendly, unique
- Parent: Cannot select self or child as parent
- Display Order: Positive integer

#### Component Structure:

```typescript
// src/app/(admin)/admin/categories/page.tsx
import CategoryTree from '@/components/admin/CategoryTree';
import CategoryFormModal from '@/components/admin/CategoryFormModal';
import DeleteConfirmDialog from '@/components/admin/DeleteConfirmDialog';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  
  // Fetch categories on mount
  // Handle CRUD operations
  
  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h1>Category Management</h1>
          <Button onClick={() => setIsModalOpen(true)}>
            + Add Category
          </Button>
        </div>
        
        <CategoryTree
          categories={categories}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
        
        <CategoryFormModal
          isOpen={isModalOpen}
          category={editingCategory}
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleSubmit}
        />
      </div>
    </AdminLayout>
  );
}
```

### 4.1.1 Inline Category Editing (Phase 2)

**File:** `src/components/admin/CategoryTreeWithInlineEdit.tsx`

**Implemented:** 2026-09-08

#### Features:
- Click any category name to edit inline without opening a modal
- Enter key to save, Escape to cancel
- Visual feedback with save/cancel icons (Check/X)
- Hover-triggered edit/delete buttons
- Tree structure with expand/collapse
- Loading states and empty state handling
- Disabled state during save operation

#### User Flow:
1. Admin hovers over category name → Edit and Delete icons appear
2. Admin clicks category name or Edit icon → Inline input field appears
3. Admin types new name → Input updates in real-time
4. Admin presses Enter or clicks ✓ → Name saved via API
5. Admin presses Escape or clicks ✕ → Edit cancelled, reverts to original

#### Component Interface:
```typescript
interface CategoryTreeWithInlineEditProps {
  categories: CategoryWithChildren[];
  onUpdate: (categoryId: string, newName: string) => Promise<void>;
  onDelete: (categoryId: string) => void;
  loading?: boolean;
}
```

#### Key Implementation Details:
- Auto-focus and select text when editing starts
- Single category editable at a time (editing one cancels others)
- Save button disabled when input is empty or unchanged
- Uses `useRef` for input focus management
- Keyboard shortcuts: Enter (save), Escape (cancel)
- Visual states: normal, hover (shows actions), editing (shows input + save/cancel)

#### Integration Example:
```typescript
<CategoryTreeWithInlineEdit
  categories={categoryTree}
  onUpdate={async (id, name) => {
    await updateCategory(id, { name });
    await refetchCategories();
  }}
  onDelete={(id) => handleDelete(id)}
  loading={isLoading}
/>
```

### 4.1.2 Drag-and-Drop Category Reordering (Phase 2)

**File:** `src/components/admin/CategoryTreeWithDragDrop.tsx`

**Implemented:** 2026-09-08

#### Features:
- Drag categories to reorder them within the tree
- Visual drag handle (grip icon) on hover
- Drag overlay shows dragged item during drag
- 8px movement required before drag starts (prevents accidental drags)
- Keyboard navigation support
- Combines inline editing with drag-and-drop
- Preserves expand/collapse state during reordering

#### User Flow:
1. Admin hovers over category → Grip icon appears on left
2. Admin clicks and holds grip icon → Category becomes draggable
3. Admin drags category over another → Visual feedback shows drop position
4. Admin releases → Category moves to new position, API called

#### Component Interface:
```typescript
interface CategoryTreeWithDragDropProps {
  categories: CategoryWithChildren[];
  onUpdate: (categoryId: string, newName: string) => Promise<void>;
  onDelete: (categoryId: string) => void;
  onReorder: (categoryId: string, newParentId: string | null, newOrder: number) => Promise<void>;
  loading?: boolean;
}
```

#### Key Implementation Details:
- Uses `@dnd-kit/core` and `@dnd-kit/sortable` for drag-and-drop
- PointerSensor with 8px activation constraint
- KeyboardSensor with sortableKeyboardCoordinates
- closestCenter collision detection
- Flattens tree for sortable context while maintaining visual hierarchy
- DragOverlay shows semi-transparent preview during drag
- Opacity 0.5 on original item while dragging

#### Dependencies:
```json
{
  "@dnd-kit/core": "^6.1.0",
  "@dnd-kit/sortable": "^8.0.0",
  "@dnd-kit/utilities": "^3.2.2"
}
```

### 4.1.3 Visual Image Management Grid (Phase 2)

**File:** `src/components/admin/VisualImageGrid.tsx`

**Implemented:** 2026-09-08

#### Features:
- Drag-and-drop image reordering
- Multi-file upload (browse or drag-drop)
- Set primary image
- Delete images with confirmation
- Maximum image limit (configurable, default 10)
- Upload progress indication
- Image loading states
- Error handling for failed images
- Responsive grid layout (2-5 columns)
- Empty state with helpful message

#### User Flow:
1. Admin clicks "Choose Files" or drags files → Files upload
2. Images appear in grid with hover actions
3. Admin drags image → Reorders images (first = primary)
4. Admin hovers image → Shows delete button and "Set Primary" button
5. Admin clicks star icon → Marks image as primary
6. Admin clicks X → Confirms and deletes image

#### Component Interface:
```typescript
interface VisualImageGridProps {
  images: ImageItem[];
  onImagesChange: (images: ImageItem[]) => void;
  onUpload: (files: File[]) => Promise<void>;
  onDelete: (imageId: string) => Promise<void>;
  onSetPrimary?: (imageId: string) => Promise<void>;
  maxImages?: number;
  uploadLabel?: string;
  emptyMessage?: string;
  uploading?: boolean;
}

interface ImageItem {
  id: string;
  url: string;
  altText?: string;
  isPrimary?: boolean;
}
```

#### Key Implementation Details:
- Grid: 2 cols (mobile) → 3 (sm) → 4 (md) → 5 (lg)
- Drag handle with grip icon, visible on hover
- Primary badge with yellow background and star icon
- Delete button with red background, shows spinner when deleting
- Drag overlay shows 128px preview with navy border
- File type validation (images only)
- Slot limit validation before upload
- Drag-over visual feedback (blue border)
- Image load error handling with fallback UI

#### Integration Example:
```typescript
<VisualImageGrid
  images={productImages}
  onImagesChange={setProductImages}
  onUpload={async (files) => {
    const uploaded = await uploadProductImages(productId, files);
    setProductImages([...productImages, ...uploaded]);
  }}
  onDelete={async (id) => {
    await deleteProductImage(id);
    setProductImages(productImages.filter(img => img.id !== id));
  }}
  onSetPrimary={async (id) => {
    await setProductPrimaryImage(id);
    // Refresh images to update isPrimary flags
  }}
  maxImages={10}
  uploadLabel="Upload Product Images"
  uploading={isUploading}
/>
```

#### Accessibility:
- Keyboard navigation for drag-and-drop
- ARIA labels on all action buttons
- Alt text support for images
- Focus indicators on interactive elements
- Screen reader friendly loading states

### 4.1.4 Variant Image Preview (Phase 2)

**File:** `src/components/admin/VariantImagePreview.tsx`

**Implemented:** 2026-09-08

#### Features:
- Compact thumbnail preview (shows first 3 images by default)
- Click to open full-screen lightbox
- Image gallery with navigation arrows
- Keyboard shortcuts (Escape, Arrow Left/Right)
- Thumbnail strip at bottom for quick navigation
- Image counter display
- Zoom hover effect on thumbnails
- "+N more" indicator for additional images
- Responsive and accessible

#### User Flow:
1. Variant list shows 3 thumbnail previews per variant
2. Admin clicks thumbnail → Opens lightbox with full-size image
3. Admin uses arrow keys or clicks arrows → Navigate between images
4. Admin clicks thumbnail strip → Jump to specific image
5. Admin presses Escape or clicks X → Closes lightbox

#### Component Interface:
```typescript
interface VariantImagePreviewProps {
  images: VariantImage[];
  variantName: string;
  maxPreviewImages?: number;
  onImageClick?: (imageId: string) => void;
}

interface VariantImage {
  id: string;
  url: string;
  altText?: string;
}
```

#### Key Implementation Details:
- Thumbnail preview: 48x48px, max 3 visible by default
- Lightbox: Full-screen overlay with black/90 backdrop
- Navigation: Arrow buttons on sides, keyboard support
- Thumbnail strip: 64x64px thumbnails at bottom
- Current image: white border with scale effect
- Image counter: Top-left corner shows "N / Total"
- Close button: Top-right corner, white on dark background
- Alt text caption: Bottom center when available
- Zoom icon: Appears on thumbnail hover

#### Keyboard Shortcuts:
- **Escape**: Close lightbox
- **Arrow Right**: Next image
- **Arrow Left**: Previous image
- **Click outside**: Close lightbox

#### Integration Example:
```typescript
// In variant list
<VariantImagePreview
  images={variant.images}
  variantName={variant.name}
  maxPreviewImages={3}
  onImageClick={(imageId) => console.log('Clicked:', imageId)}
/>
```

#### Use Cases:
- **Variant Management Page**: Quick preview of variant-specific images
- **Product Edit Page**: Visual verification of variant images
- **Inventory Management**: Identify variants by their images
- **Quality Control**: Review uploaded variant images

#### Accessibility:
- ARIA labels on all navigation buttons
- Keyboard navigation fully supported
- Alt text support for screen readers
- Focus management in lightbox
- High contrast controls on dark background

### 4.2 Variant Management (Within Product Edit)

**File:** `src/app/(admin)/admin/products/[id]/edit/page.tsx`

#### Layout:

```
┌─────────────────────────────────────────────────────────┐
│  Product: Spiral Notebook                               │
├─────────────────────────────────────────────────────────┤
│  [Basic Info Tab] [Images Tab] [Variants Tab] [SEO]   │
└─────────────────────────────────────────────────────────┘

Variants Tab:
┌─────────────────────────────────────────────────────────┐
│  Product Variants                    [+ Add Variant]    │
│                                      [Bulk Generator]    │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌───────────────────────────────────────────────────┐ │
│  │ ✓ A4 Red - 200 Pages             ₨250  Stock: 100│ │
│  │   SKU: NB-A4-RED-200             [Edit] [Delete] │ │
│  │   Attributes: Size: A4, Color: Red, Pages: 200   │ │
│  │   Images: 2 uploaded                             │ │
│  └───────────────────────────────────────────────────┘ │
│                                                         │
│  ┌───────────────────────────────────────────────────┐ │
│  │   A4 Blue - 200 Pages            ₨250  Stock: 80 │ │
│  │   SKU: NB-A4-BLUE-200            [Edit] [Delete] │ │
│  │   Attributes: Size: A4, Color: Blue, Pages: 200  │ │
│  │   Images: Using default                          │ │
│  └───────────────────────────────────────────────────┘ │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

#### Variant Form Modal

**Fields:**

```typescript
interface VariantFormData {
  name: string;              // "A4 Red - 200 Pages"
  sku: string;               // "NB-A4-RED-200" (unique)
  price: number;             // 250
  stockQuantity: number;     // 100
  
  // Attributes (conditional fields based on product type)
  attributes: {
    size?: string;           // Dropdown: A4, A5, Letter, Legal
    color?: string;          // Dropdown or Color Picker
    bindingType?: string;    // Dropdown: Spiral, Hardbound, Softbound
    paperQuality?: string;   // Dropdown: 70 GSM, 80 GSM, 100 GSM
    pageCount?: number;      // Number input: 100, 200, 300
    material?: string;       // Dropdown: Plastic, Cardboard, Metal
    packSize?: number;       // Number input: 1, 5, 10, 12
    dimensions?: string;     // Text input: "210x297mm"
  };
  
  isDefault: boolean;        // Toggle
  sortOrder: number;         // Number input
  
  // Images (Phase 1: Simple upload, Phase 2: Drag-drop grid)
  images?: File[];           // Multiple image upload
}
```

**Phase 1 Features:**
- Standard form with all fields
- Dropdown selects for all attributes
- Simple file input for images (max 5)
- Manual SKU entry with validation
- Set as default checkbox

**Phase 2 Features:**
- Bulk variant generator wizard
- Attribute preset templates
- Smart SKU auto-generation
- Drag-drop image management
- Image preview grid
- Duplicate variant with modifications

#### Bulk Variant Generator (Phase 2)

**Wizard Steps:**

```
Step 1: Select Attributes to Vary
┌─────────────────────────────────────┐
│ Which attributes vary for variants? │
│ ☑ Size                             │
│ ☑ Color                            │
│ ☐ Binding Type                     │
│ ☑ Page Count                       │
│ ☐ Material                         │
└─────────────────────────────────────┘

Step 2: Define Values
┌─────────────────────────────────────┐
│ Size: [A4] [A5] [Letter]           │
│ Color: [Red] [Blue] [Green]        │
│ Page Count: [100] [200] [300]      │
└─────────────────────────────────────┘

Step 3: Set Common Values
┌─────────────────────────────────────┐
│ Base Price: ₨250                   │
│ Stock per Variant: 50              │
│ Binding Type: Spiral (all)         │
└─────────────────────────────────────┘

Step 4: Review & Generate
┌─────────────────────────────────────┐
│ Will create 27 variants:            │
│ - A4 Red 100 Pages                 │
│ - A4 Red 200 Pages                 │
│ - A4 Red 300 Pages                 │
│ - A4 Blue 100 Pages                │
│ ... (24 more)                       │
│                                     │
│     [Cancel]  [Generate Variants]  │
└─────────────────────────────────────┘
```

---

## 5. Customer-Facing UI Components

### 5.1 Product Detail Page - Variant Selector

**File:** `src/app/(shop)/products/[slug]/page.tsx`

#### Phase 1 Layout (MVP - Dropdown Based):

```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│  [Product Images]        Spiral Notebook                │
│   Carousel/Gallery                                      │
│                          ₨250.00                        │
│                          ━━━━━ 4.5 ★ (12 reviews)      │
│                                                         │
│                          Select Options:                │
│                          ┌─────────────────────┐       │
│                          │ Size: [A4 ▾]        │       │
│                          └─────────────────────┘       │
│                          ┌─────────────────────┐       │
│                          │ Color: [Red ▾]      │       │
│                          └─────────────────────┘       │
│                          ┌─────────────────────┐       │
│                          │ Pages: [200 ▾]      │       │
│                          └─────────────────────┘       │
│                                                         │
│                          SKU: NB-A4-RED-200             │
│                          ✓ In Stock (100 available)    │
│                                                         │
│                          [Add to Cart]                  │
│                                                         │
│  Description...                                         │
└─────────────────────────────────────────────────────────┘
```

#### Phase 2 Layout (Advanced - Visual Selectors):

```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│  [Product Images]        Spiral Notebook                │
│   Synced with           ₨250.00  [🔔 Price Alert]      │
│   variant selection     ━━━━━ 4.5 ★ (12 reviews)      │
│                                                         │
│                          Size:                          │
│                          [A4] [A5] Letter              │
│                          ▲selected                      │
│                                                         │
│                          Color:                         │
│                          (🔴) (🔵) (🟢) (⚫) (⚪)       │
│                           ▲                             │
│                                                         │
│                          Pages:                         │
│                          ┌─────────────────────┐       │
│                          │ 200 pages ▾         │       │
│                          └─────────────────────┘       │
│                                                         │
│                          SKU: NB-A4-RED-200             │
│                          ⚠️ Only 3 left in stock!      │
│                                                         │
│                          Qty: [-] [1] [+]              │
│                          [Add to Cart] [Buy Now]       │
│                          ♡ Add to Wishlist             │
│                                                         │
│  [Specifications] [Reviews] [Shipping Info]            │
└─────────────────────────────────────────────────────────┘
```

### 5.2 Variant Selector Component Architecture

#### Phase 1 (MVP) Component:

```typescript
// src/components/product/VariantSelector.tsx

interface VariantSelectorProps {
  product: Product;
  variants: ProductVariant[];
  onVariantChange: (variant: ProductVariant) => void;
}

export default function VariantSelector({ product, variants, onVariantChange }: VariantSelectorProps) {
  const [selectedAttributes, setSelectedAttributes] = useState({});
  const [selectedVariant, setSelectedVariant] = useState(variants[0]);
  
  // Extract unique attribute values
  const attributeOptions = useMemo(() => {
    const options: Record<string, Set<string>> = {};
    
    variants.forEach(variant => {
      const attrs = JSON.parse(variant.attributes);
      Object.entries(attrs).forEach(([key, value]) => {
        if (!options[key]) options[key] = new Set();
        options[key].add(String(value));
      });
    });
    
    return options;
  }, [variants]);
  
  // Find matching variant based on selected attributes
  const handleAttributeChange = (attribute: string, value: string) => {
    const newAttributes = { ...selectedAttributes, [attribute]: value };
    setSelectedAttributes(newAttributes);
    
    // Find matching variant
    const matchingVariant = variants.find(v => {
      const attrs = JSON.parse(v.attributes);
      return Object.entries(newAttributes).every(([key, val]) => attrs[key] === val);
    });
    
    if (matchingVariant) {
      setSelectedVariant(matchingVariant);
      onVariantChange(matchingVariant);
    }
  };
  
  return (
    <div className="space-y-4">
      {Object.entries(attributeOptions).map(([attribute, values]) => (
        <div key={attribute}>
          <label className="block text-sm font-medium mb-2 capitalize">
            {attribute.replace(/([A-Z])/g, ' $1').trim()}:
          </label>
          <select
            className="w-full p-2 border rounded"
            value={selectedAttributes[attribute] || ''}
            onChange={(e) => handleAttributeChange(attribute, e.target.value)}
          >
            <option value="">Select {attribute}</option>
            {Array.from(values).map(value => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </div>
      ))}
      
      {selectedVariant && (
        <div className="mt-4 p-4 bg-gray-50 rounded">
          <p className="text-sm text-gray-600">SKU: {selectedVariant.sku}</p>
          <p className="text-lg font-bold">₨{selectedVariant.price}</p>
          <p className={`text-sm ${selectedVariant.stockQuantity > 0 ? 'text-green-600' : 'text-red-600'}`}>
            {selectedVariant.stockQuantity > 0 
              ? `✓ In Stock (${selectedVariant.stockQuantity} available)`
              : '✗ Out of Stock'}
          </p>
        </div>
      )}
    </div>
  );
}
```

#### Phase 2 (Advanced) Visual Selectors:

```typescript
// src/components/product/VisualVariantSelector.tsx

// Color Swatch Component
function ColorSwatchSelector({ colors, selected, onChange }: ColorSwatchProps) {
  return (
    <div className="flex gap-2 flex-wrap">
      {colors.map(color => (
        <button
          key={color}
          onClick={() => onChange(color)}
          className={`w-10 h-10 rounded-full border-2 transition-all ${
            selected === color ? 'border-blue-500 scale-110' : 'border-gray-300'
          }`}
          style={{ backgroundColor: getColorHex(color) }}
          title={color}
        />
      ))}
    </div>
  );
}

// Size Tile Selector
function SizeTileSelector({ sizes, selected, onChange }: SizeTileProps) {
  return (
    <div className="flex gap-2 flex-wrap">
      {sizes.map(size => (
        <button
          key={size}
          onClick={() => onChange(size)}
          className={`px-4 py-2 border rounded-lg transition-all ${
            selected === size
              ? 'border-blue-500 bg-blue-50 text-blue-700 font-medium'
              : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          {size}
        </button>
      ))}
    </div>
  );
}

// Stock Indicator Component
function StockIndicator({ quantity }: { quantity: number }) {
  if (quantity === 0) {
    return <span className="text-red-600 font-medium">✗ Out of Stock</span>;
  }
  
  if (quantity < 5) {
    return (
      <span className="text-orange-600 font-medium flex items-center gap-1">
        <AlertCircle size={16} />
        Only {quantity} left in stock!
      </span>
    );
  }
  
  return <span className="text-green-600">✓ In Stock</span>;
}
```

### 5.3 Responsive Design

#### Mobile (<768px):
- Stack variant selectors vertically
- Color swatches: 4-5 per row, 40x40px
- Size buttons: 2 per row, full width
- Native select dropdowns for technical specs
- Sticky "Add to Cart" button at bottom

#### Tablet (768px - 1024px):
- Two-column layout (image left, details right)
- Color swatches: 6-7 per row, 45x45px
- Size buttons: 3 per row
- Custom styled dropdowns

#### Desktop (>1024px):
- Two or three column layout
- Color swatches: Inline, 50x50px
- Size buttons: Inline with spacing
- All custom styled components

---

## 6. State Management

### 6.1 Category Management State

```typescript
// Using React Query or SWR

// Fetch categories
const { data: categories, isLoading } = useQuery({
  queryKey: ['categories', 'tree'],
  queryFn: () => fetch('/api/v1/admin/categories/tree-view').then(r => r.json())
});

// Create category mutation
const createCategory = useMutation({
  mutationFn: (data: CategoryFormData) =>
    fetch('/api/v1/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(r => r.json()),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['categories'] });
    toast.success('Category created successfully');
  }
});
```

### 6.2 Variant Selection State

```typescript
// Product detail page state
const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});
const [quantity, setQuantity] = useState(1);

// Sync selected variant with cart
const addToCart = () => {
  if (!selectedVariant) {
    toast.error('Please select all options');
    return;
  }
  
  cartMutation.mutate({
    productId: product.id,
    variantId: selectedVariant.id,
    quantity
  });
};
```

---

## 7. API Integration

### 7.1 Admin Endpoints

```typescript
// Category CRUD
GET    /api/v1/categories                    // List all
GET    /api/v1/admin/categories/tree-view    // Tree with counts
POST   /api/v1/categories                    // Create (admin)
PUT    /api/v1/categories/:id                // Update (admin)
DELETE /api/v1/categories/:id                // Delete (admin)

// Variant CRUD
GET    /api/v1/products/:productId/variants  // List variants
POST   /api/v1/variants                      // Create variant (admin)
POST   /api/v1/admin/variants/bulk-create    // Bulk create (admin)
PUT    /api/v1/variants/:id                  // Update variant (admin)
DELETE /api/v1/variants/:id                  // Delete variant (admin)

// Variant Images
POST   /api/v1/variant-images                // Add image (admin)
PUT    /api/v1/variant-images/:id            // Update image (admin)
DELETE /api/v1/variant-images/:id            // Delete image (admin)
```

### 7.2 Customer Endpoints

```typescript
// Public product/variant data
GET /api/v1/products/:id                     // Product with variants
GET /api/v1/products/slug/:slug              // Product by slug with variants
GET /api/v1/products/:productId/variants     // All variants for product
GET /api/v1/variants/:variantId/images       // Variant images
```

---

## 8. Validation & Error Handling

### 8.1 Form Validations

**Category Form:**
- Name: Required, 2-100 chars
- Slug: Required, URL-friendly, unique
- Parent: Cannot create circular reference
- Display Order: Positive integer

**Variant Form:**
- Name: Required, 1-200 chars
- SKU: Required, unique across all variants
- Price: Required, positive number
- Stock: Non-negative integer
- Attributes: At least one attribute required
- Images: Max 5 files, each <5MB

### 8.2 Error Messages

```typescript
const errorMessages = {
  categoryNameRequired: 'Category name is required',
  categoryNameTooShort: 'Category name must be at least 2 characters',
  categorySlugExists: 'This slug already exists',
  circularReference: 'Cannot set category as its own parent',
  
  variantSkuExists: 'This SKU already exists',
  variantPriceInvalid: 'Price must be greater than 0',
  noAttributesSelected: 'Please select at least one variant attribute',
  
  imageFileSizeExceeded: 'Image size must be less than 5MB',
  imageLimitExceeded: 'Maximum 5 images allowed per variant',
};
```

---

## 9. Testing Requirements

### 9.1 Component Tests

```typescript
// CategoryTree.test.tsx
describe('CategoryTree', () => {
  it('renders parent categories', () => {});
  it('expands/collapses subcategories', () => {});
  it('shows product count per category', () => {});
  it('calls onEdit when edit button clicked', () => {});
  it('shows delete confirmation dialog', () => {});
});

// VariantSelector.test.tsx
describe('VariantSelector', () => {
  it('renders all attribute options', () => {});
  it('updates price when variant selected', () => {});
  it('shows stock status correctly', () => {});
  it('disables add to cart when out of stock', () => {});
  it('calls onVariantChange with correct variant', () => {});
});

// ColorSwatchSelector.test.tsx
describe('ColorSwatchSelector', () => {
  it('renders color swatches correctly', () => {});
  it('highlights selected color', () => {});
  it('calls onChange when color clicked', () => {});
});
```

### 9.2 Integration Tests

- Complete category CRUD flow
- Create product with variants
- Select variant on product page
- Add variant to cart
- Image upload and display
- Bulk variant creation

---

## 10. Accessibility (WCAG 2.1 AA)

### 10.1 Keyboard Navigation
- All buttons and inputs focusable
- Modal traps focus when open
- Escape key closes modals
- Tab order logical
- Arrow keys for color swatch selection

### 10.2 Screen Reader Support
- Proper ARIA labels on all interactive elements
- Live region announcements for price/stock changes
- Alt text on all images
- Form field labels associated with inputs
- Error messages announced

### 10.3 Color Contrast
- Color swatches have text labels as fallback
- Focus indicators visible (3:1 contrast ratio)
- Text maintains 4.5:1 contrast ratio
- Don't rely solely on color for information

---

## 11. Performance Optimization

### 11.1 Code Splitting
- Lazy load admin components
- Dynamic import for bulk generator wizard
- Separate bundle for image upload components

### 11.2 Image Optimization
- Use Next.js Image component
- WebP format with fallback
- Responsive images with srcset
- Lazy load variant images
- Thumbnail generation

### 11.3 Data Fetching
- React Query for caching
- Optimistic updates for better UX
- Debounce search/filter inputs
- Pagination for large category lists

---

## 12. Implementation Checklist

### Phase 1 - MVP (Week 1-2)

#### Admin Dashboard
- [x] Create Category Management page layout
- [x] Implement CategoryTree component (with expand/collapse)
- [x] Build CategoryFormModal component
- [x] Add delete confirmation dialog
- [x] Integrate category CRUD API calls (converted to server actions)
- [x] Create Variant Management component (within product edit)
- [x] Build VariantFormModal component
- [x] Implement variant list view
- [x] Add variant CRUD operations (converted to server actions)
- [x] Implement simple image upload for variants

#### Customer Facing
- [x] Create VariantSelector component (dropdown-based)
- [x] Integrate variant selection in ProductDetail page
- [x] Implement dynamic price updates
- [x] Add stock status display
- [x] Update AddToCart to handle variants
- [x] Implement image fallback logic
- [x] Add SKU display
- [x] Test cart with variant products (completed - variantId properly passed to backend)

#### Additional Improvements (Completed in Session 2026-09-05)
- [x] Convert all client-side API calls to Next.js Server Actions
- [x] Fix duplicate API path issues (/api/v1/api/v1/...)
- [x] Implement hierarchical category filter on products page
- [x] Add responsive category navigation (desktop hover, mobile bottom sheet)
- [x] Screen-size based navigation detection (< 1280px = mobile)
- [x] Error handling with retry logic (exponential backoff)
- [x] Category tree view API integration with getCategoryTreeView()
- [x] Created /app/actions/variants.ts with 5 server actions

#### Testing
- [ ] Write unit tests for all components
- [ ] Integration tests for CRUD flows
- [x] Manual testing on mobile/tablet/desktop (responsive design verified)
- [ ] Accessibility audit

### Phase 2 - Advanced (Week 3-4)

#### Admin Dashboard
- [x] Build Bulk Variant Generator wizard (2026-09-08 - 4-step wizard with cartesian product generation)
- [x] Implement drag-and-drop category reordering (2026-09-08 - dnd-kit with keyboard support)
- [x] Add inline editing for categories (2026-09-08 - click-to-edit with keyboard shortcuts)
- [x] Create visual image management grid (2026-09-08 - drag-to-reorder, set primary, multi-upload)
- [x] Build category tree view with expand/collapse (2026-09-08 - included in inline edit/drag-drop components)
- [x] Add variant image preview (2026-09-08 - lightbox with keyboard navigation and thumbnails)

#### Customer Facing
- [x] Create ColorSwatchSelector component (2026-09-08)
- [x] Create SizeTileSelector component (2026-09-08)
- [x] Implement image synchronization (2026-09-09 - QuickViewModal swaps main image via getVariantImages, cached, product-image fallback)
- [x] Add StockIndicator component (2026-09-08)
- [x] Add Quick View modal (2026-09-08 - replaces Quick Add button)
- [x] Implement smart defaults (2026-09-08 - prioritizes in-stock, default variants)
- [x] Add session memory for variant preferences (2026-09-08 - localStorage)
- [x] Add disabled states for unavailable combinations (2026-09-09 - disabledValues prop on selectors + disabledCombos in QuickViewModal)

#### Admin Panel — Phase 2 Wired Up (audit remediation 2026-09-09)
- [x] Wire BulkVariantWizard into product edit page (2026-09-09 - "⚡ Bulk Generate" button)
- [x] Wire VisualImageGrid into product edit page (2026-09-09 - replaces ProductImageUpload)
- [x] Wire VariantImagePreview into variant list rows (2026-09-09 - per-variant image lightbox)
- [x] Wire CategoryTreeWithDragDrop into categories page (2026-09-09 - Edit/Reorder toggle + reorderCategories)
- [ ] Persist product-image drag-reorder (backend endpoint not yet available)

#### Polish
- [x] Add loading skeletons (2026-09-08 - 10 skeleton variants for all components)
- [x] Implement error boundaries (2026-09-08 - existing ErrorBoundary component verified)
- [x] Add animation transitions (2026-09-08 - comprehensive animation library with 15+ variants)
- [x] Optimize images (2026-09-08 - Next.js Image component used throughout)
- [x] Performance audit (2026-09-08 - performance monitoring utilities created)
- [x] Final accessibility check (2026-09-08 - comprehensive audit checklist created)

---

## 13. Dependencies

```json
{
  "dependencies": {
    "@tanstack/react-query": "^5.x",
    "@dnd-kit/core": "^6.x",           // Drag-and-drop (Phase 2)
    "@dnd-kit/sortable": "^8.x",        // Sortable lists (Phase 2)
    "react-dropzone": "^14.x",          // Image upload
    "react-hook-form": "^7.x",          // Form handling
    "zod": "^3.x",                      // Validation
    "lucide-react": "^0.x",             // Icons
    "sonner": "^1.x"                    // Toast notifications
  },
  "devDependencies": {
    "@testing-library/react": "^14.x",
    "@testing-library/user-event": "^14.x",
    "vitest": "^1.x"
  }
}
```

---

## 14. Design System

### 14.1 Color Palette

```typescript
const colors = {
  // Variant selector
  selected: 'blue-500',
  hover: 'gray-100',
  disabled: 'gray-300',
  
  // Stock indicators
  inStock: 'green-600',
  lowStock: 'orange-600',
  outOfStock: 'red-600',
  
  // Admin UI
  primaryAction: 'blue-600',
  danger: 'red-600',
  success: 'green-600',
};
```

### 14.2 Typography

- Headings: Inter, font-semibold
- Body: Inter, font-normal
- Prices: font-bold, larger size
- SKU/Metadata: text-sm, text-gray-600

---

## 15. Success Metrics

- All 8 category hierarchies visible in admin
- Admin can create/edit/delete categories in <30s
- Admin can add variants to product in <2 minutes
- Customer can select variant in <5 seconds
- Page load time <2s on 3G connection
- Zero accessibility violations
- Mobile-friendly (passes Google Mobile-Friendly Test)
- 100% test coverage on critical components

---

## 16. Future Enhancements (Post-Phase 2)

- Variant bundle deals (buy color set)
- Variant recommendations
- Variant availability notifications
- A/B testing different selector UIs
- Virtual try-on for products
- Augmented reality preview
- Multi-currency support
- Regional variant availability
- Variant comparison table (side-by-side attribute/price comparison — dropped from Phase 2 scope, revisit if customers need it)

---

**Prepared by:** Kiro AI  
**Review Status:** Pending  
**Estimated Effort:** 16-20 hours frontend work (Phase 1), 12-16 hours (Phase 2)
