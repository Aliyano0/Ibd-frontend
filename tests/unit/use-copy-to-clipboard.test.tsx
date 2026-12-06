/**
 * Spec 058 F5: the shared "Copy … Copied!" behaviour.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";

const setClipboard = (value: unknown) =>
  Object.defineProperty(navigator, "clipboard", { value, configurable: true });

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  setClipboard(undefined);
});

describe("useCopyToClipboard", () => {
  it("copies the text, says so for two seconds, then goes back", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    const { result } = renderHook(() => useCopyToClipboard());
    expect(result.current.copied).toBe(false);

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.copy("ORDER-1");
    });
    expect(ok).toBe(true);
    expect(writeText).toHaveBeenCalledWith("ORDER-1");
    expect(result.current.copied).toBe(true);

    act(() => vi.advanceTimersByTime(1999));
    expect(result.current.copied).toBe(true);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.copied).toBe(false);
  });

  it("calls onSuccess after a copy and not onError", async () => {
    setClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
    const onSuccess = vi.fn();
    const onError = vi.fn();
    const { result } = renderHook(() => useCopyToClipboard());
    await act(async () => {
      await result.current.copy("x", { onSuccess, onError });
    });
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
  });

  it("with no clipboard at all, calls onError, resolves false and does not say Copied", async () => {
    setClipboard(undefined);
    const onError = vi.fn();
    const { result } = renderHook(() => useCopyToClipboard());
    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.copy("x", { onError });
    });
    expect(ok).toBe(false);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(result.current.copied).toBe(false);
  });

  it("when the browser refuses, the same", async () => {
    setClipboard({ writeText: vi.fn().mockRejectedValue(new DOMException("denied")) });
    const onSuccess = vi.fn();
    const onError = vi.fn();
    const { result } = renderHook(() => useCopyToClipboard());
    await act(async () => {
      await result.current.copy("x", { onSuccess, onError });
    });
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onSuccess).not.toHaveBeenCalled();
    expect(result.current.copied).toBe(false);
  });

  it("works without any handlers (silent)", async () => {
    setClipboard(undefined);
    const { result } = renderHook(() => useCopyToClipboard());
    await act(async () => {
      await expect(result.current.copy("x")).resolves.toBe(false);
    });
  });

  it("a second copy while it still says Copied! starts the two seconds again", async () => {
    setClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
    const { result } = renderHook(() => useCopyToClipboard());
    await act(async () => {
      await result.current.copy("a");
    });
    act(() => vi.advanceTimersByTime(1500));
    await act(async () => {
      await result.current.copy("b");
    });
    act(() => vi.advanceTimersByTime(1500));
    expect(result.current.copied).toBe(true);
    act(() => vi.advanceTimersByTime(500));
    expect(result.current.copied).toBe(false);
  });

  it("uses a hidden text box when asked and the page has no clipboard", async () => {
    setClipboard(undefined);
    const exec = vi.fn().mockReturnValue(true);
    (document as unknown as { execCommand: unknown }).execCommand = exec;
    const { result } = renderHook(() => useCopyToClipboard());
    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.copy("0123456789", { fallback: true });
    });
    expect(ok).toBe(true);
    expect(exec).toHaveBeenCalledWith("copy");
    expect(document.querySelector("textarea")).toBeNull();
    expect(result.current.copied).toBe(true);
  });

  it("without the fallback flag, a page with no clipboard is an error", async () => {
    setClipboard(undefined);
    const onError = vi.fn();
    const { result } = renderHook(() => useCopyToClipboard());
    await act(async () => {
      await result.current.copy("x", { onError });
    });
    expect(onError).toHaveBeenCalled();
  });

  it("uses the clipboard rather than the fallback when there is one", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    const exec = vi.fn();
    (document as unknown as { execCommand: unknown }).execCommand = exec;
    const { result } = renderHook(() => useCopyToClipboard());
    await act(async () => {
      await result.current.copy("x", { fallback: true });
    });
    expect(writeText).toHaveBeenCalledWith("x");
    expect(exec).not.toHaveBeenCalled();
  });

  it("does not touch state after it is gone", async () => {
    setClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
    const { result, unmount } = renderHook(() => useCopyToClipboard());
    await act(async () => {
      await result.current.copy("x");
    });
    unmount();
    expect(() => vi.advanceTimersByTime(3000)).not.toThrow();
  });

  it("reset goes back to Copy at once and cancels the timer", async () => {
    setClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
    const { result } = renderHook(() => useCopyToClipboard());
    await act(async () => {
      await result.current.copy("x");
    });
    act(() => result.current.reset());
    expect(result.current.copied).toBe(false);
  });

  it("waits as long as asked", async () => {
    setClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
    const { result } = renderHook(() => useCopyToClipboard(500));
    await act(async () => {
      await result.current.copy("x");
    });
    act(() => vi.advanceTimersByTime(500));
    expect(result.current.copied).toBe(false);
  });
});
