/**
 * Retry utility with exponential backoff
 *
 * Retries failed async operations with configurable retry count and backoff delay.
 * Useful for handling transient network errors and temporary backend issues.
 */

/**
 * Error structure with code and message
 */
interface ErrorWithCode {
  code?: string;
  message?: string;
}

export interface RetryOptions {
  /**
   * Number of retry attempts (default: 3)
   */
  retries?: number;

  /**
   * Initial backoff delay in milliseconds (default: 1000)
   * Each retry doubles this delay (1s, 2s, 4s)
   */
  backoff?: number;

  /**
   * Function to determine if error should be retried
   * Return false for errors that shouldn't be retried (validation, stock errors)
   */
  shouldRetry?: (error: ErrorWithCode) => boolean;
}

/**
 * Default shouldRetry function
 * Retries network errors but not validation or business logic errors
 */
function defaultShouldRetry(error: ErrorWithCode): boolean {
  // Don't retry validation errors
  if (error?.code === 'VALIDATION_ERROR') return false;
  if (error?.code === 'INVALID_INPUT') return false;

  // Don't retry stock errors (user needs to fix cart)
  if (error?.code === 'INSUFFICIENT_STOCK') return false;
  if (error?.code === 'PRODUCT_UNAVAILABLE') return false;
  if (error?.code === 'VARIANT_UNAVAILABLE') return false;

  // Don't retry auth errors (user needs to login)
  if (error?.code === 'UNAUTHORIZED') return false;
  if (error?.code === 'FORBIDDEN') return false;
  if (error?.code === 'EMAIL_ALREADY_EXISTS') return false;

  // Don't retry promo code errors (user needs to fix)
  if (error?.code === 'PROMO_CODE_EXPIRED') return false;
  if (error?.code === 'PROMO_CODE_USAGE_LIMIT') return false;
  if (error?.code === 'PROMO_CODE_MIN_ORDER') return false;

  // Retry everything else (network errors, 5xx errors, timeouts)
  return true;
}

/**
 * Retry an async operation with exponential backoff
 *
 * @param fn - Async function to retry
 * @param options - Retry configuration
 * @returns Promise that resolves with the function result
 * @throws Last error if all retries fail
 *
 * @example
 * ```typescript
 * const data = await withRetry(
 *   () => apiClient.post('/cart/items', { productId, quantity }),
 *   { retries: 3, backoff: 1000 }
 * );
 * ```
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    retries = 3,
    backoff = 1000,
    shouldRetry = defaultShouldRetry
  } = options;

  let lastError: ErrorWithCode | Error = new Error('Retry failed');

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      // Try the operation
      return await fn();
    } catch (error) {
      lastError = error as ErrorWithCode;
      const isLastAttempt = attempt === retries - 1;
      const shouldRetryError = shouldRetry(lastError);

      // Log retry attempt
      console.log('[Retry]', {
        attempt: attempt + 1,
        maxRetries: retries,
        shouldRetry: shouldRetryError,
        errorCode: lastError.code,
        errorMessage: lastError.message,
      });

      // Don't retry if it's the last attempt or error shouldn't be retried
      if (isLastAttempt || !shouldRetryError) {
        throw error;
      }

      // Calculate exponential backoff: 1s, 2s, 4s, 8s...
      const delayMs = backoff * Math.pow(2, attempt);

      console.log(`[Retry] Waiting ${delayMs}ms before retry ${attempt + 2}/${retries}`);

      // Wait before next retry
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }

  // This should never be reached, but TypeScript needs it
  throw lastError;
}

/**
 * Retry utility for cart operations specifically
 * Uses shorter backoff and fewer retries for better UX
 */
export async function withCartRetry<T>(
  fn: () => Promise<T>
): Promise<T> {
  return withRetry(fn, {
    retries: 2, // Only 2 retries for cart (faster feedback)
    backoff: 500, // Shorter backoff: 500ms, 1s
  });
}
