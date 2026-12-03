/**
 * Frontend Error Handling Utilities
 * Maps backend error codes to user-friendly messages
 */

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

export interface ErrorResponse {
  success: false;
  message: string;
  error?: ApiError;
}

/**
 * Error code to user-friendly message mapping
 */
export const ERROR_MESSAGES: Record<string, string> = {
  // Authentication & Authorization
  INVALID_CREDENTIALS: "Invalid email or password. Please try again.",
  TOKEN_EXPIRED: "Your session has expired. Please log in again.",
  TOKEN_INVALID: "Invalid authentication token. Please log in again.",
  // Spec 050 §1: the backend ended this session (logout-all, password change,
  // reset, role change, deactivation). One clear message, then sign in again.
  TOKEN_REVOKED: "Your session has ended. Please sign in again to continue.",
  UNAUTHORIZED: "You need to be logged in to access this.",
  FORBIDDEN: "You do not have permission to perform this action.",
  EMAIL_NOT_VERIFIED: "Please verify your email address before continuing.",

  // Validation
  VALIDATION_ERROR: "Please check your input and try again.",
  INVALID_INPUT: "The information provided is invalid.",

  // Resources
  NOT_FOUND: "The requested item was not found.",
  ALREADY_EXISTS: "This item already exists.",
  DUPLICATE_ENTRY: "A record with this information already exists.",

  // Business Logic
  INSUFFICIENT_STOCK: "Not enough stock available for this item.",
  ORDER_NOT_FOUND: "Order not found.",
  // Spec 050 §3 / backend 053 §5: the same checkout attempt is still running.
  ORDER_IN_PROGRESS:
    "Your order is still being processed. Please wait a moment and try again — do not place it again.",
  IDEMPOTENCY_MISMATCH:
    "These order details changed since the first attempt. Please review your order and try again.",
  PRODUCT_UNAVAILABLE: "This product is currently unavailable.",
  CART_EMPTY: "Your cart is empty.",

  // System
  INTERNAL_ERROR: "Something went wrong. Please try again later.",
  DATABASE_ERROR: "A database error occurred. Please try again.",
  RATE_LIMIT_EXCEEDED: "Too many requests. Please wait a moment and try again.",
  SERVICE_UNAVAILABLE: "Service temporarily unavailable. Please try again later.",

  // Default
  UNKNOWN_ERROR: "An unexpected error occurred. Please try again.",
};

/**
 * Get user-friendly error message from error code
 */
export function getErrorMessage(code?: string): string {
  if (!code) return ERROR_MESSAGES.UNKNOWN_ERROR;
  return ERROR_MESSAGES[code] || ERROR_MESSAGES.UNKNOWN_ERROR;
}

/**
 * Parse a `Retry-After` header (delta-seconds or an HTTP-date) into seconds.
 * Returns undefined when the header is missing or unparseable.
 */
export function parseRetryAfterHeader(value?: string | null): number | undefined {
  if (!value) return undefined;

  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.ceil(seconds);

  const date = Date.parse(value);
  if (!Number.isNaN(date)) {
    const diff = Math.ceil((date - Date.now()) / 1000);
    return diff > 0 ? diff : 0;
  }

  return undefined;
}

/**
 * Human-readable retry window, e.g. "in 15 minutes", "in about an hour".
 */
export function formatRetryWindow(seconds?: number): string {
  if (seconds === undefined || !Number.isFinite(seconds)) return "in a few minutes";
  if (seconds <= 60) return "in a minute";

  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `in ${minutes} minutes`;

  const hours = Math.round(minutes / 60);
  if (hours <= 1) return "in about an hour";
  if (hours < 24) return `in about ${hours} hours`;

  return "tomorrow";
}

/**
 * Friendly 429 message using `error.details.retryAfter` when the backend provides
 * it (spec 039 — "rate limited (429 shows 'try again in X minutes')").
 */
export function getRateLimitMessage(details?: unknown): string {
  const retryAfter = (details as { retryAfter?: number } | undefined)?.retryAfter;
  return `Too many attempts — please try again ${formatRetryWindow(retryAfter)}.`;
}

/**
 * Format API error response for display
 */
export function formatErrorResponse(error: ErrorResponse): {
  title: string;
  message: string;
  details?: unknown;
} {
  const code = error.error?.code;
  const userMessage = code ? getErrorMessage(code) : error.message;

  return {
    title: "Error",
    message: userMessage,
    details: error.error?.details,
  };
}

/**
 * Check if error is authentication related
 */
export function isAuthError(code?: string): boolean {
  const authCodes = [
    "INVALID_CREDENTIALS",
    "TOKEN_EXPIRED",
    "TOKEN_INVALID",
    "TOKEN_REVOKED",
    "UNAUTHORIZED",
    "EMAIL_NOT_VERIFIED",
  ];
  return code ? authCodes.includes(code) : false;
}

/**
 * Spec 050 §1: the backend ended this session, so the storefront must sign the
 * person out cleanly instead of retrying. `TOKEN_REVOKED` comes from the API;
 * `SessionRevoked`/`RefreshAccessTokenError` come from the Auth.js session.
 */
export function isRevokedSession(code?: string): boolean {
  return (
    code === "TOKEN_REVOKED" || code === "SessionRevoked" || code === "RefreshAccessTokenError"
  );
}

/**
 * Check if error requires user action
 */
export function requiresUserAction(code?: string): boolean {
  const actionableCodes = ["EMAIL_NOT_VERIFIED", "VALIDATION_ERROR", "INSUFFICIENT_STOCK"];
  return code ? actionableCodes.includes(code) : false;
}

/**
 * Parse validation errors from API response
 */
export function parseValidationErrors(details?: unknown): Record<string, string> {
  if (!details || !Array.isArray(details)) return {};

  const errors: Record<string, string> = {};

  for (const error of details) {
    if (error.field && error.message) {
      errors[error.field] = error.message;
    }
  }

  return errors;
}

type ThrownFields = {
  message?: string;
  code?: string;
  statusCode?: number;
  details?: unknown;
};

/** The fields a caller reads off whatever was thrown, which need not be an `Error`. */
export function thrownFields(error: unknown): ThrownFields {
  return (error ?? {}) as ThrownFields;
}

/**
 * Handle common error scenarios and return appropriate response
 */
export function handleApiError(error: unknown): ErrorResponse {
  // If it's already an ErrorResponse
  if (
    typeof error === "object" &&
    error !== null &&
    "success" in error &&
    error.success === false
  ) {
    return error as ErrorResponse;
  }

  // If it's an ApiClientError (has statusCode, code, details)
  if (error instanceof Error && "statusCode" in error && "code" in error) {
    const apiError = error as Error & { code: string; details?: unknown };
    return {
      success: false,
      message: apiError.message || ERROR_MESSAGES.UNKNOWN_ERROR,
      error: {
        code: apiError.code,
        message: apiError.message,
        details: apiError.details,
      },
    };
  }

  // If it's a standard Error
  if (error instanceof Error) {
    return {
      success: false,
      message: error.message || ERROR_MESSAGES.UNKNOWN_ERROR,
    };
  }

  // Unknown error type
  return {
    success: false,
    message: ERROR_MESSAGES.UNKNOWN_ERROR,
  };
}
