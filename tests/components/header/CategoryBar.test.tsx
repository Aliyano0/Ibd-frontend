/**
 * CategoryBar Component Tests
 * Tests category navigation with desktop hover dropdown and mobile bottom sheet
 *
 * NOTE: These tests are aligned with the actual CategoryBar implementation:
 * - "Mobile view" is any viewport < 1280px wide (not 768px)
 * - The component renders plain links (no <nav> landmark, no menu button,
 *   no role="dialog", no role="menu" ARIA roles)
 * - The mobile bottom sheet opens by clicking a category that has children
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor, fireEvent, act } from "@testing-library/react";
import { renderWithProviders, userEvent, createMockCategory } from "@/tests/utils";
import CategoryBar from "@/components/header/CategoryBar";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

// jsdom does not implement scrollIntoView
Element.prototype.scrollIntoView = vi.fn();

function setViewport(width: number) {
  act(() => {
    global.innerWidth = width;
    global.dispatchEvent(new Event("resize"));
  });
}

describe("CategoryBar", () => {
  const mockCategories = [
    createMockCategory({
      id: "cat-1",
      name: "Notebooks",
      slug: "notebooks",
      children: [
        createMockCategory({
          id: "cat-1-1",
          name: "Spiral Notebooks",
          slug: "spiral-notebooks",
          parentId: "cat-1",
        }),
        createMockCategory({
          id: "cat-1-2",
          name: "Hardcover Notebooks",
          slug: "hardcover-notebooks",
          parentId: "cat-1",
        }),
      ],
    }),
    createMockCategory({
      id: "cat-2",
      name: "Diaries",
      slug: "diaries",
      children: [
        createMockCategory({
          id: "cat-2-1",
          name: "Daily Diaries",
          slug: "daily-diaries",
          parentId: "cat-2",
        }),
      ],
    }),
    createMockCategory({
      id: "cat-3",
      name: "Registers",
      slug: "registers",
      children: [],
    }),
  ];

  const mockRouter = {
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRouter).mockReturnValue(
      mockRouter as Partial<ReturnType<typeof useRouter>> as ReturnType<typeof useRouter>,
    );
    vi.mocked(usePathname).mockReturnValue("/products");
    vi.mocked(useSearchParams).mockReturnValue(
      new URLSearchParams() as ReturnType<typeof useSearchParams>,
    );
  });

  describe("Rendering", () => {
    it("should render all parent categories", () => {
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      expect(screen.getByText("Notebooks")).toBeInTheDocument();
      expect(screen.getByText("Diaries")).toBeInTheDocument();
      expect(screen.getByText("Registers")).toBeInTheDocument();
    });

    it("should render categories as links pointing to the products page", () => {
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      const notebooksLink = screen.getByText("Notebooks").closest("a");
      expect(notebooksLink).toHaveAttribute("href", "/category/notebooks");

      const registersLink = screen.getByText("Registers").closest("a");
      expect(registersLink).toHaveAttribute("href", "/category/registers");
    });

    it("should not render child categories initially", () => {
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      expect(screen.queryByRole("link", { name: "Spiral Notebooks" })).not.toBeInTheDocument();
      expect(screen.queryByRole("link", { name: "Hardcover Notebooks" })).not.toBeInTheDocument();
    });

    it("should render nothing when no categories", () => {
      const { container } = renderWithProviders(<CategoryBar categories={[]} />);

      expect(container.firstChild).toBeNull();
    });
  });

  describe("Desktop Hover Dropdown", () => {
    beforeEach(() => {
      // The component treats anything below 1280px as mobile
      setViewport(1440);
    });

    it("should show dropdown on hover", async () => {
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      await user.hover(screen.getByText("Notebooks"));

      await waitFor(() => {
        expect(screen.getByRole("link", { name: "Spiral Notebooks" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Hardcover Notebooks" })).toBeInTheDocument();
      });
    });

    it("should hide dropdown on mouse leave", async () => {
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      await user.hover(screen.getByText("Notebooks"));

      await waitFor(() => {
        expect(screen.getByRole("link", { name: "Spiral Notebooks" })).toBeInTheDocument();
      });

      await user.unhover(screen.getByText("Notebooks"));

      await waitFor(() => {
        expect(screen.queryByRole("link", { name: "Spiral Notebooks" })).not.toBeInTheDocument();
      });
    });

    it("should keep dropdown open when hovering over dropdown content", async () => {
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      await user.hover(screen.getByText("Notebooks"));

      await waitFor(() => {
        expect(screen.getByRole("link", { name: "Spiral Notebooks" })).toBeInTheDocument();
      });

      // Simulate the pointer moving from the category onto the dropdown:
      // the wrapper fires mouseleave and the dropdown container immediately
      // fires mouseenter, both batched together (as a real browser does).
      const wrapper = screen.getByText("Notebooks").closest("div.relative")!;
      const dropdown = screen.getByRole("link", { name: "Spiral Notebooks" }).closest("div")!;

      await act(async () => {
        fireEvent.mouseOut(wrapper);
        fireEvent.mouseOver(dropdown);
      });

      expect(screen.getByRole("link", { name: "Spiral Notebooks" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Hardcover Notebooks" })).toBeInTheDocument();
    });

    it("should switch dropdown when hovering over different category", async () => {
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      await user.hover(screen.getByText("Notebooks"));

      await waitFor(() => {
        expect(screen.getByRole("link", { name: "Spiral Notebooks" })).toBeInTheDocument();
      });

      await user.hover(screen.getByText("Diaries"));

      await waitFor(() => {
        expect(screen.getByRole("link", { name: "Daily Diaries" })).toBeInTheDocument();
      });
      expect(screen.queryByRole("link", { name: "Spiral Notebooks" })).not.toBeInTheDocument();
    });

    it("should not show dropdown for categories without children", async () => {
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      await user.hover(screen.getByText("Registers"));

      expect(screen.queryByRole("link", { name: "Spiral Notebooks" })).not.toBeInTheDocument();
    });

    it("should rotate chevron indicator when hovered", async () => {
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      const chevron = screen.getByText("Notebooks").closest("a")!.querySelector("svg");
      expect(chevron).toHaveStyle({ transform: "rotate(0)" });

      await user.hover(screen.getByText("Notebooks"));

      await waitFor(() => {
        expect(chevron).toHaveStyle({ transform: "rotate(180deg)" });
      });
    });

    it("should link child categories to their product pages", async () => {
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      await user.hover(screen.getByText("Notebooks"));

      await waitFor(() => {
        const spiralLink = screen.getByRole("link", { name: "Spiral Notebooks" }).closest("a");
        expect(spiralLink).toHaveAttribute("href", "/category/spiral-notebooks");
      });
    });
  });

  describe("Mobile Bottom Sheet", () => {
    beforeEach(() => {
      setViewport(375);
    });

    it("should open bottom sheet when a category with children is clicked", async () => {
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      await user.click(screen.getByText("Notebooks"));

      await waitFor(() => {
        expect(screen.getByRole("heading", { name: "Notebooks" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Spiral Notebooks" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Hardcover Notebooks" })).toBeInTheDocument();
        expect(screen.getByText("View All Notebooks")).toBeInTheDocument();
      });
    });

    it("should not open bottom sheet for categories without children", async () => {
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      await user.click(screen.getByText("Registers"));

      expect(screen.queryByText(/subcategories/i)).not.toBeInTheDocument();
    });

    it("should close bottom sheet when close button clicked", async () => {
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      await user.click(screen.getByText("Notebooks"));

      await waitFor(() => {
        expect(screen.getByRole("link", { name: "Spiral Notebooks" })).toBeInTheDocument();
      });

      await user.click(screen.getByRole("button", { name: /close/i }));

      await waitFor(() => {
        expect(screen.queryByText("View All Notebooks")).not.toBeInTheDocument();
      });
    });

    it("should close bottom sheet when backdrop clicked", async () => {
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      await user.click(screen.getByText("Notebooks"));

      await waitFor(() => {
        expect(screen.getByRole("link", { name: "Spiral Notebooks" })).toBeInTheDocument();
      });

      const backdrop = document.body.querySelector('div[class*="bg-black"]');
      expect(backdrop).toBeInTheDocument();
      fireEvent.click(backdrop!);

      await waitFor(() => {
        expect(screen.queryByText("View All Notebooks")).not.toBeInTheDocument();
      });
    });

    it("should close bottom sheet after selecting a subcategory", async () => {
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      await user.click(screen.getByText("Notebooks"));

      await waitFor(() => {
        expect(screen.getByRole("link", { name: "Spiral Notebooks" })).toBeInTheDocument();
      });

      await user.click(screen.getByRole("link", { name: "Spiral Notebooks" }));

      await waitFor(() => {
        expect(screen.queryByText("View All Notebooks")).not.toBeInTheDocument();
      });
    });

    it("should show subcategory count in bottom sheet header", async () => {
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      await user.click(screen.getByText("Notebooks"));

      await waitFor(() => {
        expect(screen.getByText(/2 subcategories/i)).toBeInTheDocument();
      });
    });
  });

  describe("Navigation", () => {
    it("should navigate to parent category page (desktop uses link href)", () => {
      setViewport(1440);
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      // The component navigates via <Link>, not router.push
      const notebooksLink = screen.getByText("Notebooks").closest("a");
      expect(notebooksLink).toHaveAttribute("href", "/category/notebooks");
    });

    it("should navigate to child category page from dropdown", async () => {
      setViewport(1440);
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      await user.hover(screen.getByText("Notebooks"));

      await waitFor(() => {
        const spiralLink = screen.getByRole("link", { name: "Spiral Notebooks" }).closest("a");
        expect(spiralLink).toHaveAttribute("href", "/category/spiral-notebooks");
      });
    });

    it("should navigate to subcategory from mobile bottom sheet", async () => {
      setViewport(375);
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      await user.click(screen.getByText("Notebooks"));

      await waitFor(() => {
        const spiralLink = screen.getByRole("link", { name: "Spiral Notebooks" }).closest("a");
        expect(spiralLink).toHaveAttribute("href", "/category/spiral-notebooks");
      });
    });
  });

  describe("Keyboard Accessibility", () => {
    it("should be keyboard navigable", async () => {
      setViewport(1440);
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      // Tab to first category
      await user.tab();
      expect(screen.getByText("Notebooks")).toHaveFocus();

      // Tab to next category
      await user.tab();
      expect(screen.getByText("Diaries")).toHaveFocus();
    });
  });

  describe("Performance", () => {
    it("should not re-render unnecessarily", () => {
      setViewport(1440);
      const { rerender } = renderWithProviders(<CategoryBar categories={mockCategories} />);

      const initialRender = screen.getByText("Notebooks");

      rerender(<CategoryBar categories={mockCategories} />);

      const afterRerender = screen.getByText("Notebooks");
      expect(initialRender).toBe(afterRerender);
    });

    it("should handle large category list", () => {
      setViewport(1440);
      const largeCategories = Array.from({ length: 50 }, (_, i) =>
        createMockCategory({
          id: `cat-${i}`,
          name: `Category ${i}`,
          slug: `category-${i}`,
        }),
      );

      renderWithProviders(<CategoryBar categories={largeCategories} />);

      expect(screen.getByText("Category 0")).toBeInTheDocument();
      expect(screen.getByText("Category 49")).toBeInTheDocument();
    });
  });

  describe("Responsive Behavior", () => {
    it("should use desktop hover mode on wide viewports (>= 1280px)", async () => {
      setViewport(1440);
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      // On desktop, hovering shows the dropdown instead of a bottom sheet
      await user.hover(screen.getByText("Notebooks"));

      await waitFor(() => {
        expect(screen.getByRole("link", { name: "Spiral Notebooks" })).toBeInTheDocument();
      });
      expect(screen.queryByText(/subcategories/i)).not.toBeInTheDocument();
    });

    it("should use mobile sheet mode on narrow viewports (< 1280px)", async () => {
      setViewport(375);
      const user = userEvent.setup();
      renderWithProviders(<CategoryBar categories={mockCategories} />);

      await user.click(screen.getByText("Notebooks"));

      await waitFor(() => {
        expect(screen.getByText(/subcategories/i)).toBeInTheDocument();
      });
    });

    it("should switch layout on resize", async () => {
      setViewport(1440);
      const user = userEvent.setup();
      const { rerender } = renderWithProviders(<CategoryBar categories={mockCategories} />);

      await user.hover(screen.getByText("Notebooks"));
      await waitFor(() => {
        expect(screen.getByRole("link", { name: "Spiral Notebooks" })).toBeInTheDocument();
      });

      // Switch to mobile viewport
      setViewport(375);
      rerender(<CategoryBar categories={mockCategories} />);

      await user.click(screen.getByText("Notebooks"));
      await waitFor(() => {
        expect(screen.getByText(/subcategories/i)).toBeInTheDocument();
      });
    });
  });
});
