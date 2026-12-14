/** Spec 062: report periods, order filters, the Reports page, the dashboard's filtered orders and the CSV action. */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { customDatesProblem, reportDates } from "@/lib/reportPeriods";
import {
  matchesOrderFilter,
  orderFilterQuery,
  paymentNote,
  readOrderFilter,
} from "@/lib/orderFilters";
import AdminReportsPage from "@/app/admin/reports/page";
import DashboardOrders from "@/components/admin/DashboardOrders";

const actions = vi.hoisted(() => ({
  generateSalesReport: vi.fn(),
  generateCustomerReport: vi.fn(),
  generateInventoryReport: vi.fn(),
  getDashboardOrders: vi.fn(),
  downloadReportCsv: vi.fn(),
  downloadCsv: vi.fn(),
  toastError: vi.fn(),
}));
vi.mock("@/app/actions/admin", () => actions);
vi.mock("@/lib/downloadFile", () => ({ downloadCsv: actions.downloadCsv }));
vi.mock("sonner", () => ({ toast: { error: actions.toastError, success: vi.fn() } }));

beforeEach(() => vi.resetAllMocks());

describe("report periods are Karachi days", () => {
  // 31 December 20:00 UTC is already 1 January in Karachi
  const newYear = new Date("2026-12-31T20:00:00Z");
  const midMonth = new Date("2026-12-14T10:00:00Z");

  it.each([
    ["today", midMonth, "2026-12-14", "2026-12-14"],
    ["last7", midMonth, "2026-12-08", "2026-12-14"],
    ["thisMonth", midMonth, "2026-12-01", "2026-12-14"],
    ["lastMonth", midMonth, "2026-11-01", "2026-11-30"],
    ["thisYear", midMonth, "2026-01-01", "2026-12-14"],
    ["today", newYear, "2027-01-01", "2027-01-01"],
    ["lastMonth", newYear, "2026-12-01", "2026-12-31"],
    ["thisYear", newYear, "2027-01-01", "2027-01-01"],
    ["lastMonth", new Date("2028-03-10T00:00:00Z"), "2028-02-01", "2028-02-29"],
  ] as const)("%s at %s", (period, now, startDate, endDate) => {
    expect(reportDates(period, now)).toEqual({ startDate, endDate });
  });

  it("custom dates need both ends, in order", () => {
    expect(customDatesProblem({ startDate: "", endDate: "2026-01-02" })).not.toBeNull();
    expect(customDatesProblem({ startDate: "2026-01-03", endDate: "2026-01-02" })).not.toBeNull();
    expect(customDatesProblem({ startDate: "2026-01-02", endDate: "2026-01-02" })).toBeNull();
  });
});

describe("order filters", () => {
  const order = (status: string, paymentStatus: string, paymentMethod = "COD") => ({
    status,
    paymentStatus,
    paymentMethod,
  });

  it("not collected means the money is still to come", () => {
    const open = { payment: "uncollected" } as const;
    expect(matchesOrderFilter(order("DELIVERED", "PENDING"), open)).toBe(true);
    expect(matchesOrderFilter(order("PENDING", "FAILED"), open)).toBe(true);
    expect(matchesOrderFilter(order("DELIVERED", "PAID"), open)).toBe(false);
    for (const closed of ["CANCELLED", "REFUNDED", "PAYMENT_REJECTED"])
      expect(matchesOrderFilter(order(closed, "PENDING"), open)).toBe(false);
    expect(matchesOrderFilter(order("DELIVERED", "PAID"), { payment: "collected" })).toBe(true);
  });

  it("combine", () => {
    const filter = { status: "DELIVERED", paymentMethod: "COD", payment: "uncollected" } as const;
    expect(matchesOrderFilter(order("DELIVERED", "PENDING"), filter)).toBe(true);
    expect(matchesOrderFilter(order("DELIVERED", "PENDING", "BANK_TRANSFER"), filter)).toBe(false);
    expect(matchesOrderFilter(order("SHIPPED", "PENDING"), filter)).toBe(false);
  });

  it("travel in an address, and nonsense there is ignored", () => {
    const filter = { payment: "uncollected", status: "DELIVERED", paymentMethod: "COD" } as const;
    expect(readOrderFilter(new URLSearchParams(orderFilterQuery(filter)))).toEqual(filter);
    expect(
      readOrderFilter(new URLSearchParams("payment=x&status=gone&paymentMethod=toString")),
    ).toEqual({});
  });

  it("say nothing about payment on an order that closed unpaid", () => {
    expect(paymentNote(order("CANCELLED", "PENDING"))).toBeNull();
    expect(paymentNote(order("SHIPPED", "PENDING"))?.label).toBe("Not collected");
    expect(paymentNote(order("CANCELLED", "PAID"))?.label).toBe("Collected");
    expect(paymentNote({ status: "SHIPPED" })).toBeNull();
  });
});

const salesOrder = (n: number) => ({
  id: `o${n}`,
  orderNumber: `cuid${n}`,
  displayNumber: `IBD-${1000 + n}`,
  status: "DELIVERED",
  paymentMethod: "COD",
  paymentStatus: "PENDING",
  totalAmount: 100,
  customerName: `Buyer ${n}`,
  itemCount: 1,
  createdAt: "2026-12-01T10:00:00Z",
});
const sales = (count: number) => ({
  success: true,
  data: {
    dateRange: { from: "", to: "" },
    summary: {
      totalOrders: count,
      revenueOrders: count,
      totalRevenue: count * 100,
      averageOrderValue: 100,
      collected: 0,
      uncollected: count * 100,
      ordersByStatus: { DELIVERED: count },
      ordersByPaymentMethod: { COD: count },
    },
    orders: Array.from({ length: count }, (_, i) => salesOrder(i)),
  },
});
const customer = (id: string, ordersInPeriod: number) => ({
  id,
  fullName: `Name ${id}`,
  email: `${id}@example.com`,
  phoneNumber: null,
  isActive: true,
  totalOrders: 3,
  ordersInPeriod,
  totalReviews: 0,
  totalSpent: ordersInPeriod * 100,
  averageOrderValue: 100,
  joinedAt: "2026-01-01T00:00:00Z",
});

