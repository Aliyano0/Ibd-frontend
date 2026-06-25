# Error Handling System

**Version:** 1.0.0
**Last Updated:** 2024-06-25

## Overview

This document describes the comprehensive error handling system implemented across both the frontend and backend of the IBD (Iqbal Book Depot) application.

## Backend Error Handling

### Error Classes

The backend uses a hierarchy of custom error classes located in `src/utils/errors.ts`:

- **ApiError** - Base error class for all API errors
- **BadRequestError** (400) - Invalid request data
- **UnauthorizedError** (401) - Authentication required
- **ForbiddenError** (403) - Insufficient permissions
- **NotFoundError** (404) - Resource not found
- **ConflictError** (409) - Resource conflict (e.g., duplicate entry)
- **ValidationError** (422) - Data validation failed
- **RateLimitError** (429) - Too many requests
- **InternalServerError** (500) - Server errors

### Error Codes

Standardized error codes are defined in `src/utils/constants.ts`:

```typescript
ERROR_CODES = {
  // Authentication & Authorization
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  TOKEN_INVALID: 'TOKEN_INVALID',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',

  // Validation
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',

  // Resources
  NOT_FOUND: 'NOT_FOUND',
  ALREADY_EXISTS: 'ALREADY_EXISTS',
  DUPLICATE_ENTRY: 'DUPLICATE_ENTRY',

  // Business Logic
  INSUFFICIENT_STOCK: 'INSUFFICIENT_STOCK',
  ORDER_NOT_FOUND: 'ORDER_NOT_FOUND',
  PRODUCT_UNAVAILABLE: 'PRODUCT_UNAVAILABLE',
  CART_EMPTY: 'CART_EMPTY',

  // System
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  DATABASE_ERROR: 'DATABASE_ERROR',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
}
```

### Error Middleware

The global error handler (`src/middleware/error.middleware.ts`) catches and processes all errors:

#### Prisma Error Handling

- **P2002** - Unique constraint violation → 409 Conflict
- **P2025** - Record not found → 404 Not Found
- **P2003** - Foreign key constraint failed → 400 Bad Request
- **P2014** - Invalid relation → 400 Bad Request
- **PrismaClientValidationError** - Invalid data → 400 Bad Request

#### Zod Validation Errors

Validation errors are formatted to show field-level errors:

```json
{
  "success": false,
  "message": "Validation failed",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [
      { "field": "email", "message": "Invalid email format" },
      { "field": "password", "message": "Password must be at least 8 characters" }
    ]
  }
}
```

#### JWT Errors

- **JsonWebTokenError** → 401 Unauthorized (Invalid token)
- **TokenExpiredError** → 401 Unauthorized (Token expired)

### Async Handler Utility

The `asyncHandler` utility (`src/utils/asyncHandler.ts`) eliminates try-catch boilerplate in controllers:

```typescript
import { asyncHandler } from '@utils/asyncHandler.js';

export const myController = asyncHandler(async (req, res) => {
  // No try-catch needed - errors automatically caught and passed to error middleware
  const data = await myService.getData();
  sendSuccess(res, data);
});
```

### Usage in Controllers

```typescript
import { BadRequestError, NotFoundError } from '@utils/errors.js';
import { sendSuccess } from '@utils/response.js';

export const getProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id) {
      throw new BadRequestError('Product ID is required');
    }

    const product = await productService.getById(id);

    if (!product) {
      throw new NotFoundError('Product not found');
    }

    sendSuccess(res, product);
  } catch (error) {
    next(error);
  }
};
```

## Frontend Error Handling

### Error Utilities

Located in `lib/errors.ts`, provides:

- **ERROR_MESSAGES** - User-friendly error messages mapped to error codes
- **getErrorMessage()** - Get user-friendly message from error code
- **formatErrorResponse()** - Format API error for display
- **handleApiError()** - Process caught errors into ErrorResponse format
- **parseValidationErrors()** - Extract field-level validation errors
- **isAuthError()** - Check if error is authentication-related
- **requiresUserAction()** - Check if error requires user action

### Error Boundary Component

React Error Boundary (`components/ErrorBoundary.tsx`) catches runtime errors in component tree:

```tsx
import { ErrorBoundary } from '@/components/ErrorBoundary';

export default function RootLayout({ children }) {
  return (
    <ErrorBoundary>
      {children}
    </ErrorBoundary>
  );
}
```

