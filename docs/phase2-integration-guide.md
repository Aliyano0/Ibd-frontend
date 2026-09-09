# Phase 2 Backend Integration Guide

**Date:** 2026-09-09  
**Status:** Ready for Integration  
**Server Actions:** Complete  
**Components:** Ready

---

## 1. Bulk Variant Wizard Integration

### Component Location
`components/admin/BulkVariantWizard.tsx`

### Server Action
`app/actions/variants.ts` → `bulkCreateVariants()`

### Integration Example

```typescript
// In your product edit page or variant management page
"use client";

import { useState } from "react";
import BulkVariantWizard from "@/components/admin/BulkVariantWizard";
import { bulkCreateVariants } from "@/app/actions/variants";
import { toast } from "sonner";

export default function VariantManagementPage({ productId }: { productId: string }) {
  const [wizardOpen, setWizardOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleGenerateVariants = async (variants: any[]) => {
    setLoading(true);
    
    try {
      // Transform wizard output to match API format
      const formattedVariants = variants.map(variant => ({
        name: variant.name,
        sku: variant.sku,
        price: variant.price,
        stockQuantity: variant.stockQuantity,
        attributes: variant.attributes, // Already in correct format
        isActive: true,
        isDefault: false,
      }));

      const response = await bulkCreateVariants(productId, formattedVariants);

      if (response.success) {
        toast.success(`Successfully created ${response.data?.count || variants.length} variants`);
        setWizardOpen(false);
        // Refresh variant list
        // refetchVariants();
      } else {
        toast.error(response.message || "Failed to create variants");
      }
    } catch (error: any) {
      toast.error(error.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button onClick={() => setWizardOpen(true)}>
        Open Bulk Variant Generator
      </button>

      <BulkVariantWizard
        isOpen={wizardOpen}
        onClose={() => setWizardOpen(false)}
        productId={productId}
        onGenerate={handleGenerateVariants}
      />
    </div>
  );
}
```

---

## 2. Category Tree with Inline Edit Integration

### Component Location
`components/admin/CategoryTreeWithInlineEdit.tsx`

### Server Actions
- `app/actions/categories.ts` → `getCategoryTreeView()`
- `app/actions/categories.ts` → `updateCategory()`
- `app/actions/categories.ts` → `deleteCategory()`

### Integration Example

```typescript
// app/admin/categories/page.tsx
"use client";

import { useState, useEffect } from "react";
import CategoryTreeWithInlineEdit from "@/components/admin/CategoryTreeWithInlineEdit";
import {
  getCategoryTreeView,
  updateCategory,
  deleteCategory,
} from "@/app/actions/categories";
import { toast } from "sonner";

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchCategories = async () => {
    setLoading(true);
    const response = await getCategoryTreeView();
    
    if (response.success && response.data) {
      setCategories(response.data.categories);
    } else {
      toast.error("Failed to load categories");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleUpdate = async (categoryId: string, newName: string) => {
    const response = await updateCategory(categoryId, { name: newName });
    
    if (response.success) {
      toast.success("Category updated");
      await fetchCategories(); // Refresh tree
    } else {
      toast.error(response.message || "Update failed");
      throw new Error(response.message); // Re-throw to keep edit mode open
    }
  };

  const handleDelete = async (categoryId: string) => {
    if (!confirm("Are you sure you want to delete this category?")) {
      return;
    }

    const response = await deleteCategory(categoryId);
    
    if (response.success) {
      toast.success("Category deleted");
      await fetchCategories();
    } else {
      toast.error(response.message || "Delete failed");
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Category Management</h1>
      
      <CategoryTreeWithInlineEdit
        categories={categories}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
        loading={loading}
      />
    </div>
  );
}
```

---

## 3. Category Tree with Drag-Drop Integration

### Component Location
`components/admin/CategoryTreeWithDragDrop.tsx`

### Server Actions
- `app/actions/categories.ts` → `getCategoryTreeView()`
- `app/actions/categories.ts` → `updateCategory()`
- `app/actions/categories.ts` → `reorderCategories()`
- `app/actions/categories.ts` → `deleteCategory()`

### Integration Example

```typescript
// app/admin/categories/page.tsx (with drag-drop)
"use client";

import { useState, useEffect } from "react";
import CategoryTreeWithDragDrop from "@/components/admin/CategoryTreeWithDragDrop";
import {
  getCategoryTreeView,
  updateCategory,
  deleteCategory,
  reorderCategories,
} from "@/app/actions/categories";
import { toast } from "sonner";

export default function CategoriesPageWithDragDrop() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchCategories = async () => {
    setLoading(true);
    const response = await getCategoryTreeView();
    
    if (response.success && response.data) {
      setCategories(response.data.categories);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleReorder = async (
    categoryId: string,
    newParentId: string | null,
    newOrder: number
  ) => {
    // For now, we'll update display order
    // A more complex implementation would handle parent changes
    const response = await reorderCategories([
      { id: categoryId, displayOrder: newOrder }
    ]);

    if (response.success) {
      toast.success("Category reordered");
      await fetchCategories();
    } else {
      toast.error(response.message || "Reorder failed");
    }
  };

  const handleUpdate = async (categoryId: string, newName: string) => {
    const response = await updateCategory(categoryId, { name: newName });
    
    if (response.success) {
      toast.success("Category updated");
      await fetchCategories();
    } else {
      throw new Error(response.message);
    }
  };

  const handleDelete = async (categoryId: string) => {
    if (!confirm("Delete this category?")) return;

    const response = await deleteCategory(categoryId);
    
    if (response.success) {
      toast.success("Category deleted");
      await fetchCategories();
    } else {
      toast.error(response.message || "Delete failed");
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Category Management</h1>
      
      <CategoryTreeWithDragDrop
        categories={categories}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
        onReorder={handleReorder}
        loading={loading}
      />
    </div>
  );
}
```