describe("Reports page", () => {
  it("shows sales 25 a page, and asks again for a filter", async () => {
    actions.generateSalesReport.mockResolvedValue(sales(30));
    render(<AdminReportsPage />);
    const table = await screen.findByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(26);
    expect(screen.getByText("1–25 of 30")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("26–30 of 30")).toBeTruthy();

    actions.generateSalesReport.mockResolvedValue(sales(2));
    fireEvent.change(screen.getByLabelText("Payment"), { target: { value: "uncollected" } });
    await waitFor(() => expect(screen.getByText("1–2 of 2")).toBeTruthy());
    expect(actions.generateSalesReport.mock.lastCall?.[1]).toEqual({ payment: "uncollected" });
  });

  it("has an empty state, and an error with a way to retry", async () => {
    actions.generateSalesReport.mockResolvedValueOnce({ success: false, message: "Broken" });
    render(<AdminReportsPage />);
    expect((await screen.findByRole("alert")).textContent).toBe("Broken");
    actions.generateSalesReport.mockResolvedValue(sales(0));
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("No orders in this period.")).toBeTruthy();
  });

  it("asks nothing while the custom dates are wrong", async () => {
    actions.generateSalesReport.mockResolvedValue(sales(0));
    render(<AdminReportsPage />);
    await screen.findByText("No orders in this period.");
    fireEvent.change(screen.getByLabelText("Period"), { target: { value: "custom" } });
    const calls = actions.generateSalesReport.mock.calls.length;
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2099-01-01" } });
    expect(screen.getByRole("alert").textContent).toContain("after the end date");
    expect(actions.generateSalesReport).toHaveBeenCalledTimes(calls);
  });

  it("customers: only those with orders, until the switch is off; the file follows it", async () => {
    actions.generateSalesReport.mockResolvedValue(sales(0));
    actions.generateCustomerReport.mockResolvedValue({
      success: true,
      data: {
        summary: {
          totalCustomers: 2,
          activeCustomers: 2,
          customersWithOrders: 1,
          totalRevenue: 100,
          guestOrders: 4,
          guestRevenue: 900,
        },
        customers: [customer("a", 1), customer("b", 0)],
      },
    });
    actions.downloadReportCsv.mockResolvedValue({
      success: true,
      data: { filename: "customers.csv", csv: "x" },
    });
    render(<AdminReportsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Customers" }));
    const table = await screen.findByRole("table");
    expect(within(table).queryByText("Name b")).toBeNull();
    expect(screen.getByText("4 orders without an account")).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(within(screen.getByRole("table")).getByText("Name b")).toBeTruthy();
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: /csv/i })));
    expect(actions.downloadReportCsv.mock.lastCall?.[0]).toMatchObject({
      type: "customers",
      onlyWithOrders: false,
    });
    expect(actions.downloadCsv).toHaveBeenCalledWith("customers.csv", "x");
  });

  it("says so when the file could not be made", async () => {
    actions.generateSalesReport.mockResolvedValue(sales(0));
    actions.downloadReportCsv.mockRejectedValue(new Error("offline"));
    render(<AdminReportsPage />);
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: /csv/i })));
    expect(actions.toastError).toHaveBeenCalled();
    expect(actions.downloadCsv).not.toHaveBeenCalled();
  });
});

describe("dashboard orders", () => {
  const row = { ...salesOrder(1), total: 100 };

  it("shows the latest without asking, then the matches with their count and sum", async () => {
    actions.getDashboardOrders.mockResolvedValue({
      success: true,
      data: { count: 12, total: 4500, orders: [{ ...row, id: "o2", customerName: "Late Payer" }] },
    });
    render(<DashboardOrders latest={[row]} />);
    expect(screen.getByText(/Buyer 1/)).toBeTruthy();
    expect(actions.getDashboardOrders).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Payment"), { target: { value: "uncollected" } });
    expect(await screen.findByText(/Late Payer/)).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("12 orders · Rs. 4,500");
    expect(screen.getByRole("link", { name: /see all of these/i }).getAttribute("href")).toBe(
      "/admin/orders?payment=uncollected",
    );
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByText(/Buyer 1/)).toBeTruthy();
  });

  it("never shows an answer to an older filter", async () => {
    let first!: (value: unknown) => void;
    actions.getDashboardOrders
      .mockReturnValueOnce(new Promise((resolve) => (first = resolve)))
      .mockResolvedValue({ success: true, data: { count: 0, total: 0, orders: [] } });
    render(<DashboardOrders latest={[]} />);
    fireEvent.change(screen.getByLabelText("Payment"), { target: { value: "collected" } });
    fireEvent.change(screen.getByLabelText("Payment"), { target: { value: "uncollected" } });
    expect(await screen.findByText("No orders match these filters.")).toBeTruthy();
    await act(async () =>
      first({
        success: true,
        data: { count: 9, total: 9, orders: [{ ...row, customerName: "Old" }] },
      }),
    );
    expect(screen.queryByText(/Old/)).toBeNull();
  });
});
