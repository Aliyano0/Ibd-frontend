/** The header search says it is searching until the answer for the typed text has arrived (spec 055 follow-up). */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import SearchModal from "@/components/header/SearchModal";
import { getProducts } from "@/app/actions/products";
import { createMockProduct } from "@/tests/utils";

vi.mock("@/app/actions/products", () => ({ getProducts: vi.fn() }));

const found = (name: string) =>
  ({
    success: true,
    message: "ok",
    data: {
      products: [createMockProduct({ name, categories: [{ category: { name: "Pens" } }] })],
    },
  }) as never;
const nothing = { success: true, message: "ok", data: { products: [] } } as never;

/** Each search waits until the test answers it. */
const answers: Array<(value: never) => void> = [];

const open = () => {
  render(<SearchModal onClose={vi.fn()} categories={[]} />);
  return screen.getByRole("textbox");
};
const type = async (box: HTMLElement, value: string, searches: number) => {
  fireEvent.change(box, { target: { value } });
  await waitFor(() => expect(getProducts).toHaveBeenCalledTimes(searches));
};
const answer = (index: number, value: never) => act(async () => answers[index](value));

beforeEach(() => {
  answers.length = 0;
  vi.mocked(getProducts)
    .mockReset()
    .mockImplementation(() => new Promise((resolve) => answers.push(resolve)));
});

describe("header search", () => {
  it("shows that it is searching, and says 'no results' only after an empty answer", async () => {
    const box = open();
    fireEvent.change(box, { target: { value: "zzz" } });
    expect(screen.getByRole("status").textContent).toMatch(/searching/i);
    expect(screen.queryByText(/no results found/i)).toBeNull();

    await type(box, "zzz", 1);
    await answer(0, nothing);
    expect(screen.getByText(/no results found/i)).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("does not label earlier results with newer text", async () => {
    const box = open();
    await type(box, "pen", 1);
    await answer(0, found("Gel Pen"));
    expect(screen.getByText(/1 result for/i)).toBeTruthy();

    fireEvent.change(box, { target: { value: "pencil" } });
    expect(screen.queryByText(/1 result for/i)).toBeNull();
    expect(screen.getByRole("status").textContent).toMatch(/searching/i);
  });

  it("ignores an answer that arrives after a newer one", async () => {
    const box = open();
    await type(box, "pen", 1);
    await type(box, "ink", 2);
    await answer(1, found("Blue Ink"));
    await answer(0, found("Gel Pen"));
    expect(screen.getByText("Blue Ink")).toBeTruthy();
    expect(screen.queryByText("Gel Pen")).toBeNull();
  });

  it("stops searching when the request fails", async () => {
    vi.mocked(getProducts)
      .mockReset()
      .mockResolvedValue({ success: false, message: "x" } as never);
    const box = open();
    fireEvent.change(box, { target: { value: "pen" } });
    await screen.findByText(/no results found/i);
  });
});
