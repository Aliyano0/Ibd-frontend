/**
 * Frontend spec 050 §1 — a revoked or failed session must sign the person out
 * cleanly, with one message and a return address, and must never loop.
 */
import { describe, it, expect } from "vitest";
import { isRevokedSession } from "@/lib/errors";
import { sessionEndedLoginUrl } from "@/lib/session-signout";

describe("isRevokedSession", () => {
  it.each(["TOKEN_REVOKED", "SessionRevoked", "RefreshAccessTokenError"])(
    "treats %s as a session that must end",
    (code) => {
      expect(isRevokedSession(code)).toBe(true);
    },
  );

  it.each([undefined, "", "TOKEN_EXPIRED", "UNAUTHORIZED", "VALIDATION_ERROR"])(
    "does not treat %s as a revoked session",
    (code) => {
      expect(isRevokedSession(code)).toBe(false);
    },
  );
});

describe("sessionEndedLoginUrl", () => {
  it("shows the session-ended banner", () => {
    expect(sessionEndedLoginUrl()).toBe("/login?error=SessionExpired");
  });

  it("keeps the page as the return address", () => {
    expect(sessionEndedLoginUrl("/checkout")).toBe(
      "/login?error=SessionExpired&callbackUrl=%2Fcheckout",
    );
  });

  it("does not send the login page back to itself", () => {
    expect(sessionEndedLoginUrl("/login")).toBe("/login?error=SessionExpired");
  });
});
