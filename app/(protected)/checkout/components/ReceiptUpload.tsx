"use client";

/**
 * Receipt Upload Component (Spec 039 — Feature 2)
 *
 * Two-phase receipt upload, phase 1: validates the file client-side (type +
 * size) for instant feedback, uploads it via the payment server action
 * (POST /api/payment/receipts → opaque receiptToken), and shows a preview.
 * Client-side validation is convenience only — the backend remains
 * authoritative (MIME + magic bytes + 5MB cap).
 *
 * Reusable: checkout payment step + re-upload modals (profile, track-order).
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { uploadPaymentReceipt } from "@/app/actions/payment";
import { getCSRFTokenPair } from "@/app/actions/csrf";
import { getRateLimitMessage, thrownFields } from "@/lib/errors";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export interface ReceiptUploadProps {
  /** Opaque receiptToken from the backend after successful upload */
  receiptToken: string | null;
  onUploadSuccess: (token: string, meta: { fileType: string }) => void;
  onRemove: () => void;
  /** External uploading flag (parent-driven); merged with internal state */
  uploading: boolean;
  /** External error message; shown in addition to internal errors */
  error?: string | null;
  /** Optional heading override for the external error (e.g. a rate-limit error) */
  errorTitle?: string | null;
}

interface FileMeta {
  name: string;
  size: number;
  mimeType: string;
  previewUrl: string | null;
}

/** Error shown under the dropzone — heading + friendly body text */
interface UploadError {
  title: string;
  message: string;
}

const UPLOAD_FAILED_TITLE = "Upload failed";
const RATE_LIMITED_TITLE = "Too many upload attempts";

