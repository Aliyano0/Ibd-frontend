"use client";

import { PASSWORD_RULES, passwordStrength } from "@/lib/passwordRules";

/** Five bars (red, amber, green as more rules are met) and the list of rules with a tick for each one met. */
export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const strength = passwordStrength(password);
  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className={`flex-1 h-1 rounded-full transition-all duration-300 ${
              i <= strength
                ? strength <= 2
                  ? "bg-red-400"
                  : strength <= 3
                    ? "bg-amber-400"
                    : "bg-green-400"
                : "bg-gray-100"
            }`}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
        {PASSWORD_RULES.map((rule) => (
          <div key={rule.label} className="flex items-center gap-1.5">
            <svg
              className={`w-3 h-3 shrink-0 ${rule.test(password) ? "text-green-500" : "text-gray-300"}`}
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
            <span
              className={`font-body text-xs ${rule.test(password) ? "text-gray-600" : "text-gray-400"}`}
            >
              {rule.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
