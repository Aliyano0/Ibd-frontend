/** Spec 072 §4.15: only the backend's "this login is over" signs somebody out; "Remember me" reaches the backend */
import { beforeEach, describe, expect, it, vi } from "vitest";

const backendFetch = vi.hoisted(() => vi.fn());
const providers = vi.hoisted((): { id: string; authorize: CallableFunction }[] => []);
vi.mock("@/lib/backend-fetch", () => ({ backendFetch }));
vi.mock("next-auth", () => ({ CredentialsSignin: class extends Error {} }));
vi.mock("next-auth/providers/credentials", () => ({
  default: (provider: (typeof providers)[number]) => {
    providers.push(provider);
    return provider;
  },
}));

import authConfig from "@/auth.config";
import { isRevokedSession } from "@/lib/errors";

const DAY = 86_400_000;
const jwt = (endsInMs: number) =>
  `h.${btoa(JSON.stringify({ exp: Math.floor((Date.now() + endsInMs) / 1000) }))}.s`;
const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const run = (token: object) =>
  (authConfig.callbacks.jwt as CallableFunction)({ token }) as Promise<Record<string, unknown>>;
/** Renewal starts 5 minutes before the access token runs out */
const dueSoon = () => ({
  refreshToken: jwt(DAY),
  accessToken: "A1",
  accessTokenExpires: Date.now() - 1000,
});

beforeEach(() => {
  backendFetch.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("a renewal that fails", () => {
  const failures: [string, () => Promise<Response>][] = [
    ["no answer", () => Promise.reject(new TypeError("fetch failed"))],
    ["too many requests", async () => answer({ success: false }, 429)],
    ["a database that is waking up", async () => answer({ success: false }, 400)],
    ["a restart, with a page instead of JSON", async () => new Response("<html>", { status: 503 })],
  ];

  it.each(failures)("%s: still signed in, and tried again", async (_name, reply) => {
    backendFetch.mockImplementation(reply);
    const token = await run(dueSoon());
    expect(token.error).toBeUndefined();
    expect(token.accessToken).toBe("A1");

    backendFetch.mockResolvedValue(answer({ success: true, data: { accessToken: jwt(900_000) } }));
    expect((await run(token)).accessToken).not.toBe("A1");
  });

  it.each(failures)("%s, after the access token ran out: not a sign-out", async (_name, reply) => {
    backendFetch.mockImplementation(reply);
    const token = await run({ ...dueSoon(), accessTokenExpires: Date.now() - 6 * 60_000 });
    expect(token.error).toBe("RefreshUnavailable");
    expect(isRevokedSession(token.error as string)).toBe(false);

    backendFetch.mockResolvedValue(answer({ success: true, data: { accessToken: jwt(900_000) } }));
    expect((await run(token)).error).toBeUndefined();
  });

  it("a 401 signs out", async () => {
    backendFetch.mockResolvedValue(answer({ success: false, message: "Invalid" }, 401));
    expect(isRevokedSession((await run(dueSoon())).error as string)).toBe(true);
  });
});

it("a login that reached its last day ends without a message or a call", async () => {
  expect(await run({ ...dueSoon(), refreshToken: jwt(-1000) })).toBeNull();
  expect(backendFetch).not.toHaveBeenCalled();
  expect(authConfig.session.maxAge * 1000).toBe(30 * DAY);
});

it.each([
  ["true", true],
  ["false", false],
  [true, true],
  [undefined, false],
])("remember me %s is sent as %s", async (typed, sent) => {
  backendFetch.mockResolvedValue(
    answer({ success: true, data: { user: { id: "u" }, accessToken: "a", refreshToken: "r" } }),
  );
  const { authorize } = providers.find((provider) => provider.id === "credentials")!;
  await authorize({ email: "a@example.com", password: "x", rememberMe: typed });
  expect(JSON.parse(backendFetch.mock.calls[0][1].body).rememberMe).toBe(sent);
});
