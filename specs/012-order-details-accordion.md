# Feature Spec 012: Order Details Accordion with Tabbed Interface

## Overview
Enhanced order management interface for both customer and admin users featuring an inline accordion system with tabbed content for viewing detailed order information.

## Feature Summary
- **User Orders Page**: Tabbed accordion showing order details and tracking information
- **Admin Orders Page**: Enhanced management interface with search, inline accordion, and admin-specific actions
- **Unified Design**: Consistent accordion pattern across both user and admin interfaces

## User-Facing Features

### Customer Order Details (/user page)

#### Accordion Structure
- **Expandable/Collapsible**: Click "View Details" to expand, "Hide Details" to collapse
- **Tabbed Interface**:
  - "Order Details" tab: Complete order information
  - "Track Order" tab: Order tracking timeline

#### Order Details Tab Content
1. **Order ID Section**
   - Full order ID displayed prominently
   - Copy to clipboard button with visual feedback
   - Purpose: Easy reference for customer support inquiries

2. **Order Items Display**
   - Product images (48x48px thumbnails)
   - Product names (clickable links to product pages)
   - Quantity and unit price
   - Item subtotals

3. **Price Breakdown**
   - Subtotal calculation
   - Shipping fee (currently FREE)
   - Total amount

4. **Shipping Address**
   - Complete delivery address
   - Recipient name
   - Phone number
   - City, state, postal code, country

5. **Payment Method**
   - Cash on Delivery (COD) indicator
   - Payment collection notice

6. **Action Buttons**
   - **Cancel Order**: Available for PENDING and CONFIRMED orders only
   - **Download Invoice**: Generate and download order invoice
   - **Reorder**: Add all order items back to cart with one click

## Admin-Facing Features

### Admin Orders Page (/admin/orders)

#### Search Functionality
- **Search Input**: Real-time filtering by:
  - Order ID (full or partial match)
  - Customer name
  - Customer email
- **Clear Button**: Quick reset of search query
- **Result Count**: Shows "Showing X of Y orders"

#### Status Filters
- Filter buttons for all order statuses:
  - All, PENDING, CONFIRMED, PROCESSING, SHIPPED, DELIVERED, CANCELLED
- Display count badges for each status
- Active filter highlighted

#### Accordion Interface
Replaced modal popup with inline accordion for better workflow:
- **Order Header**: Shows Order ID, status badge, customer name, item count, date, and total
- **Toggle Button**: "View Details" / "Hide Details"
- **Tabbed Content**: Order Details and Track Order tabs

#### Admin Order Details Tab

1. **Order ID with Copy**
   - Full order ID
   - Copy button for quick reference

2. **Customer Contact Information** (Clickable)
   - Name: Plain text display
   - Email: `mailto:` link
   - Phone: `tel:` link
   - Purpose: One-click contact from order page

3. **Order Items**
   - Product images with Next.js Image optimization
   - Product names with links to product pages
   - Quantity and pricing details
   - Fallback placeholder for missing images

4. **Price Breakdown**
   - Itemized subtotal
   - Shipping fee
   - Total amount

5. **Shipping Address**
   - Complete formatted address
   - All address fields displayed

6. **Payment Method**
   - COD indicator with amber styling
   - Payment collection notice

7. **Admin Actions Section**

   a. **Update Order Status**
   - Visual status selector (6 statuses)
   - Active status highlighted with color coding:
     - DELIVERED: Green
     - CANCELLED: Red
     - SHIPPED: Blue
     - Others: Amber
   - "Update Status" button appears when status changes
   - Loading state during update

   b. **Add Note**
   - Toggle button to show/hide note input
   - Textarea for admin notes
   - Save/Cancel buttons
   - TODO: Backend integration for note persistence

   c. **Mark Payment Collected**
   - Button for COD payment tracking
   - Green styling for completed payment status
   - TODO: Backend integration for payment status

## Technical Implementation

### Files Modified

#### `/app/admin/orders/page.tsx`
- Complete refactor from table/modal to accordion system
- Added search state and filtering logic
- Removed `OrderViewModal` component
- Added `AdminOrderDetailsTab` component

#### `/app/user/ProfileClient.tsx`
- Enhanced `OrdersTab` component with accordion
- Added `OrderDetailsTab` component
- Integrated cart store for reorder functionality

