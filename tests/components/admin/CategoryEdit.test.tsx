/** Spec 069 P6: an existing category's description can be written in the admin area */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({ getCategoryTreeView: vi.fn(), updateCategory: vi.fn() }));
vi.mock("@/app/actions/categories", () => actions);

import AdminCategoriesPage from "@/app/admin/categories/page";

const child = { id: "s", name: "Spiral", slug: "s", isActive: true, description: "Old line." };
const parent = { id: "n", name: "Notebooks", slug: "n", isActive: true, children: [child] };

beforeEach(() => {
  actions.getCategoryTreeView.mockResolvedValue({
    success: true,
    data: { categories: [parent] },
  });
  actions.updateCategory.mockReset().mockResolvedValue({ success: true });
});

const openChild = async () => {
  const user = userEvent.setup();
  render(<AdminCategoriesPage />);
  await user.click(await screen.findByRole("button", { name: "Expand" }));
  await user.click(screen.getAllByRole("button", { name: "Edit category" })[1]);
  return user;
};

it("saves a new description, counts its words, and keeps the tree open", async () => {
  const user = await openChild();
  const box = screen.getByLabelText("Description");
  expect(box).toHaveValue("Old line.");
  expect(screen.getByText(/^2 words\./)).toBeInTheDocument();

  await user.clear(box);
  await user.type(box, "  Easy to open  ");
  expect(screen.getByText(/^3 words\./)).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Save" }));

  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(actions.updateCategory).toHaveBeenCalledWith("s", {
    name: "Spiral",
    description: "Easy to open",
  });
  expect(screen.getByRole("button", { name: "Spiral" })).toBeInTheDocument();
});

it("keeps the text when saving fails, and Escape closes without saving", async () => {
  actions.updateCategory.mockResolvedValue({ success: false, message: "No" });
  const user = await openChild();
  await user.type(screen.getByLabelText("Description"), " More");
  await user.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());
  expect(screen.getByLabelText("Description")).toHaveValue("Old line. More");

  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(actions.updateCategory).toHaveBeenCalledTimes(1);
});
