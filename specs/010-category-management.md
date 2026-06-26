# Feature Specification: Category Management System

**Feature ID:** 010
**Feature Name:** Product Category Management (CRUD)
**Date Created:** 2026-06-25
**Status:** Existing Feature (Documented)

## Overview

The IBD application includes a complete category management system accessible at `/admin/categories`. This allows administrators to create, read, update, and delete product categories such as "Books" and "Stationery".

## Current Implementation

### Access Point

**URL:** `/admin/categories`
**File:** `/mnt/c/Study/ibd-frontend/app/admin/categories/page.tsx`
**Authentication:** Admin only

### Features

#### 1. View Categories

- Display all categories in a table (desktop) or card view (mobile)
- Show category details:
  - Name
  - Slug (URL-friendly identifier)
  - Status (Active/Inactive)
  - Product count
  - Description

#### 2. Create Category

**Modal Form Fields:**
- **Name** (required) - e.g., "Books", "Stationery"
- **Slug** (optional) - Auto-generated from name if not provided
- **Description** (optional) - Category description
- **Active Status** (checkbox) - Whether category is visible to customers

**Validation:**
- Name must be at least 2 characters
- Slug must be lowercase with hyphens only (regex: `^[a-z0-9]+(?:-[a-z0-9]+)*$`)
- Duplicate names/slugs are prevented by database constraints

**Example:**
```typescript
const categoryData = {
  name: "Books",
  slug: "books",  // Auto-generated if empty
  description: "Educational and reference books",
  isActive: true,
  displayOrder: 0,
};
```

#### 3. Update Category

- Click "Edit" button on any category
- Same modal form pre-filled with existing data
- All fields are updatable
- Slug can be changed (with caution - affects URLs)

#### 4. Delete Category

- Click "Delete" button
- Confirmation dialog: "Are you sure you want to delete [Category Name]?"
- Permanently removes category
- **Note:** Should only delete categories with no associated products (enforced by backend foreign key constraints)

### Backend API Endpoints

**Base Path:** `/admin/categories`

```
GET    /categories           - List all categories (public)
GET    /categories/:id       - Get category by ID
GET    /categories/slug/:slug - Get category by slug
POST   /admin/categories     - Create new category (admin)
PUT    /admin/categories/:id - Update category (admin)
DELETE /admin/categories/:id - Delete category (admin)
```

### Database Schema

```prisma
model Category {
  id           String     @id @default(cuid())
  name         String     @unique
  slug         String     @unique
  description  String?
  parentId     String?
  displayOrder Int        @default(0)
  isActive     Boolean    @default(true)
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt

  // Relations
  parent   Category?  @relation("CategoryHierarchy", fields: [parentId], references: [id])
  children Category[] @relation("CategoryHierarchy")
  products Product[]
}
```

### UI Components

#### Desktop View (Table)
- Responsive table with columns: Name, Slug, Status, Products, Actions
- Edit and Delete buttons for each row
- Hover effects for better UX

#### Mobile View (Cards)
- Stacked card layout
- Each card shows category info
- Action buttons at bottom of each card

#### Modal Dialog
- Overlay backdrop
- Form with validation
- Cancel and Submit buttons
- Full-screen on mobile, centered on desktop

### Server Actions

**File:** `/mnt/c/Study/ibd-frontend/app/actions/admin.ts`

```typescript
// Create category
export async function createCategory(data: any): Promise<ApiResponse<any>>

// Update category
export async function updateCategory(categoryId: string, data: any): Promise<ApiResponse<any>>

// Delete category
export async function deleteCategory(categoryId: string): Promise<ApiResponse<any>>
```

**File:** `/mnt/c/Study/ibd-frontend/app/actions/products.ts`

```typescript
// Get all categories (public endpoint)
export async function getCategories(page = 1, limit = 50): Promise<ApiResponse<{
  categories: Category[];
  pagination: PaginationMeta;
}>>

// Get category by ID
export async function getCategoryById(id: string): Promise<ApiResponse<Category>>

// Get category by slug
export async function getCategoryBySlug(slug: string): Promise<ApiResponse<Category>>
```

## Usage Instructions

### Adding a New Category

1. Navigate to `/admin/categories`
2. Click "+ Add Category" button
3. Fill in the form:
   - Enter category name (e.g., "Books")
   - Slug will auto-generate (or customize it)
   - Add optional description
   - Ensure "Active" is checked
4. Click "Create Category"
5. Category appears in the list immediately

### Editing a Category

1. Find the category in the list
2. Click "Edit" button
3. Modify fields as needed
4. Click "Update Category"
5. Changes are saved immediately

### Deleting a Category

1. Find the category to delete
2. Click "Delete" button
3. Confirm deletion in the dialog
4. Category is removed

**Warning:** Cannot delete categories that have products assigned to them (database constraint)

## Current Categories

The system currently has two main categories configured:
- **Books** - For educational materials, textbooks, etc.
- **Stationery** - For pens, notebooks, office supplies, etc.

Both should be set to `isActive: true` for customer visibility.

## Validation Rules

### Backend Validation

**File:** `/mnt/c/Study/ibd-backend/src/validators/product.validator.ts`

```typescript
export const createCategorySchema = z.object({
  name: z.string().min(2, 'Category name must be at least 2 characters'),
  slug: z.string().min(2).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().optional(),
  parentId: z.string().optional(),
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});
```

### Database Constraints

- `name` must be unique
- `slug` must be unique
- `parentId` foreign key must reference valid category (for hierarchical categories)

## Error Handling

### Duplicate Category Name
```json
{
  "success": false,
  "message": "A record with this name already exists",
  "error": {
    "code": "DUPLICATE_ENTRY",
    "details": { "field": "name" }
  }
}
```

### Category with Products
```json
{
  "success": false,
  "message": "Cannot delete category with associated products",
  "error": {
    "code": "FOREIGN_KEY_CONSTRAINT",
    "details": { "relation": "products" }
  }
}
```

## Testing Checklist

- [x] Can view all categories
- [x] Can create new category
- [x] Can update existing category
- [x] Can delete category (without products)
- [x] Cannot create duplicate category names
- [x] Cannot create duplicate slugs
- [x] Cannot delete category with products
- [x] Slug auto-generation works
- [x] Active/Inactive toggle works
- [x] Mobile responsive layout works
- [x] Modal opens and closes properly

## Responsive Design

- **Mobile (< 768px):** Card-based layout
- **Desktop (≥ 768px):** Table layout
- Modal is full-screen on mobile, centered on desktop
- All buttons are touch-friendly on mobile

## Future Enhancements

1. **Hierarchical Categories:** Support for parent/child category relationships (schema already supports via `parentId`)
2. **Category Images:** Add image/icon to each category
3. **Category Ordering:** Drag-and-drop reordering (uses `displayOrder` field)
4. **Bulk Operations:** Select multiple categories for bulk activation/deactivation
5. **Category Analytics:** Show sales data per category
6. **SEO Metadata:** Add meta title/description fields for category pages

## Related Features

- **Product Management:** Products must be assigned to a category
- **Product Filters:** Customers can filter products by category
- **Navigation Menu:** Active categories appear in site navigation

## Notes

- The category management system is fully functional and accessible to admin users
- Categories are required when creating products (foreign key constraint)
- The system supports hierarchical categories via `parentId` but this feature is not actively used yet
- Category slugs are used for SEO-friendly URLs (e.g., `/products/books`)