### Key Components

#### Search and Filter
```typescript
const [searchQuery, setSearchQuery] = useState("");
const filteredOrders = useMemo(() => {
  if (!searchQuery.trim()) return orders;
  const query = searchQuery.toLowerCase();
  return orders.filter((order) => {
    const matchesId = order.id.toLowerCase().includes(query);
    const matchesName = order.user?.fullName?.toLowerCase().includes(query);
    const matchesEmail = order.user?.email?.toLowerCase().includes(query);
    return matchesId || matchesName || matchesEmail;
  });
}, [orders, searchQuery]);
```

#### Accordion State Management
```typescript
const [expandedId, setExpandedId] = useState<string | null>(null);
const [activeTab, setActiveTab] = useState<"details" | "tracking">("details");
```

#### Animation
- Framer Motion for smooth accordion transitions
- Tab switching animations with `AnimatePresence`
- Motion layout ID for active tab indicator

### Responsive Design
- Mobile-optimized layouts
- Flexible grid for order headers
- Stack layouts on small screens
- Touch-friendly button sizes

## User Experience Improvements

### Customer Benefits
1. **Better Context**: See full order details without leaving the orders page
2. **Quick Actions**: Cancel, download invoice, or reorder with one click
3. **Support Ready**: Easy-to-copy Order ID for customer service
4. **Visual Clarity**: Product images help identify items quickly

### Admin Benefits
1. **Faster Search**: Find orders by ID, name, or email instantly
2. **Inline Workflow**: No modal popups disrupting the view
3. **Quick Contact**: Clickable email and phone links
4. **Status Management**: Visual status selector with one-click updates
5. **Notes System**: Add internal notes for order tracking
6. **Payment Tracking**: Mark COD payments as collected

## Design Patterns

### Accordion Pattern
- Consistent "View Details" / "Hide Details" toggle
- Smooth height animations
- Only one accordion open at a time (optional behavior)

### Tab Pattern
- Active tab indicator with motion layout
- Swipe-like transitions between tabs
- Preserved tab state while accordion is open

### Status Color Coding
- DELIVERED: Green (success)
- CANCELLED: Red (error)
- SHIPPED: Blue (info)
- PENDING/CONFIRMED/PROCESSING: Amber (warning)

## Future Enhancements

### Planned Features
1. **Backend Integration**
   - Save admin notes to database
   - Track payment collection status
   - Add order edit functionality

2. **Order Tracking**
   - Implement tracking tab content
   - Show delivery timeline
   - Add carrier tracking integration

3. **Invoice Generation**
   - Implement PDF invoice download
   - Include order details, company info, tax calculations

4. **Advanced Search**
   - Date range filtering
   - Status combinations
   - Amount range filtering

5. **Bulk Actions**
   - Select multiple orders
   - Bulk status updates
   - Export selected orders

## Testing Checklist

### User Orders Page
- [ ] Accordion expands/collapses smoothly
- [ ] Order ID copy functionality works
- [ ] Product images load correctly
- [ ] Reorder adds items to cart
- [ ] Cancel button only shows for PENDING/CONFIRMED orders
- [ ] Mobile responsive layout works

### Admin Orders Page
- [ ] Search filters orders by ID, name, and email
- [ ] Status filters work correctly
- [ ] Accordion system functions properly
- [ ] Email and phone links are clickable
- [ ] Status update functionality works
- [ ] Note input shows/hides correctly
- [ ] Mobile responsive layout works

## Dependencies
- Framer Motion: For animations
- Next.js Image: For optimized product images
- React hooks: useState, useMemo for state management

## Performance Considerations
- Memoized search filtering to prevent unnecessary re-renders
- Lazy loading of accordion content
- Optimized image loading with Next.js Image
- Request cancellation in product filters hook

## Related Features
- Product Filters (Spec 011 equivalent)
- NextAuth Integration (Spec 001)
- Cart Management (existing feature)
- Order Status Management (admin backend)

## Notes
- COD is currently the only payment method
- Order notes are client-side only (backend integration pending)
- Payment collected tracking is UI-only (backend integration pending)
- Tracking tab content is placeholder (implementation pending)
