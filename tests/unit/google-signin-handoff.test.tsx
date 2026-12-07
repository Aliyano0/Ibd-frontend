/**
 * Spec 064: a Google sign-in reaches the storefront as a one-time code in the address (no cookies cross between the
 * backend's host and this one). The action trades it for the session; the page does that once and clears the address.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { signIn, useSession } from "next-auth/react";

const push = vi.fn();
const refresh = vi.fn();
let search = "code=ONE-TIME-CODE&returnTo=%2Fuser%2Forders";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh, replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(search),
}));

const backendFetch = vi.hoisted(() => vi.fn());
vi.mock("@/lib/backend-fetch", () => ({ backendFetch }));

import { completeGoogleOAuth } from "@/app/actions/google-auth";
import GoogleCallbackPage from "@/app/auth/google/callback/page";

// A "use server" module may export only async functions, so the text is repeated here on purpose.
const GOOGLE_SIGN_IN_FAILED = "Authentication failed. Please try signing in again.";

const goodBody = {
  success: true,
  data: {
    accessToken: "access",
    refreshToken: "refresh",
    user: { id: "u1", email: "g@example.test", fullName: "G User", role: "USER" },
    returnTo: "/user/orders",
  },
};
const answer = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("completeGoogleOAuth (server action)", () => {
  beforeEach(() => backendFetch.mockReset());

  it("posts the code to the exchange endpoint and returns the session", async () => {
    backendFetch.mockResolvedValue(answer(200, goodBody));
    const result = await completeGoogleOAuth("ONE-TIME-CODE");
    expect(result).toMatchObject({
      success: true,
      accessToken: "access",
      refreshToken: "refresh",
      returnTo: "/user/orders",
    });
    const [url, init] = backendFetch.mock.calls[0]!;
    expect(String(url)).toMatch(/\/auth\/oauth\/exchange$/);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ code: "ONE-TIME-CODE" });
    expect(init.cache).toBe("no-store");
  });

  it.each([null, ""])("without a code (%j) it does not call the backend", async (code) => {
    const result = await completeGoogleOAuth(code);
    expect(result).toEqual({ success: false, error: GOOGLE_SIGN_IN_FAILED });
    expect(backendFetch).not.toHaveBeenCalled();
  });

  it.each([401, 422, 429, 500])("a %i answer reads as try again", async (status) => {
    backendFetch.mockResolvedValue(answer(status, { success: false, message: "Invalid" }));
    expect(await completeGoogleOAuth("c")).toEqual({
      success: false,
      error: GOOGLE_SIGN_IN_FAILED,
    });
  });

  it("an answer without tokens, or a network failure, reads as try again", async () => {
    backendFetch.mockResolvedValueOnce(answer(200, { success: true, data: { accessToken: "a" } }));
    expect((await completeGoogleOAuth("c")).success).toBe(false);
    backendFetch.mockResolvedValueOnce(answer(200, { success: true }));
    expect((await completeGoogleOAuth("c")).success).toBe(false);
    backendFetch.mockRejectedValueOnce(new Error("socket hang up"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await completeGoogleOAuth("c")).toEqual({
      success: false,
      error: GOOGLE_SIGN_IN_FAILED,
    });
  });
});

describe("Google callback page", () => {
  const update = vi.fn(async () => null);
  let replaceState: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    push.mockReset();
    refresh.mockReset();
    backendFetch.mockReset();
    vi.mocked(signIn).mockReset();
    vi.mocked(signIn).mockResolvedValue({ error: undefined } as never);
    update.mockClear();
    vi.mocked(useSession).mockReturnValue({ data: null, status: "loading", update } as never);
    search = "code=ONE-TIME-CODE&returnTo=%2Fuser%2Forders";
    window.history.pushState({}, "", `/auth/google/callback?${search}`);
    replaceState = vi.spyOn(window.history, "replaceState");
  });
  afterEach(() => replaceState.mockRestore());

  it("trades the code once, signs in, and removes the code from the address", async () => {
    backendFetch.mockResolvedValue(answer(200, goodBody));
    const { rerender } = render(<GoogleCallbackPage />);
    // the session finishing its load changes `update`'s identity: the page must not ask again
    vi.mocked(useSession).mockReturnValue({
      data: null,
      status: "unauthenticated",
      update: vi.fn(async () => null),
    } as never);
    rerender(<GoogleCallbackPage />);

    await waitFor(() => expect(push).toHaveBeenCalledWith("/user/orders"));
    expect(backendFetch).toHaveBeenCalledTimes(1);
    expect(signIn).toHaveBeenCalledTimes(1);
    expect(signIn).toHaveBeenCalledWith(
      "google-oauth",
      expect.objectContaining({ accessToken: "access", refreshToken: "refresh", redirect: false }),
    );
    expect(replaceState).toHaveBeenCalled();
    expect(window.location.search).not.toContain("code=");
    expect(window.location.search).toContain("returnTo=%2Fuser%2Forders");
  });

  it("a refused code shows the error and signs nobody in", async () => {
    backendFetch.mockResolvedValue(answer(401, { success: false }));
    render(<GoogleCallbackPage />);
    expect(await screen.findByText(GOOGLE_SIGN_IN_FAILED)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to login/i })).toHaveAttribute("href", "/login");
    expect(signIn).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it("an address without a code shows the error and does not call the backend", async () => {
    search = "returnTo=%2F";
    window.history.pushState({}, "", `/auth/google/callback?${search}`);
    render(<GoogleCallbackPage />);
    expect(await screen.findByText(GOOGLE_SIGN_IN_FAILED)).toBeInTheDocument();
    expect(backendFetch).not.toHaveBeenCalled();
  });

  it("a return path to another site is replaced by the home page", async () => {
    backendFetch.mockResolvedValue(
      answer(200, { ...goodBody, data: { ...goodBody.data, returnTo: "//evil.example.test" } }),
    );
    render(<GoogleCallbackPage />);
    await waitFor(() => expect(push).toHaveBeenCalledWith("/"));
  });

  it("a failed NextAuth sign-in shows the session error", async () => {
    backendFetch.mockResolvedValue(answer(200, goodBody));
    vi.mocked(signIn).mockResolvedValue({ error: "CredentialsSignin" } as never);
    render(<GoogleCallbackPage />);
    expect(await screen.findByText(/failed to create session/i)).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });
});
