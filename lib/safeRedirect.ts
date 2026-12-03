/**
 * Where to send a visitor after signing in (spec 059).
 *
 * `/login?callbackUrl=` and the Google return path came straight from the address bar and went to
 * `router.push`, so `https://evil.example/…` or `//evil.example/…` sent a freshly signed-in shopper to another site
 * (a phishing path). Only a path on this site is kept; anything else falls back.
 */
export function safeCallbackPath(raw: string | null | undefined, fallback = "/"): string {
  if (!raw) return fallback;
  const value = raw.trim();
  // One leading slash only: "//host" and "/\host" are other sites to a browser; control characters and
  // backslashes are normalised away by browsers, so refuse them outright.
  if (!value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(value)) {
    return fallback;
  }
  try {
    const base = "http://same.site";
    const url = new URL(value, base);
    if (url.origin !== base) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
