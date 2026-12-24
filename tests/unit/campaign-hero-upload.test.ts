/**
 * Frontend spec 054 FE 3 — the hero upload action: signed-in admin only, multipart through the signed backend call,
 * the API's own words on a refusal.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const auth = vi.fn();
vi.mock("@/auth", () => ({ authWithToken: () => auth() }));
const backendFetch = vi.fn();
vi.mock("@/lib/backend-fetch", () => ({ backendFetch: (...a: unknown[]) => backendFetch(...a) }));
vi.mock("@/lib/api-client", () => ({ apiClient: vi.fn() }));

const { uploadCampaignHero } = await import("@/app/actions/adminDeals");

const form = () => {
  const f = new FormData();
  f.append("image", new Blob(["x"], { type: "image/png" }), "hero.png");
  return f;
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

beforeEach(() => {
  auth.mockReset();
  backendFetch.mockReset();
});

describe("uploadCampaignHero", () => {
  it("refuses without a session and sends nothing", async () => {
    auth.mockResolvedValue(null);
    const result = await uploadCampaignHero(form());
    expect(result.success).toBe(false);
    expect(result.message).toMatch(/sign in/i);
    expect(backendFetch).not.toHaveBeenCalled();
  });

  it("posts the file to the hero endpoint with the admin's token and returns the address", async () => {
    auth.mockResolvedValue({ accessToken: "tok" });
    backendFetch.mockResolvedValue(
      reply(201, {
        success: true,
        message: "Image uploaded",
        data: { url: "https://res.cloudinary.com/x/h.jpg", width: 2400, height: 900 },
      }),
    );
    const body = form();
    const result = await uploadCampaignHero(body);
    const [url, init] = backendFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/admin\/campaigns\/hero-image$/);
    expect(init.method).toBe("POST");
    expect(init.body).toBe(body);
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tok");
    // No JSON content type: the browser-style multipart boundary must be left to fetch
    expect(Object.keys(init.headers as object)).toEqual(["Authorization"]);
    expect(result).toMatchObject({
      success: true,
      data: { url: "https://res.cloudinary.com/x/h.jpg" },
    });
  });

  it("passes the API's refusal through", async () => {
    auth.mockResolvedValue({ accessToken: "tok" });
    backendFetch.mockResolvedValue(
      reply(400, {
        success: false,
        message: "Invalid file type. Only JPEG, PNG, and WebP images are allowed",
      }),
    );
    const result = await uploadCampaignHero(form());
    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Invalid file type/);
  });

  it("turns a network failure into a message, not a crash", async () => {
    auth.mockResolvedValue({ accessToken: "tok" });
    backendFetch.mockRejectedValue(new Error("connect ECONNREFUSED"));
    const result = await uploadCampaignHero(form());
    expect(result.success).toBe(false);
    expect(typeof result.message).toBe("string");
  });
});
