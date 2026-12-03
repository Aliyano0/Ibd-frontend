/** The product picture grid on the admin edit screen. Dragging is checked in a browser; jsdom cannot lay it out. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithProviders, userEvent } from "@/tests/utils";
import VisualImageGrid from "@/components/admin/VisualImageGrid";

const images = [
  { id: "i1", url: "https://example.com/front.jpg", altText: "Front", isPrimary: true },
  { id: "i2", url: "https://example.com/back.jpg", altText: "Back" },
];
const draw = (props: Partial<Parameters<typeof VisualImageGrid>[0]> = {}) => {
  const handlers = {
    onImagesChange: vi.fn(),
    onUpload: vi.fn(async () => {}),
    onDelete: vi.fn(async () => {}),
  };
  const view = renderWithProviders(<VisualImageGrid images={images} {...handlers} {...props} />);
  const input = view.container.querySelector("input[type=file]") as HTMLInputElement;
  return { ...handlers, input };
};
const file = (name: string) => new File(["x"], name, { type: "image/png" });

afterEach(() => vi.unstubAllGlobals());

describe("VisualImageGrid", () => {
  it("shows the pictures with a drag handle each, or says there are none", () => {
    draw();
    expect(screen.getByAltText("Front")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Drag to reorder" })).toHaveLength(2);
    expect(screen.getByText("2 / 10 images")).toBeTruthy();
  });

  it("says when there are no pictures", () => {
    draw({ images: [] });
    expect(screen.getByText("No images yet")).toBeTruthy();
  });

  it("uploads chosen files, but not more than there is room for", async () => {
    const alert = vi.fn();
    vi.stubGlobal("alert", alert);
    const { input, onUpload } = draw({ maxImages: 3 });

    fireEvent.change(input, { target: { files: [file("a.png"), file("b.png")] } });
    expect(alert).toHaveBeenCalledWith("You can only upload 1 more image(s)");
    expect(onUpload).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { files: [file("a.png")] } });
    await waitFor(() => expect(onUpload).toHaveBeenCalledTimes(1));
  });

  it("deletes a picture only after confirming", async () => {
    const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValue(true);
    vi.stubGlobal("confirm", confirm);
    const { onDelete } = draw();
    const remove = screen.getAllByRole("button", { name: "Delete image" })[1];

    await userEvent.click(remove);
    expect(onDelete).not.toHaveBeenCalled();
    await userEvent.click(remove);
    expect(onDelete).toHaveBeenCalledWith("i2");
  });
});
