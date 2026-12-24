/**
 * Guest account creation section with password strength indicator
 */

"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { validatePassword } from "../utils/validation";
import type { GuestFormData } from "../types";

interface GuestAccountCreationProps {
  data: GuestFormData;
  onChange: (field: keyof GuestFormData, value: string | boolean) => void;
  /** Why the step could not be left; the list under the field says it too once something is typed */
  error?: string;
}

const sectionCls = "bg-white rounded-2xl border border-gray-100 shadow-sm p-6";
const inputCls = (error?: boolean) =>
  `w-full px-4 py-2.5 border rounded-xl font-body text-sm text-ibd-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 transition-all bg-white ${
    error
      ? "border-red-300 focus:ring-red-200 focus:border-red-400"
      : "border-gray-200 focus:ring-ibd-navy/20 focus:border-ibd-navy"
  }`;

export function GuestAccountCreation({ data, onChange, error }: GuestAccountCreationProps) {
  const [showPassword, setShowPassword] = useState(false);
  const validation = data.password ? validatePassword(data.password) : null;

  return (
    <div className={sectionCls}>
      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={data.createAccount}
          onChange={(e) => onChange("createAccount", e.target.checked)}
          className="peer sr-only"
        />
        <div
          aria-hidden="true"
          className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-all mt-0.5 shrink-0 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ibd-navy ${
            data.createAccount ? "bg-ibd-navy border-ibd-navy" : "border-gray-300"
          }`}
        >
          {data.createAccount && (
            <svg
              className="w-2.5 h-2.5 text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          )}
        </div>
        <div>
          <span className="font-body font-bold text-sm text-ibd-dark block">
            Create an account for faster checkout next time
          </span>
          <p className="font-body text-xs text-gray-500 mt-1">
            Track your orders, save your details, and enjoy exclusive benefits.
          </p>
        </div>
      </label>

      <AnimatePresence>
        {data.createAccount && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-4 space-y-3"
          >
            <div className="relative">
              <label htmlFor="guest-password" className="sr-only">
                Password
              </label>
              <input
                id="guest-password"
                type={showPassword ? "text" : "password"}
                value={data.password}
                onChange={(e) => onChange("password", e.target.value)}
                placeholder="Create a password (min. 8 characters)"
                aria-invalid={Boolean(error) || validation?.isValid === false}
                className={inputCls(Boolean(error) || validation?.isValid === false)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
                    />
                  </svg>
                ) : (
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                )}
              </button>
            </div>

            {error && !data.password && (
              <p role="alert" className="font-body text-xs text-red-500">
                {error}
              </p>
            )}

            {data.password && validation && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
                {/* Password Strength Bar */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-gray-200 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width:
                          validation.strength === "strong"
                            ? "100%"
                            : validation.strength === "good"
                              ? "75%"
                              : validation.strength === "fair"
                                ? "50%"
                                : "25%",
                      }}
                      className={`h-full transition-all ${
                        validation.strength === "strong"
                          ? "bg-green-500"
                          : validation.strength === "good"
                            ? "bg-blue-500"
                            : validation.strength === "fair"
                              ? "bg-yellow-500"
                              : "bg-red-500"
                      }`}
                    />
                  </div>
                  <span className="font-body text-xs text-gray-600 capitalize min-w-[60px]">
                    {validation.strength}
                  </span>
                </div>

                {/* Password Requirements */}
                {validation.errors.length > 0 && (
                  <ul className="space-y-1">
                    {validation.errors.map((error, i) => (
                      <motion.li
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="font-body text-xs text-red-500 flex items-center gap-1.5"
                      >
                        <svg className="w-3 h-3 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path
                            fillRule="evenodd"
                            d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {error}
                      </motion.li>
                    ))}
                  </ul>
                )}

                {validation.isValid && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="font-body text-xs text-green-600 flex items-center gap-1.5"
                  >
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Password meets all requirements
                  </motion.p>
                )}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