const formatFileSize = (bytes: number): string => {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

export function ReceiptUpload({
  receiptToken,
  onUploadSuccess,
  onRemove,
  uploading: externalUploading,
  error: externalError,
  errorTitle: externalErrorTitle,
}: ReceiptUploadProps) {
  const [internalUploading, setInternalUploading] = useState(false);
  // Title + message travel together so the heading can never drift from the body
  // (a rate-limited upload reads "Too many upload attempts", not "Upload failed").
  const [internalError, setInternalError] = useState<UploadError | null>(null);
  const [fileMeta, setFileMeta] = useState<FileMeta | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const isUploading = externalUploading || internalUploading;
  const displayError: UploadError | null = externalError
    ? { title: externalErrorTitle ?? UPLOAD_FAILED_TITLE, message: externalError }
    : internalError;
  const isImage = fileMeta?.mimeType.startsWith("image/") ?? false;

  // Clear local preview when the parent clears the token (re-upload/reset)
  useEffect(() => {
    if (receiptToken === null) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the parent cleared the token; the preview URL is released at the same time
      setFileMeta((prev) => {
        if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
        return null;
      });
      setInternalError(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }, [receiptToken]);

  const validateFile = useCallback((file: File): string | null => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return "Invalid file type. Only JPEG, PNG, WebP, or PDF files are allowed.";
    }
    if (file.size > MAX_SIZE_BYTES) {
      return "File is too large. Maximum size is 5MB.";
    }
    return null;
  }, []);

  const handleFile = useCallback(
    async (file: File) => {
      setInternalError(null);

      const validationError = validateFile(file);
      if (validationError) {
        setInternalError({ title: "File not accepted", message: validationError });
        return;
      }

      // Local preview
      const previewUrl = file.type.startsWith("image/") ? URL.createObjectURL(file) : null;
      setFileMeta({ name: file.name, size: file.size, mimeType: file.type, previewUrl });

      setInternalUploading(true);
      try {
        // Guest uploads go through the backend's optionalCsrfProtection — the
        // CSRF pair must be attached as headers by the server action. The pair
        // is fetched SERVER-side (browser→backend calls don't pass headers on
        // the deployment target); for authenticated users it is simply ignored.
        const csrf = await getCSRFTokenPair();
        if (!csrf) {
          setFileMeta((prev) => {
            if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
            return null;
          });
          setInternalError({
            title: UPLOAD_FAILED_TITLE,
            message: "Could not prepare the secure upload. Please refresh the page and try again.",
          });
          setInternalUploading(false);
          return;
        }

        const response = await uploadPaymentReceipt(file, honeypot, csrf.token, csrf.signature);

        if (response.success && response.data) {
          onUploadSuccess(response.data.receiptToken, { fileType: response.data.fileType });
        } else {
          // Clear preview — nothing was uploaded
          setFileMeta((prev) => {
            if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
            return null;
          });

          const rateLimited = response.error?.code === "RATE_LIMIT_EXCEEDED";
          setInternalError({
            title: rateLimited ? RATE_LIMITED_TITLE : UPLOAD_FAILED_TITLE,
            message: rateLimited
              ? getRateLimitMessage(response.error?.details)
              : response.message || "Upload failed. Please try again.",
          });
        }
      } catch (err) {
        setFileMeta((prev) => {
          if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
          return null;
        });
        const rateLimited = thrownFields(err).statusCode === 429;
        setInternalError({
          title: rateLimited ? RATE_LIMITED_TITLE : UPLOAD_FAILED_TITLE,
          message: rateLimited
            ? getRateLimitMessage(thrownFields(err).details)
            : "Network error during upload. Please check your connection and try again.",
        });
      } finally {
        setInternalUploading(false);
      }
    },
    [honeypot, onUploadSuccess, validateFile],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragActive(false);
      if (isUploading) return;
      const file = e.dataTransfer.files?.[0];
      if (file) void handleFile(file);
    },
    [handleFile, isUploading],
  );

  const handleRemove = useCallback(() => {
    setFileMeta((prev) => {
      if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
    setInternalError(null);
    if (inputRef.current) inputRef.current.value = "";
    onRemove();
  }, [onRemove]);

  const hasToken = !!receiptToken;

  return (
    <div>
      {/* Honeypot — hidden from real users, silently rejected by the backend */}
      <input
        type="text"
        name="_honeypot"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="sr-only"
        onChange={(e) => setHoneypot(e.target.value)}
      />

      <h3 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark mb-3">
        Payment Receipt
      </h3>

      {!fileMeta && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!isUploading) setIsDragActive(true);
          }}
          onDragLeave={() => setIsDragActive(false)}
          onDrop={handleDrop}
          onClick={() => !isUploading && inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !isUploading) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          aria-disabled={isUploading}
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
            isDragActive
              ? "border-ibd-navy bg-ibd-navy/5"
              : "border-gray-200 hover:border-ibd-navy/40 hover:bg-gray-50"
          } ${isUploading ? "opacity-60 cursor-wait" : ""}`}
        >
          <svg
            className="w-8 h-8 mx-auto text-gray-400 mb-2"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
            />
          </svg>
          {isUploading ? (
            <p className="font-body text-sm font-bold text-ibd-navy">Uploading receipt…</p>
          ) : (
            <>
              <p className="font-body text-sm font-bold text-ibd-dark">
                Drop your receipt here, or <span className="text-ibd-navy underline">browse</span>
              </p>
              <p className="font-body text-xs text-gray-400 mt-1">
                JPEG, PNG, WebP, or PDF · max 5MB
              </p>
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
        </div>
      )}

      {/* Upload progress */}
      {isUploading && fileMeta && (
        <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-100 rounded-xl mb-2">
          <div className="w-4 h-4 border-2 border-ibd-navy border-t-transparent rounded-full animate-spin shrink-0" />
          <p className="font-body text-xs text-blue-800">Uploading {fileMeta.name}…</p>
        </div>
      )}

      {/* Error states: wrong type / too large / network failure / rate limited */}
      {displayError && (
        <div className="p-3 bg-red-50 border border-red-100 rounded-xl mt-2" role="alert">
          <p className="font-body text-xs font-bold text-red-700 mb-0.5">{displayError.title}</p>
          <p className="font-body text-xs text-red-600">{displayError.message}</p>
        </div>
      )}

      {/* Preview: image thumbnail / PDF icon + name + size, remove & re-choose */}
      {fileMeta && (
        <div
          className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
            hasToken ? "bg-green-50 border-green-100" : "bg-gray-50 border-gray-100"
          }`}
        >
          <div className="w-12 h-12 rounded-lg overflow-hidden bg-white border border-gray-100 shrink-0 flex items-center justify-center">
            {isImage && fileMeta.previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={fileMeta.previewUrl}
                alt="Receipt preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <svg
                className="w-6 h-6 text-red-500"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                />
              </svg>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <p className="font-body font-bold text-sm text-ibd-dark truncate">{fileMeta.name}</p>
            <p className="font-body text-xs text-gray-500">
              {formatFileSize(fileMeta.size)}
              {hasToken && <span className="text-green-600 font-bold"> · Receipt Uploaded ✓</span>}
            </p>
          </div>

          <button
            type="button"
            onClick={handleRemove}
            disabled={isUploading}
            className="font-body text-xs font-bold text-red-600 hover:text-red-700 disabled:opacity-50 shrink-0"
          >
            Remove
          </button>
        </div>
      )}

      <p className="font-body text-xs text-gray-400 mt-2">
        Upload a screenshot or PDF of your transfer receipt. Your order can only be placed after the
        receipt is uploaded.
      </p>
    </div>
  );
}
