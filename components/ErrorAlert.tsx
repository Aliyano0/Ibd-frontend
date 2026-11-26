import { formatErrorResponse, parseValidationErrors, type ErrorResponse } from "@/lib/errors";

interface ErrorAlertProps {
  error: ErrorResponse;
  onDismiss?: () => void;
  className?: string;
}

/**
 * Reusable Error Alert Component
 * Displays error messages in a styled alert box
 */
export function ErrorAlert({ error, onDismiss, className = "" }: ErrorAlertProps) {
  const { message, details } = formatErrorResponse(error);
  const validationErrors = parseValidationErrors(details);
  const hasValidationErrors = Object.keys(validationErrors).length > 0;

  return (
    <div className={`bg-red-50 border border-red-200 rounded-xl p-4 ${className}`}>
      <div className="flex items-start gap-3">
        <svg
          className="w-5 h-5 text-red-500 shrink-0 mt-0.5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
          />
        </svg>
        <div className="flex-1">
          <p className="font-body font-bold text-sm text-red-700">Error</p>
          <p className="font-body text-sm text-red-600 mt-0.5">{message}</p>

          {hasValidationErrors && (
            <ul className="mt-2 space-y-1">
              {Object.entries(validationErrors).map(([field, msg]) => (
                <li key={field} className="font-body text-xs text-red-600">
                  • <span className="font-bold">{field}:</span> {msg}
                </li>
              ))}
            </ul>
          )}
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="text-red-400 hover:text-red-600 transition-colors p-1"
            aria-label="Dismiss error"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

interface SuccessAlertProps {
  message: string;
  onDismiss?: () => void;
  className?: string;
}

/**
 * Reusable Success Alert Component
 */
export function SuccessAlert({ message, onDismiss, className = "" }: SuccessAlertProps) {
  return (
    <div className={`bg-green-50 border border-green-200 rounded-xl p-4 ${className}`}>
      <div className="flex items-start gap-3">
        <svg
          className="w-5 h-5 text-green-500 shrink-0 mt-0.5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <div className="flex-1">
          <p className="font-body text-sm text-green-700">{message}</p>
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="text-green-400 hover:text-green-600 transition-colors p-1"
            aria-label="Dismiss success message"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

interface InlineErrorProps {
  message: string;
  className?: string;
}

/**
 * Inline Error Component for Form Fields
 */
export function InlineError({ message, className = "" }: InlineErrorProps) {
  return <p className={`font-body text-xs text-red-600 mt-1 ${className}`}>{message}</p>;
}
