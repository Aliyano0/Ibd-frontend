/**
 * Spec 058 F7: the two admin category trees (inline edit and reorder) share one state hook and a few parts.
 * These cases describe what both do through their public props, so they hold before and after the move.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CategoryTreeWithInlineEdit from "@/components/admin/CategoryTreeWithInlineEdit";
import CategoryTreeWithDragDrop from "@/components/admin/CategoryTreeWithDragDrop";
import type { Category } from "@/types/api";

const category = (id: string, name: string, extra: Partial<Category> = {}, children?: Category[]) =>
  ({
    id,
    name,
    slug: id,
    parentId: null,
    isActive: true,
    displayOrder: 0,
    ...extra,
    ...(children ? { children } : {}),
  }) as Category;

const tree = () => [
  category("books", "Books", {}, [
    category("novels", "Novels", { parentId: "books" }),
    category("poetry", "Poetry", { parentId: "books", isActive: false }),
  ]),
  category("pens", "Pens"),
];

type Props = {
  categories: Category[];
  onUpdate: (id: string, name: string) => Promise<void>;
  onDelete: (id: string) => void;
  loading?: boolean;
};

const trees = [
  ["inline edit", (props: Props) => <CategoryTreeWithInlineEdit {...props} />],
  [
    "reorder",
    (props: Props) => <CategoryTreeWithDragDrop {...props} onReorder={vi.fn(async () => {})} />,
  ],
] as const;

describe.each(trees)("category tree: %s", (_name, renderTree) => {
  const onUpdate = vi.fn<(id: string, name: string) => Promise<void>>(async () => {});
  const onDelete = vi.fn();
  const open = (extra: Partial<Props> = {}) =>
    render(renderTree({ categories: tree(), onUpdate, onDelete, ...extra }));

  beforeEach(() => {
    onUpdate.mockClear();
    onDelete.mockClear();
  });

  it("shows the top level, and the children only after the parent is opened", async () => {
    const user = userEvent.setup();
    open();
    expect(screen.getByText("Books")).toBeInTheDocument();
    expect(screen.getByText("Pens")).toBeInTheDocument();
    expect(screen.queryByText("Novels")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Expand" }));
    expect(screen.getByText("Novels")).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Collapse" }));
    expect(screen.queryByText("Novels")).not.toBeInTheDocument();
  });

  it("offers an expand button only to a category that has children, and counts them", () => {
    open();
    expect(screen.getAllByRole("button", { name: /^(Expand|Collapse)$/ })).toHaveLength(1);
    expect(screen.getByText("(2 items)")).toBeInTheDocument();
  });

  it("starts a rename with the name typed in, focused and selected", async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole("button", { name: "Pens" }));
    const input = screen.getByPlaceholderText("Category name") as HTMLInputElement;
    expect(input).toHaveValue("Pens");
    expect(input).toHaveFocus();
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 4]);
  });

  it("saves the trimmed name with Enter, and closes the editor", async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole("button", { name: "Pens" }));
    await user.clear(screen.getByPlaceholderText("Category name"));
    await user.type(screen.getByPlaceholderText("Category name"), "  Fine Pens  {Enter}");
    await waitFor(() => expect(onUpdate).toHaveBeenCalledWith("pens", "Fine Pens"));
    await waitFor(() =>
      expect(screen.queryByPlaceholderText("Category name")).not.toBeInTheDocument(),
    );
  });

  it("saves with the check button", async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole("button", { name: "Pens" }));
    await user.type(screen.getByPlaceholderText("Category name"), "x");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onUpdate).toHaveBeenCalledWith("pens", "Pensx"));
  });

  it("will not save a blank name", async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole("button", { name: "Pens" }));
    await user.clear(screen.getByPlaceholderText("Category name"));
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    await user.keyboard("{Enter}");
    expect(onUpdate).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText("Category name")).toBeInTheDocument();
  });

  it("cancels with Escape and with the cross, without saving", async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole("button", { name: "Pens" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByPlaceholderText("Category name")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Pens" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByPlaceholderText("Category name")).not.toBeInTheDocument();
    expect(onUpdate).not.toHaveBeenCalled();
  });

  describe("when the save fails", () => {
    let errorSpy: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    });
    afterEach(() => errorSpy.mockRestore());

    it("keeps the editor open with what was typed, and logs the failure", async () => {
      const user = userEvent.setup();
      onUpdate.mockRejectedValueOnce(new Error("name taken"));
      open();
      await user.click(screen.getByRole("button", { name: "Pens" }));
      await user.type(screen.getByPlaceholderText("Category name"), "!{Enter}");
      await waitFor(() => expect(errorSpy).toHaveBeenCalled());
      expect(screen.getByPlaceholderText("Category name")).toHaveValue("Pens!");
      expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
    });
  });

  it("ignores a second Enter while the first save is still running", async () => {
    const user = userEvent.setup();
    let finish: () => void = () => {};
    onUpdate.mockImplementationOnce(() => new Promise<void>((resolve) => (finish = resolve)));
    open();
    await user.click(screen.getByRole("button", { name: "Pens" }));
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByPlaceholderText("Category name")).toBeDisabled());
    // the field is disabled while saving; a second request must not start
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    expect(onUpdate).toHaveBeenCalledTimes(1);
    finish();
    await waitFor(() =>
      expect(screen.queryByPlaceholderText("Category name")).not.toBeInTheDocument(),
    );
  });

  it("deletes through the delete button of its own row", async () => {
    const user = userEvent.setup();
    open();
    const row = screen.getByRole("button", { name: "Pens" }).closest("div.group")!;
    await user.click(within(row as HTMLElement).getByRole("button", { name: "Delete category" }));
    expect(onDelete).toHaveBeenCalledWith("pens");
  });

  it("hides the row buttons while a row is being renamed", async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole("button", { name: "Pens" }));
    expect(screen.getAllByRole("button", { name: "Delete category" })).toHaveLength(1); // Books only
  });

  it("shows the loading placeholder, and the empty message", () => {
    const loading = open({ loading: true });
    expect(screen.getByRole("status")).toHaveTextContent("Loading categories");
    loading.unmount();
    open({ categories: [] });
    expect(screen.getByText("No categories yet")).toBeInTheDocument();
    expect(screen.getByText("Create your first category to get started")).toBeInTheDocument();
  });
});

describe("what differs between the trees", () => {
  it("only the reorder tree has drag handles", () => {
    const base = { categories: tree(), onUpdate: vi.fn(async () => {}), onDelete: vi.fn() };
    const inline = render(<CategoryTreeWithInlineEdit {...base} />);
    expect(screen.queryAllByRole("button", { name: "Drag to reorder" })).toHaveLength(0);
    inline.unmount();
    render(<CategoryTreeWithDragDrop {...base} onReorder={vi.fn(async () => {})} />);
    expect(screen.getAllByRole("button", { name: "Drag to reorder" })).toHaveLength(2);
  });

  it("only the inline tree has the photo button, and it sends the category", async () => {
    const user = userEvent.setup();
    const onEditPhoto = vi.fn();
    render(
      <CategoryTreeWithInlineEdit
        categories={tree()}
        onUpdate={vi.fn(async () => {})}
        onDelete={vi.fn()}
        onEditPhoto={onEditPhoto}
      />,
    );
    await user.click(screen.getAllByRole("button", { name: "Add category photo" })[1]!);
    expect(onEditPhoto).toHaveBeenCalledWith(expect.objectContaining({ id: "pens" }));
  });
});
