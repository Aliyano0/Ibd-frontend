/** Spec 062: the CSV action passes the filters on and never hands over an error page as a file. */
import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), backendFetch: vi.fn() }));
vi.mock("@/auth", () => ({ authWithToken: mocks.auth }));
vi.mock("@/lib/backend-fetch", () => ({ backendFetch: mocks.backendFetch }));
vi.mock("@/lib/cache", () => ({ invalidateAfterWrite: vi.fn() }));

const { downloadReportCsv } = await import("@/app/actions/admin");
const days = { startDate: "2026-12-01", endDate: "2026-12-14" };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ accessToken: "token" });
});

describe("downloadReportCsv", () => {
  it("returns the backend's file and name", async () => {
    mocks.backendFetch.mockResolvedValue(
      new Response("Order\r\n", {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": 'attachment; filename="sales-2026-12-01_2026-12-14.csv"',
        },
      }),
    );
    const res = await downloadReportCsv({ type: "sales", ...days, payment: "uncollected" });
    expect(res.data).toEqual({ filename: "sales-2026-12-01_2026-12-14.csv", csv: "Order\r\n" });
    const url = new URL(mocks.backendFetch.mock.calls[0]![0]);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      format: "csv",
      period: "custom",
      type: "sales",
      payment: "uncollected",
      ...days,
    });
  });

  it.each([
    ["a refusal", new Response("{}", { status: 403, headers: { "content-type": "text/csv" } })],
    ["JSON", new Response("{}", { headers: { "content-type": "application/json" } })],
  ])("gives no file for %s", async (_name, response) => {
    mocks.backendFetch.mockResolvedValue(response);
    expect(await downloadReportCsv({ type: "inventory" })).toMatchObject({ success: false });
  });

  it("does not ask without a session", async () => {
    mocks.auth.mockResolvedValue(null);
    expect((await downloadReportCsv({ type: "inventory" })).success).toBe(false);
    expect(mocks.backendFetch).not.toHaveBeenCalled();
  });
});
