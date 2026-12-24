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

import authConfig from "@/auth.config";
import GoogleCallbackPage from "@/app/auth/google/callback/page";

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

/** The provider as the server runs it when the browser posts to `/api/auth/callback/google-oauth` */
const provider = authConfig.providers
  .map((entry) => (entry as unknown as { options: Provider }).options)
  .find(({ id }) => id === "google-oauth")!;
interface Provider {
  id: string;
  authorize: (credentials: Record<string, unknown>) => Promise<unknown>;
}

describe("the google-oauth sign-in, on the server", () => {
  beforeEach(() => {
    backendFetch.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("trades the code at the exchange endpoint and signs in who the backend says", async () => {
    backendFetch.mockResolvedValue(answer(200, goodBody));
    expect(await provider.authorize({ code: "ONE-TIME-CODE" })).toMatchObject({
      id: "u1",
      name: "G User",
      role: "USER",
      accessToken: "access",
      refreshToken: "refresh",
    });
    const [url, init] = backendFetch.mock.calls[0]!;
    expect(String(url)).toMatch(/\/auth\/oauth\/exchange$/);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ code: "ONE-TIME-CODE" });
    expect(init.cache).toBe("no-store");
  });

  it.each([{}, { code: "" }, { code: 5 }])("without a code (%j) refuses", async (credentials) => {
    expect(await provider.authorize(credentials)).toBeNull();
    expect(backendFetch).not.toHaveBeenCalled();
  });

  it("does not believe a name, role or token sent by the browser (spec 072 §4.8)", async () => {
    const forged = {
      accessToken: "mine",
      refreshToken: "mine",
      userJson: JSON.stringify({ id: "u1", email: "x@example.test", role: "ADMIN" }),
    };
    expect(await provider.authorize(forged)).toBeNull();
    backendFetch.mockResolvedValue(answer(200, goodBody));
    expect(await provider.authorize({ ...forged, code: "ONE-TIME-CODE" })).toMatchObject({
      role: "USER",
      accessToken: "access",
    });
  });

  it.each([401, 422, 429, 500])("a %i answer refuses", async (status) => {
    backendFetch.mockResolvedValue(answer(status, { success: false, message: "Invalid" }));
    expect(await provider.authorize({ code: "c" })).toBeNull();
  });

  it("an answer without tokens, or a network failure, refuses", async () => {
    backendFetch.mockResolvedValueOnce(answer(200, { success: true, data: { accessToken: "a" } }));
    expect(await provider.authorize({ code: "c" })).toBeNull();
    backendFetch.mockResolvedValueOnce(answer(200, { success: true }));
    expect(await provider.authorize({ code: "c" })).toBeNull();
    backendFetch.mockRejectedValueOnce(new Error("socket hang up"));
    expect(await provider.authorize({ code: "c" })).toBeNull();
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

  it("hands the code to the sign-in once, sees no token, and removes the code from the address", async () => {
    const { rerender } = render(<GoogleCallbackPage />);
    // the session finishing its load changes `update`'s identity: the page must not ask again
    vi.mocked(useSession).mockReturnValue({
      data: null,
      status: "unauthenticated",
      update: vi.fn(async () => null),
    } as never);
    rerender(<GoogleCallbackPage />);

    await waitFor(() => expect(push).toHaveBeenCalledWith("/user/orders"));
    expect(signIn).toHaveBeenCalledTimes(1);
    expect(signIn).toHaveBeenCalledWith("google-oauth", {
      code: "ONE-TIME-CODE",
      redirect: false,
    });
    expect(replaceState).toHaveBeenCalled();
    expect(window.location.search).not.toContain("code=");
    expect(window.location.search).toContain("returnTo=%2Fuser%2Forders");
  });

  it("a refused code shows the error and goes nowhere", async () => {
    vi.mocked(signIn).mockResolvedValue({ error: "CredentialsSignin" } as never);
    render(<GoogleCallbackPage />);
    expect(await screen.findByText(GOOGLE_SIGN_IN_FAILED)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to login/i })).toHaveAttribute("href", "/login");
    expect(push).not.toHaveBeenCalled();
  });

  it("an address without a code shows the error and does not try to sign in", async () => {
    search = "returnTo=%2F";
    window.history.pushState({}, "", `/auth/google/callback?${search}`);
    render(<GoogleCallbackPage />);
    expect(await screen.findByText(GOOGLE_SIGN_IN_FAILED)).toBeInTheDocument();
    expect(signIn).not.toHaveBeenCalled();
  });

  it("a return path to another site is replaced by the home page", async () => {
    search = "code=ONE-TIME-CODE&returnTo=%2F%2Fevil.example.test";
    render(<GoogleCallbackPage />);
    await waitFor(() => expect(push).toHaveBeenCalledWith("/"));
  });
});
