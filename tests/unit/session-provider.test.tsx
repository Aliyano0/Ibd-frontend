/** Spec 072 §4.5: one session check per page load, with next-auth's real provider and real tab messages. */
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.unmock("next-auth/react");
const path = vi.hoisted(() => ({ now: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => path.now }));
const { SessionProvider } = await import("@/components/SessionProvider");
const { useSession } = await import("next-auth/react");

let user: string | null;
const checks = vi.fn(async (input: string | URL | Request) => {
  expect(String(input)).toContain("/api/auth/session");
  return Response.json(user ? { user: { name: user }, expires: "2099-01-01" } : null);
});

const Name = () => {
  const { data, status } = useSession();
  return <p>{status === "loading" ? "loading" : (data?.user?.name ?? "guest")}</p>;
};
const settle = () => act(() => new Promise((done) => setTimeout(done, 80)));
const otherTab = async () => {
  const channel = new BroadcastChannel("next-auth");
  channel.postMessage({ event: "session", data: { trigger: "getSession" } });
  await settle();
  channel.close();
};
const backToTab = async () => {
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  await settle();
};

beforeEach(() => {
  user = null;
  path.now = "/";
  checks.mockClear();
  vi.stubGlobal("fetch", checks);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const open = async () => {
  render(
    <SessionProvider>
      <Name />
    </SessionProvider>,
  );
  await settle();
};

describe("SessionProvider", () => {
  it.each([null, "Aisha"])(
    "asks the server once when a page opens (signed in: %s)",
    async (name) => {
      user = name;
      await open();
      expect(checks).toHaveBeenCalledTimes(1);
      expect(screen.getByText(name ?? "guest")).toBeTruthy();
    },
  );

  it("still follows a sign-in and a sign-out in another tab", async () => {
    await open();
    user = "Aisha";
    await otherTab();
    expect(screen.getByText("Aisha")).toBeTruthy();
    user = null;
    await otherTab();
    expect(screen.getByText("guest")).toBeTruthy();
    expect(checks).toHaveBeenCalledTimes(3);
  });

  it("asks once when a signed-in shopper comes back to the tab, and not at all for a guest", async () => {
    await open();
    await backToTab();
    expect(checks).toHaveBeenCalledTimes(1);

    cleanup();
    checks.mockClear();
    user = "Aisha";
    await open();
    await backToTab();
    await backToTab();
    expect(checks).toHaveBeenCalledTimes(3);
    await otherTab();
    expect(checks).toHaveBeenCalledTimes(4);
  });
});

/** Spec 072 §4.15 */
describe("working in the admin area", () => {
  const later = (minutes: number) => {
    const now = Date.now() + minutes * 60_000;
    vi.spyOn(Date, "now").mockReturnValue(now);
  };
  const click = async () => {
    act(() => void window.dispatchEvent(new Event("pointerdown")));
    await settle();
  };
  afterEach(() => void vi.restoreAllMocks());

  it.each([
    ["/admin/products", 2],
    ["/products", 1],
  ])("on %s a click after 5 minutes: %i checks in all", async (pathname, times) => {
    user = "Aisha";
    path.now = pathname;
    await open();
    await click();
    expect(checks).toHaveBeenCalledTimes(1);

    later(5);
    await click();
    await click();
    expect(checks).toHaveBeenCalledTimes(times);
  });
});
