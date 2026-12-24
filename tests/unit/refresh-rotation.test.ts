/** Spec 072 §4.10: only the route that saves the session cookie may ask for a new refresh token */
import { beforeEach, describe, expect, it, vi } from "vitest";

const backendFetch = vi.hoisted(() => vi.fn());
const configs = vi.hoisted((): { callbacks: Record<string, CallableFunction> }[] => []);
vi.mock("@/lib/backend-fetch", () => ({ backendFetch }));
vi.mock("next-auth", () => ({
  CredentialsSignin: class extends Error {},
  default: (config: (typeof configs)[number]) => {
    configs.push(config);
    const id = configs.length - 1;
    return { handlers: id, auth: id, signIn: id, signOut: id };
  },
}));

import * as authModule from "@/auth";

const access = (exp: number) =>
  `h.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + exp }))}.s`;
const oldToken = { refreshToken: "R1", accessToken: "A1", accessTokenExpires: Date.now() - 1 };
const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const run = (instance: unknown, token: object) =>
  configs[instance as number].callbacks.jwt({ token });
const sent = () => JSON.parse(backendFetch.mock.calls[0][1].body);

describe("replacing the refresh token", () => {
  beforeEach(() => {
    backendFetch.mockReset().mockImplementation(async (_url: string, init: { body: string }) =>
      answer({
        success: true,
        data: {
          accessToken: access(900),
          ...(JSON.parse(init.body).rotate ? { refreshToken: "R2" } : {}),
        },
      }),
    );
  });

  it("the session route asks for a new one and keeps it", async () => {
    const token = await run(authModule.handlers, oldToken);
    expect(sent()).toEqual({ refreshToken: "R1", rotate: true });
    expect(token).toMatchObject({ refreshToken: "R2" });
    expect(token.accessToken).not.toBe("A1");
  });

  it("everything that cannot save the cookie does not ask, and keeps the old one", async () => {
    const token = await run(authModule.auth, oldToken);
    expect(sent()).toEqual({ refreshToken: "R1" });
    expect(token).toMatchObject({ refreshToken: "R1" });

    // `authWithToken` is the remaining instance
    const others = configs.filter((_, id) => id !== (authModule.handlers as unknown as number));
    expect(others).toHaveLength(2);
    for (const config of others) {
      backendFetch.mockClear();
      await config.callbacks.jwt({ token: oldToken });
      expect(sent()).not.toHaveProperty("rotate");
    }
  });

  it("keeps the old one when the backend is older and sends none", async () => {
    backendFetch.mockResolvedValue(answer({ success: true, data: { accessToken: access(900) } }));
    expect(await run(authModule.handlers, oldToken)).toMatchObject({ refreshToken: "R1" });
  });

  it("asks nothing while the access token is good", async () => {
    await run(authModule.handlers, { ...oldToken, accessTokenExpires: Date.now() + 60_000 });
    expect(backendFetch).not.toHaveBeenCalled();
  });

  it("a login ended because an old token came back is marked as ended", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    backendFetch.mockResolvedValue(
      answer({ success: false, error: { code: "TOKEN_REVOKED" } }, 401),
    );
    expect(await run(authModule.handlers, oldToken)).toMatchObject({ error: "SessionRevoked" });
  });
});
