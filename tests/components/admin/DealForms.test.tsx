/**
 * Spec 058 F8: the deal forms share their date fields, the preview frame, the "preview is out of date" note and the
 * Cancel / Preview / Save row. The sale form, which used to carry its own copy of the campaign and date fields and of
 * the action row, is checked through what a person sees; the shared pieces on their own below it.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

const previewSaleMock = vi.fn();
const createSaleMock = vi.fn();
const updateSaleMock = vi.fn();

vi.mock("@/app/actions/adminDeals", () => ({
  previewSale: (...args: unknown[]) => previewSaleMock(...args),
  createSale: (...args: unknown[]) => createSaleMock(...args),
  updateSale: (...args: unknown[]) => updateSaleMock(...args),
}));
vi.mock("@/app/actions/brands", () => ({
  getAdminBrands: vi.fn(async () => ({ success: true, data: { brands: [] } })),
}));
vi.mock("@/app/actions/products", () => ({
  getCategoryTreeView: vi.fn(async () => ({ success: true, data: { categories: [] } })),
  getProductById: vi.fn(async () => ({ success: false })),
  searchProducts: vi.fn(async () => ({ success: true, data: { products: [] } })),
}));

import { SaleForm } from "@/components/admin/deals/SaleForm";
import { DealDateRange, PreviewFrame, StalePreviewNote } from "@/components/admin/deals/ui";
import type { AdminCampaign, AdminSale } from "@/types/deals";

const campaign = (over: Partial<AdminCampaign> = {}): AdminCampaign => ({
  id: "c1",
  name: "Back to school",
  slug: "back-to-school",
  title: null,
  intro: null,
  heroImage: null,
  heroColor: null,
  bannerText: null,
  showOnHomepage: false,
  seoTitle: null,
  seoDescription: null,
  startsAt: "2027-01-01T00:00:00.000Z",
  endsAt: "2027-02-01T00:00:00.000Z",
  isActive: true,
  archivedAt: null,
  saleCount: 0,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  ...over,
});

const sale = (over: Partial<AdminSale> = {}): AdminSale => ({
  id: "s1",
  name: "Winter sale",
  discountType: "PERCENTAGE",
  value: 10,
  targets: { categories: ["cat1"] },
  startsAt: "2027-01-10T05:00:00.000Z",
  endsAt: "2027-01-20T05:00:00.000Z",
  isActive: true,
  campaignId: null,
  archivedAt: null,
  affectedProductCount: 3,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  ...over,
});

const open = (props: { sale?: AdminSale | null; campaigns?: AdminCampaign[] } = {}) => {
  const onCancel = vi.fn();
  const onSaved = vi.fn();
  render(
    <SaleForm
      sale={props.sale ?? null}
      campaigns={
        props.campaigns ?? [campaign(), campaign({ id: "c2", name: "Old", isActive: false })]
      }
      onSaved={onSaved}
      onCancel={onCancel}
    />,
  );
  return { onCancel, onSaved };
};

beforeEach(() => {
  previewSaleMock.mockReset();
  createSaleMock.mockReset();
  updateSaleMock.mockReset();
});

describe("SaleForm: campaign and dates", () => {
  it("on its own: both dates are required and the hint says the sale needs an end date", () => {
    open();
    expect(screen.getByLabelText("Starts (Pakistan time) *")).toBeInTheDocument();
    expect(screen.getByLabelText("Ends (Pakistan time) *")).toBeInTheDocument();
    expect(
      screen.getByText("Optional. Without one, the sale runs alone and needs its own end date."),
    ).toBeInTheDocument();
  });

  it("lists the campaigns, marks an inactive one '(off)' and disables it", () => {
    open();
    const select = screen.getByLabelText("Campaign") as HTMLSelectElement;
    const options = within(select).getAllByRole("option");
    expect(options.map((o) => o.textContent)).toEqual([
      "No campaign",
      "Back to school",
      "Old (off)",
    ]);
    expect(options[2]).toBeDisabled();
  });

  it("keeps the saved sale's own inactive campaign selectable", () => {
    open({ sale: sale({ campaignId: "c2" }) });
    const options = within(screen.getByLabelText("Campaign")).getAllByRole("option");
    expect(options[2]).not.toBeDisabled();
  });

  it("choosing a campaign fills empty dates, makes the end optional and shows the window", async () => {
    const user = userEvent.setup();
    open();
    await user.selectOptions(screen.getByLabelText("Campaign"), "c1");
    expect((screen.getByLabelText("Starts (Pakistan time) *") as HTMLInputElement).value).toBe(
      "2027-01-01T05:00",
    );
    expect((screen.getByLabelText("Ends (Pakistan time)") as HTMLInputElement).value).toBe(
      "2027-02-01T05:00",
    );
    expect(screen.getByText(/^Must sit inside the campaign:/)).toBeInTheDocument();
    expect(screen.getByText("Leave empty to end with the campaign.")).toBeInTheDocument();
  });

  it("does not overwrite dates the admin already typed", async () => {
    const user = userEvent.setup();
    open();
    await user.type(screen.getByLabelText("Starts (Pakistan time) *"), "2027-03-05T09:30");
    await user.type(screen.getByLabelText("Ends (Pakistan time) *"), "2027-03-06T09:30");
    await user.selectOptions(screen.getByLabelText("Campaign"), "c1");
    expect((screen.getByLabelText("Starts (Pakistan time) *") as HTMLInputElement).value).toBe(
      "2027-03-05T09:30",
    );
    expect((screen.getByLabelText("Ends (Pakistan time)") as HTMLInputElement).value).toBe(
      "2027-03-06T09:30",
    );
  });

  it("going back to 'No campaign' makes the end required again", async () => {
    const user = userEvent.setup();
    open();
    await user.selectOptions(screen.getByLabelText("Campaign"), "c1");
    await user.selectOptions(screen.getByLabelText("Campaign"), "");
    expect(screen.getByLabelText("Ends (Pakistan time) *")).toBeInTheDocument();
  });
});

describe("SaleForm: the action row", () => {
  it("a new sale offers Cancel, Preview and Create, with Create waiting for a preview", () => {
    open();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Preview" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create sale" })).toBeDisabled();
    expect(screen.getByText("Preview the sale first to see what it changes.")).toBeInTheDocument();
  });

  it("an unchanged saved sale needs no preview and can be saved", () => {
    open({ sale: sale() });
    expect(screen.queryByRole("button", { name: "Preview" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeEnabled();
    expect(screen.queryByText(/Preview the sale first/)).not.toBeInTheDocument();
  });

  it("Cancel calls onCancel", async () => {
    const user = userEvent.setup();
    const { onCancel } = open();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalled();
  });

  it("changing a price rule of a saved sale asks for a preview again", async () => {
    const user = userEvent.setup();
    open({ sale: sale() });
    const percent = screen.getByLabelText(/Percent off/i);
    await user.clear(percent);
    await user.type(percent, "15");
    expect(screen.getByRole("button", { name: "Preview" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
  });

  it("after a preview: the button reads 'Preview again', and a later change shows the out-of-date note", async () => {
    const user = userEvent.setup();
    previewSaleMock.mockResolvedValue({
      success: true,
      data: {
        preview: {
          affectedProducts: [],
          skippedProducts: [],
          overlappingSales: [],
          warnings: [],
        },
      },
    });
    open({ sale: sale() });
    const percent = screen.getByLabelText(/Percent off/i);
    await user.clear(percent);
    await user.type(percent, "15");
    await user.click(screen.getByRole("button", { name: "Preview" }));
    await screen.findByText("This sale would not change the price of any product.");
    expect(screen.getByRole("button", { name: "Preview again" })).toBeInTheDocument();
    expect(screen.queryByText(/after this preview/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeEnabled();

    await user.clear(percent);
    await user.type(percent, "20");
    expect(
      screen.getByText("You changed the sale after this preview. Preview again before saving."),
    ).toHaveAttribute("role", "status");
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
  });
});

describe("shared deal pieces", () => {
  it("DealDateRange: ids, labels, hints and changes", async () => {
    const user = userEvent.setup();
    const Harness = () => {
      const [starts, setStarts] = useState("");
      const [ends, setEnds] = useState("");
      return (
        <DealDateRange
          idPrefix="demo"
          startsAt={starts}
          endsAt={ends}
          onStartsAt={setStarts}
          onEndsAt={setEnds}
          startLabel="Begins"
          endLabel="Finishes"
          endHint="Leave empty to run on"
        />
      );
    };
    render(<Harness />);
    const starts = screen.getByLabelText("Begins") as HTMLInputElement;
    const ends = screen.getByLabelText("Finishes") as HTMLInputElement;
    expect(starts).toHaveAttribute("id", "demo-starts");
    expect(starts).toHaveAttribute("type", "datetime-local");
    expect(ends).toHaveAttribute("id", "demo-ends");
    expect(screen.getByText("Leave empty to run on")).toBeInTheDocument();
    await user.type(starts, "2027-05-01T08:00");
    expect(starts.value).toBe("2027-05-01T08:00");
    expect(ends.value).toBe("");
  });

  it("PreviewFrame: a polite live region with its headline", () => {
    render(
      <PreviewFrame title="What it does">
        <p>Body</p>
      </PreviewFrame>,
    );
    const frame = screen.getByText("What it does").parentElement!;
    expect(frame).toHaveAttribute("aria-live", "polite");
    expect(within(frame).getByText("Body")).toBeInTheDocument();
  });

  it("StalePreviewNote: names what changed", () => {
    render(<StalePreviewNote what="kit" />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "You changed the kit after this preview. Preview again before saving.",
    );
  });
});
