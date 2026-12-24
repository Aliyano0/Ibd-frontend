/** Spec 072 §4.9: logging out ends the login at the backend too, and never fails because of it */
import { beforeEach, describe, expect, it, vi } from "vitest";

const backendFetch = vi.hoisted(() => vi.fn());
vi.mock("@/lib/backend-fetch", () => ({ backendFetch }));

import authConfig from "@/auth.config";

const signOut = (token: Record<string, unknown> | null) =>
  authConfig.events.signOut({ token } as never);

describe("signing out", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    backendFetch.mockReset().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("sends the login's refresh token to the backend", async () => {
    await signOut({ refreshToken: "REFRESH-SECRET", accessToken: "ACCESS-SECRET" });
    expect(backendFetch).toHaveBeenCalledTimes(1);
    const [url, init] = backendFetch.mock.calls[0];
    expect(url).toMatch(/\/auth\/logout$/);
    expect(init).toMatchObject({ method: "POST", body: '{"refreshToken":"REFRESH-SECRET"}' });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("has nothing to send without a login", async () => {
    await signOut(null);
    await signOut({});
    expect(backendFetch).not.toHaveBeenCalled();
  });

  it.each([
    ["is down", () => Promise.reject(new Error("connect failed REFRESH-SECRET"))],
    ["answers with an error", () => Promise.resolve(new Response("{}", { status: 503 }))],
  ])("still signs out when the backend %s, and logs no token", async (_case, answer) => {
    backendFetch.mockImplementation(answer);
    await expect(signOut({ refreshToken: "REFRESH-SECRET" })).resolves.toBeUndefined();
    expect(console.error).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toMatch(/SECRET/);
  });
});
