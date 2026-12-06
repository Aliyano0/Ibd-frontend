"use client";

import { useState } from "react";
import { inputCls } from "@/components/auth/authStyles";

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
      />
    </svg>
  ) : (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

/**
 * A password box with a button that shows or hides what is typed, and the error under it (spec 058 F2). The label
 * stays with the page, which words it. `toggleName` is what the button names ("password", "confirm password").
 * `fade` gives the button a colour fade on hover, as the sign-in page has it.
 */
export function PasswordField({
  id,
  value,
  onChange,
  autoComplete,
  error,
  toggleName = "password",
  fade = false,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  error?: string;
  toggleName?: "password" | "confirm password";
  fade?: boolean;
}) {
  const [shown, setShown] = useState(false);
  return (
    <>
      <div className="relative">
        <input
          id={id}
          type={shown ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="••••••••"
          autoComplete={autoComplete}
          className={`${inputCls(error)} pr-11`}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={`${shown ? "Hide" : "Show"} ${toggleName}`}
          aria-pressed={shown}
          className={`absolute right-1 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-gray-600${fade ? " transition-colors" : ""}`}
        >
          <EyeIcon open={shown} />
        </button>
      </div>
      {error && <p className="font-body text-xs text-red-500 mt-1">{error}</p>}
    </>
  );
}