---

## 4. Visual Image Grid Integration

### Component Location
`components/admin/VisualImageGrid.tsx`

### Server Actions
Use existing `app/actions/variant-images.ts`:
- `uploadVariantImages()`
- `deleteVariantImage()`

### Integration Example

```typescript
"use client";

import { useState } from "react";
import VisualImageGrid from "@/components/admin/VisualImageGrid";
import { uploadVariantImages, deleteVariantImage } from "@/app/actions/variant-images";
import { toast } from "sonner";

export default function ProductImageManager({ productId }: { productId: string }) {
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (files: File[]) => {
    setUploading(true);
    
    try {
      const response = await uploadVariantImages(productId, files);
      
      if (response.success && response.data) {
        setImages([...images, ...response.data.images]);
        toast.success(`Uploaded ${files.length} image(s)`);
      } else {
        toast.error(response.message || "Upload failed");
      }
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (imageId: string) => {
    const response = await deleteVariantImage(imageId);
    
    if (response.success) {
      setImages(images.filter(img => img.id !== imageId));
      toast.success("Image deleted");
    } else {
      toast.error(response.message || "Delete failed");
    }
  };

  const handleSetPrimary = async (imageId: string) => {
    // Update the images array to mark this as primary
    setImages(images.map(img => ({
      ...img,
      isPrimary: img.id === imageId
    })));
    toast.success("Primary image updated");
  };

  return (
    <VisualImageGrid
      images={images}
      onImagesChange={setImages}
      onUpload={handleUpload}
      onDelete={handleDelete}
      onSetPrimary={handleSetPrimary}
      maxImages={10}
      uploadLabel="Upload Product Images"
      uploading={uploading}
    />
  );
}
```

---

## 5. Variant Image Preview Integration

### Component Location
`components/admin/VariantImagePreview.tsx`

### Usage
This is a read-only component that displays variant images. No server actions needed for interaction, just pass variant images from your data.

### Integration Example

```typescript
import VariantImagePreview from "@/components/admin/VariantImagePreview";

// In your variant list/table
<VariantImagePreview
  images={variant.images}
  variantName={variant.name}
  maxPreviewImages={3}
  onImageClick={(imageId) => console.log('Clicked:', imageId)}
/>
```

---

## 6. Quick View Modal Integration

### Component Location
`components/product/QuickViewModal.tsx`

### Server Action
Use existing `app/actions/variants.ts` → `getProductVariants()`

### Integration Example

```typescript
// The QuickViewModal already uses getProductVariants internally
// Just pass the product and control open/close state

import { useState } from "react";
import QuickViewModal from "@/components/product/QuickViewModal";
import type { Product } from "@/types/api";

export default function ProductCard({ product }: { product: Product }) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <button onClick={() => setModalOpen(true)}>
        Quick View
      </button>

      <QuickViewModal
        product={product}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
```

---

## Testing Checklist

### Before Testing
- [ ] Backend server running (`npm run dev` in ibd-backend)
- [ ] Environment variables configured (NEXT_PUBLIC_API_URL)
- [ ] User authenticated with admin role
- [ ] Database has test data

### Component Testing

#### Bulk Variant Wizard
- [ ] Open wizard from product edit page
- [ ] Select varying attributes (size, color)
- [ ] Add values for each attribute
- [ ] Set common values (price, stock)
- [ ] Generate variants
- [ ] Verify variants created in database
- [ ] Check duplicate SKU handling

#### Category Tree (Inline Edit)
- [ ] Load category tree
- [ ] Click category name to edit
- [ ] Save with Enter key
- [ ] Cancel with Escape key
- [ ] Delete category
- [ ] Verify tree refreshes

#### Category Tree (Drag-Drop)
- [ ] Drag category to new position
- [ ] Verify order persists
- [ ] Test keyboard navigation
- [ ] Inline edit still works

#### Visual Image Grid
- [ ] Upload single image
- [ ] Upload multiple images
- [ ] Drag to reorder
- [ ] Set primary image
- [ ] Delete image
- [ ] Test max image limit

#### Variant Image Preview
- [ ] Thumbnails display correctly
- [ ] Click opens lightbox
- [ ] Navigate with arrows
- [ ] Keyboard shortcuts work

#### Quick View Modal
- [ ] Opens from product card
- [ ] Loads variants correctly
- [ ] Color/size selectors work
- [ ] Stock indicator updates
- [ ] Add to cart functions

---

## Error Handling Patterns

### Standard Error Pattern

```typescript
const response = await serverAction(...);

if (response.success) {
  // Success handling
  toast.success(response.message || "Success");
  await refreshData();
} else {
  // Error handling
  toast.error(response.message || "Operation failed");
  console.error(response.error);
}
```

### With Loading States

```typescript
const [loading, setLoading] = useState(false);

const handleAction = async () => {
  setLoading(true);
  try {
    const response = await serverAction(...);
    if (!response.success) {
      throw new Error(response.message);
    }
    // Success handling
  } catch (error: any) {
    toast.error(error.message);
  } finally {
    setLoading(false);
  }
};
```

---

## Common Issues & Solutions

### Issue: Authentication errors
**Solution:** Ensure user is logged in and has admin role

### Issue: Network errors
**Solution:** Check NEXT_PUBLIC_API_URL is correct and backend is running

### Issue: Data not refreshing
**Solution:** Call refetch functions after mutations

### Issue: TypeScript errors
**Solution:** Import types from `@/types/api`

---

## Next Steps

1. Create admin pages that use these components
2. Test each integration with live backend
3. Add loading skeletons during data fetches
4. Implement optimistic updates where appropriate
5. Add error boundaries around components
6. Write integration tests
