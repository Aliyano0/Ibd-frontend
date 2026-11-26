import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  AdminCardListSkeleton,
  AdminTableSkeleton,
  CataloguePageSkeleton,
  DetailPageSkeleton,
  ProductGridSkeleton,
  Skeleton,
  SkeletonRegion,
  SkeletonText,
} from "@/components/ui/skeleton";

describe("Skeleton", () => {
  it("is decorative: hidden from assistive tech, pulses, and stops for reduced motion", () => {
    const { container } = render(<Skeleton className="h-4 w-10" />);
    const block = container.firstElementChild!;
    expect(block).toHaveAttribute("aria-hidden", "true");
    expect(block.className).toContain("animate-pulse");
    expect(block.className).toContain("motion-reduce:animate-none");
    expect(block.className).toContain("h-4 w-10");
  });

  it("uses a translucent tone on the navy banner", () => {
    const { container } = render(<Skeleton tone="dark" />);
    expect(container.firstElementChild!.className).toContain("bg-white/20");
  });
});

describe("SkeletonRegion", () => {
  it("is one busy status region with a single spoken label", () => {
    render(
      <SkeletonRegion label="Loading orders">
        <Skeleton />
        <Skeleton />
      </SkeletonRegion>,
    );
    const region = screen.getByRole("status");
    expect(region).toHaveAttribute("aria-busy", "true");
    expect(region).toHaveTextContent("Loading orders…");
    expect(screen.getAllByRole("status")).toHaveLength(1);
  });
});

describe("composites", () => {
  it("SkeletonText draws the requested lines, the last one shorter", () => {
    const { container } = render(<SkeletonText lines={3} />);
    const bars = container.querySelectorAll("div[aria-hidden=true].animate-pulse");
    expect(bars).toHaveLength(3);
    expect(bars[2].className).toContain("w-2/3");
    expect(bars[0].className).toContain("w-full");
  });

  it("ProductGridSkeleton draws `count` cards in the catalogue's two-column phone grid", () => {
    const { container } = render(<ProductGridSkeleton count={4} />);
    const grid = container.firstElementChild!;
    expect(grid.className).toContain("grid-cols-2");
    expect(grid.children).toHaveLength(4);
  });

  it("AdminTableSkeleton draws rows x columns cells under one region", () => {
    render(<AdminTableSkeleton rows={3} columns={4} label="Loading users" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading users…");
    expect(
      screen.getByRole("status").querySelectorAll("div[aria-hidden=true].animate-pulse"),
    ).toHaveLength(12);
  });

  it("AdminCardListSkeleton draws one card per row", () => {
    render(<AdminCardListSkeleton rows={3} label="Loading orders" />);
    expect(screen.getByRole("status").children.length).toBe(1 + 3); // sr-only label + 3 cards
  });

  it("composites never nest a status region inside another", () => {
    const { container } = render(
      <>
        <CataloguePageSkeleton />
        <DetailPageSkeleton label="Loading product" />
      </>,
    );
    const regions = [...container.querySelectorAll("[role=status]")];
    expect(regions).toHaveLength(2);
    expect(regions.some((r) => r.parentElement?.closest("[role=status]"))).toBe(false);
  });
});