### Error Display Components

#### ErrorAlert

Display error messages in a styled alert box:

```tsx
import { ErrorAlert } from '@/components/ErrorAlert';

function MyComponent() {
  const [error, setError] = useState<ErrorResponse | null>(null);

  return (
    <>
      {error && (
        <ErrorAlert
          error={error}
          onDismiss={() => setError(null)}
        />
      )}
    </>
  );
}
```

#### SuccessAlert

Display success messages:

```tsx
import { SuccessAlert } from '@/components/ErrorAlert';

<SuccessAlert
  message="Product created successfully!"
  onDismiss={() => setSuccess(null)}
/>
```

#### InlineError

Display field-level validation errors in forms:

```tsx
import { InlineError } from '@/components/ErrorAlert';

<input type="email" />
{validationErrors.email && (
  <InlineError message={validationErrors.email} />
)}
```

### Usage in Server Actions

```typescript
import { handleApiError } from '@/lib/errors';

export async function createProduct(data: ProductData): Promise<ApiResponse<Product>> {
  try {
    const response = await apiClient<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    return response;
  } catch (error) {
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

### Usage in Client Components

```tsx
'use client';

import { useState } from 'react';
import { ErrorAlert } from '@/components/ErrorAlert';
import { parseValidationErrors, type ErrorResponse } from '@/lib/errors';
import { createProduct } from '@/app/actions/products';

export function ProductForm() {
  const [error, setError] = useState<ErrorResponse | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (formData: FormData) => {
    setError(null);
    setValidationErrors({});

    const response = await createProduct(formData);

    if (!response.success) {
      const errorResponse = response as ErrorResponse;
      setError(errorResponse);

      // Extract field-level validation errors
      if (errorResponse.error?.code === 'VALIDATION_ERROR') {
        const fieldErrors = parseValidationErrors(errorResponse.error.details);
        setValidationErrors(fieldErrors);
      }
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {error && <ErrorAlert error={error} />}

      <input name="name" />
      {validationErrors.name && <InlineError message={validationErrors.name} />}

      <button type="submit">Create Product</button>
    </form>
  );
}
```

## API Response Format

### Success Response

```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... }
}
```

### Error Response

```json
{
  "success": false,
  "message": "User-friendly error message",
  "error": {
    "code": "ERROR_CODE",
    "details": { ... }
  }
}
```

## Best Practices

### Backend

1. **Use custom error classes** instead of throwing generic errors
2. **Use asyncHandler** to eliminate try-catch boilerplate
3. **Always provide error codes** for frontend error handling
4. **Include helpful details** in development mode only
5. **Log errors** with sufficient context for debugging

### Frontend

1. **Always handle errors** in server actions
2. **Use ErrorAlert** for user-facing error messages
3. **Parse validation errors** for field-level feedback
4. **Wrap critical UI sections** in ErrorBoundary
5. **Show user-friendly messages** using error code mapping
6. **Clear errors** after successful operations

## Error Flow Diagram

```
Backend Error Flow:
Error Thrown → Error Middleware → Format Response → Client

Frontend Error Flow:
API Call → Error Response → handleApiError() → Display Component
```

## Security Considerations

1. **Never expose sensitive data** in error messages
2. **Use generic messages** in production for internal errors
3. **Log detailed errors** server-side only
4. **Sanitize error details** before sending to client
5. **Rate limit** authentication errors to prevent brute force

## Testing Error Handling

### Backend Tests

```typescript
describe('Error Handling', () => {
  it('should return 404 for non-existent product', async () => {
    const response = await request(app)
      .get('/api/v1/products/invalid-id')
      .expect(404);

    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});
```

### Frontend Tests

```typescript
describe('ErrorAlert', () => {
  it('should display formatted error message', () => {
    const error: ErrorResponse = {
      success: false,
      message: 'Error occurred',
      error: { code: 'VALIDATION_ERROR' }
    };

    render(<ErrorAlert error={error} />);
    expect(screen.getByText(/check your input/i)).toBeInTheDocument();
  });
});
```

## Future Improvements

- [ ] Add error tracking service integration (e.g., Sentry)
- [ ] Implement error retry logic for transient failures
- [ ] Add error analytics and monitoring
- [ ] Create error report generation for admins
- [ ] Add localization support for error messages
