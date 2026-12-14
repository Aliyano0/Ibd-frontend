/**
 * What is kept out of Sentry (spec 066): runs on a developer's computer, and errors of visitors' browser extensions.
 */

const LOCAL_HOST =
  /^(localhost|.+\.localhost|127(\.\d+){3}|0\.0\.0\.0|\[::1\]|10(\.\d+){3}|192\.168(\.\d+){2})$/i;

/** Whether a host or an address is this computer or the home network. Anything unreadable is not */
export function isLocalAddress(address: string | undefined): boolean {
  if (!address) return false;
  try {
    return LOCAL_HOST.test(
      new URL(address.includes("://") ? address : `http://${address}`).hostname,
    );
  } catch {
    return false;
  }
}

/**
 * A production build started on a developer's computer (`next start`) has NODE_ENV=production too, and its errors used
 * to reach the owner by e-mail. It is told apart by the site or API address it is set up with. When neither says
 * "local", reporting stays on: a missing setting must never silence production.
 */
export function isLocalServer(env: Record<string, string | undefined>): boolean {
  return isLocalAddress(env.AUTH_URL) || isLocalAddress(env.NEXT_PUBLIC_API_URL);
}

interface Frame {
  filename?: string;
}
interface ErrorEvent {
  exception?: { values?: Array<{ stacktrace?: { frames?: Frame[] } }> };
}

/**
 * Scripts an extension puts into the page: its own address, or a path this site does not have (`/executors/200.js`,
 * "M_ID" error of 2026-12-13). Listed one by one on purpose: "anything that is not ours" would also drop the payment
 * provider's script.
 */
const EXTENSION_SCRIPT =
  /^(chrome|moz|ms-browser|safari|safari-web)-extension:|^app:\/\/\/executors\//i;

/**
 * True when an extension's script made the error. Frames run from the oldest call to the one that failed. The oldest
 * may be ours all the same: Sentry wraps timers and event listeners, and its wrapper is in our bundle. Every other
 * frame must be the extension's, so an error that passed through more of our code is kept.
 */
export function isExtensionError(event: ErrorEvent): boolean {
  const files = (event.exception?.values ?? [])
    .flatMap((value) => value.stacktrace?.frames ?? [])
    .map((frame) => frame.filename)
    .filter((file): file is string => !!file && file !== "<anonymous>" && file !== "[native code]");
  const failedIn = files.at(-1);
  return (
    !!failedIn &&
    EXTENSION_SCRIPT.test(failedIn) &&
    files.slice(1).every((file) => EXTENSION_SCRIPT.test(file))
  );
}
