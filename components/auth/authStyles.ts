/** Field styles shared by the sign-in, sign-up, forgot-password and reset-password pages (spec 058 F2). */

export const inputCls = (err?: string) =>
  `w-full px-4 py-3 border rounded-xl font-body text-sm text-ibd-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 transition-all bg-white ${
    err
      ? "border-red-300 focus:ring-red-200"
      : "border-gray-200 focus:ring-ibd-navy/20 focus:border-ibd-navy"
  }`;

export const labelCls =
  "block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5";
