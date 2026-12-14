import { describe, expect, it } from "vitest";
import { isExtensionError, isLocalAddress, isLocalServer } from "@/lib/sentryNoise";

const errorIn = (...files: Array<string | undefined>) => ({
  exception: { values: [{ stacktrace: { frames: files.map((filename) => ({ filename })) } }] },
});

describe("local runs", () => {
  it.each([
    "localhost",
    "127.0.0.1",
    "192.168.0.106",
    "http://localhost:3987",
    "http://[::1]:3000",
  ])("%s is local", (address) => expect(isLocalAddress(address)).toBe(true));
  it.each([
    "iqbalbookdepot.com",
    "https://iqbalbookdepot.com",
    "ibd-frontend.vercel.app",
    "localhost.example.com",
    "",
    undefined,
    "::not an address::",
  ])("%s is not", (address) => expect(isLocalAddress(address)).toBe(false));

  it("a server is local by its site or API address", () => {
    expect(isLocalServer({ AUTH_URL: "http://localhost:3000" })).toBe(true);
    expect(isLocalServer({ NEXT_PUBLIC_API_URL: "http://localhost:5000/api/v1" })).toBe(true);
  });

  it("missing settings never silence production", () => {
    expect(isLocalServer({})).toBe(false);
    expect(
      isLocalServer({
        AUTH_URL: "https://iqbalbookdepot.com",
        NEXT_PUBLIC_API_URL: "https://api.example.com/api/v1",
      }),
    ).toBe(false);
  });
});

describe("browser extensions", () => {
  it("are recognised when the whole stack is theirs", () => {
    expect(isExtensionError(errorIn("app:///executors/200.js", "app:///executors/200.js"))).toBe(
      true,
    );
    expect(isExtensionError(errorIn("chrome-extension://abc/content.js", "<anonymous>"))).toBe(
      true,
    );
  });

  it("are recognised under Sentry's own timer wrapper, which is in our bundle", () => {
    const wrapper = "app:///_next/static/chunks/302m_49-qtmlk.js";
    expect(isExtensionError(errorIn(wrapper, "app:///executors/200.js"))).toBe(true);
  });

  it("do not hide our own errors, the payment script's, or ones without a stack", () => {
    const ours = "app:///_next/static/chunks/a.js";
    expect(isExtensionError(errorIn(ours))).toBe(false);
    expect(isExtensionError(errorIn("chrome-extension://abc/content.js", ours))).toBe(false);
    expect(isExtensionError(errorIn(ours, ours, "chrome-extension://abc/content.js"))).toBe(false);
    expect(isExtensionError(errorIn("https://js.xstak.com/v1.js"))).toBe(false);
    expect(isExtensionError(errorIn(undefined))).toBe(false);
    expect(isExtensionError({})).toBe(false);
  });
});
