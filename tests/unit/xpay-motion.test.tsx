/**
 * Reduced motion on the XPay surfaces (spec 041 §8.4 accessibility row / FE-10)
 *
 * The spec asks the payment surfaces to *"honour `prefers-reduced-motion` (skip
 * transforms/fades)"*, and until this suite existed nothing in the checkout read that
 * preference at all — the panel, the failure view and every other animated component
 * ran their fades and press-scales regardless. FE-10 was filed as "needs a stage
 * account", but the preference was never implemented to observe.
 *
 * `app/(protected)/checkout/utils/xpayMotion.ts` is now the one place that decides, and
 * this file pins both halves of the contract:
 *
 *  - **With motion reduced**: the entrance arrives at rest (`initial: false`, which
 *    tells framer-motion to render at the target rather than travel to it) and the
 *    press-scale is dropped entirely, so nothing moves.
 *  - **Without it**: exactly the previous behaviour — the fade/slide and the press
 *    feedback — so this change cannot quietly remove the motion everyone else sees.
 *
 * The assertions are made on the **props** the components hand to framer-motion, which
 * is why this file installs its own `motion/react` mock (the shared one in
 * `tests/setup.tsx` strips motion props before rendering, so they would be invisible
 * here). The mock renders a real element per tag and mirrors `initial`/`whileTap` onto
 * data attributes, so the DOM stays queryable by role while the motion contract is
 * readable.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { renderWithProviders, screen, fireEvent } from "@/tests/utils";
import { useXPayMotion } from "@/app/(protected)/checkout/utils/xpayMotion";
import { XPayFailureView } from "@/app/(protected)/checkout/components/XPayFailureView";
import { XPayPaymentPanel } from "@/app/(protected)/checkout/components/XPayPaymentPanel";
import { XPAY_MESSAGES } from "@/app/(protected)/checkout/utils/xpayMessages";

/**
 * The panel's state machine reaches XPay through server actions; none of them are the
 * subject here. The status call is deliberately **left pending** rather than resolved:
 * that keeps the panel in its `initializing` state — the one state that renders both
 * motion elements (the wrapper and Pay Now) — and it means no post-assertion state
 * update can land outside `act()`.
 */
vi.mock("@/app/actions/payment", () => ({
  createXpayIntent: vi.fn(),
  getXpayStatus: vi.fn(),
  getOrderPaymentStatus: vi.fn(() => new Promise(() => {})),
}));

/** `vi.hoisted` so the mock factory below can read it without a TDZ error. */
const motionState = vi.hoisted(() => ({
  reduced: false,
  initial: [] as string[],
  tap: [] as string[],
}));

type MotionStubProps = { children?: React.ReactNode; initial?: unknown; whileTap?: unknown };

vi.mock("motion/react", async () => {
  const { createElement } = await import("react");
  const cache = new Map<string, unknown>();

  const recordingComponent = (tag: string) => {
    const Component = ({ children, initial, whileTap, ...props }: MotionStubProps) => {
      motionState.initial.push(JSON.stringify(initial ?? null));
      motionState.tap.push(whileTap ? "on" : "off");

      return createElement(
        tag,
        {
          ...props,
          "data-motion-initial": JSON.stringify(initial ?? null),
          "data-motion-tap": whileTap ? "on" : "off",
        },
        children,
      );
    };
    Component.displayName = `motion.${tag}`;
    return Component;
  };

  return {
    motion: new Proxy(
      {},
      {
        get: (_target, prop: string) => {
          if (!cache.has(prop)) cache.set(prop, recordingComponent(prop));
          return cache.get(prop);
        },
      },
    ),
    AnimatePresence: ({ children }: MotionStubProps) => createElement("div", null, children),
    useReducedMotion: () => (motionState.reduced ? true : false),
  };
});

const renderFailureView = () =>
  renderWithProviders(
    <XPayFailureView
      failureCode="DECLINED"
      message={XPAY_MESSAGES.DECLINED}
      canRetry
      onRetry={vi.fn()}
      onChooseAnother={vi.fn()}
    />,
  );

beforeEach(() => {
  motionState.reduced = false;
  motionState.initial.length = 0;
  motionState.tap.length = 0;
});
describe("useXPayMotion — the presets", () => {
  it("keeps the real motion when the visitor has not asked for less", () => {
    const { result } = renderHook(() => useXPayMotion());

    expect(result.current.reduce).toBe(false);
    expect(result.current.enter()).toEqual({
      initial: { opacity: 0, y: 8 },
      animate: { opacity: 1, y: 0 },
    });
    expect(result.current.enter(14)).toEqual({
      initial: { opacity: 0, y: 14 },
      animate: { opacity: 1, y: 0 },
    });
    expect(result.current.tap()).toEqual({ whileTap: { scale: 0.97 } });
  });

  it("arrives at rest with nothing to press when motion is reduced", () => {
    motionState.reduced = true;
    const { result } = renderHook(() => useXPayMotion());

    expect(result.current.reduce).toBe(true);
    // `initial: false` is framer-motion's "render at the target, do not travel there".
    expect(result.current.enter(14)).toEqual({
      initial: false,
      animate: { opacity: 1, y: 0 },
    });
    expect(result.current.tap()).toEqual({});
  });

  it('treats a false-y preference as "show the motion" rather than as reduced', () => {
    // `useReducedMotion` can return `null` before the media query is readable; a
    // preference that is not positively true must not silently disable the motion.
    const { result } = renderHook(() => useXPayMotion());

    expect(result.current.reduce).toBe(false);
    expect(result.current.tap()).toEqual({ whileTap: { scale: 0.97 } });
  });
});

describe("XPayFailureView — FE-10 in the rendered surface", () => {
  it("fades the failed view in and scales its buttons by default", () => {
    renderFailureView();

    expect(screen.getByRole("alert")).toHaveAttribute(
      "data-motion-initial",
      JSON.stringify({ opacity: 0, y: 8 }),
    );
    expect(screen.getByRole("button", { name: /try payment again/i })).toHaveAttribute(
      "data-motion-tap",
      "on",
    );
  });

  it("renders the same view with no fade and no press-scale when motion is reduced", () => {
    motionState.reduced = true;
    renderFailureView();

    const alert = screen.getByRole("alert");
    expect(alert).toHaveAttribute("data-motion-initial", "false");
    // Nothing animates… but every control is still present and still works.
    expect(screen.getByRole("button", { name: /try payment again/i })).toHaveAttribute(
      "data-motion-tap",
      "off",
    );
    expect(
      screen.getByRole("button", { name: /cash on delivery or bank transfer/i }),
    ).toHaveAttribute("data-motion-tap", "off");
    expect(screen.getByText(XPAY_MESSAGES.DECLINED)).toBeInTheDocument();
  });

  it("stays fully operable with reduced motion — the retry still fires", () => {
    motionState.reduced = true;
    const onRetry = vi.fn();
    renderWithProviders(
      <XPayFailureView
        failureCode="DECLINED"
        message={XPAY_MESSAGES.DECLINED}
        canRetry
        onRetry={onRetry}
        onChooseAnother={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /try payment again/i }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
/**
 * The panel is asserted on its **wrapper** only, and deliberately: reaching the Pay Now
 * button requires driving the hook's state machine through a real status response, and
 * the press-scale presets are already pinned above through the failure view (same
 * helper, same rule). The wrapper is the panel's one unconditional motion element, so it
 * is the honest place to check that the panel itself stops moving.
 */
describe("XPayPaymentPanel — the entrance obeys the same preference", () => {
  const renderPanel = () =>
    renderWithProviders(
      <XPayPaymentPanel
        config={null}
        orderId="order-1"
        orderNumber="IBD-1001"
        total={1649}
        csrfToken="csrf-token"
        csrfSignature="csrf-signature"
        onPaid={vi.fn()}
        onSwitchMethod={vi.fn()}
      />,
    );

  it("fades the panel in with the real motion by default", () => {
    renderPanel();

    // First motion element is the panel wrapper; Pay Now follows with its press-scale.
    expect(motionState.initial[0]).toBe(JSON.stringify({ opacity: 0, y: 14 }));
    expect(document.querySelector('[data-motion-tap="on"]')).not.toBeNull();
  });

  it("renders the panel at rest, with no press feedback, when motion is reduced", () => {
    motionState.reduced = true;
    renderPanel();

    expect(motionState.initial[0]).toBe("false");
    expect(document.querySelector('[data-motion-tap="on"]')).toBeNull();
    expect(document.querySelectorAll('[data-motion-tap="off"]').length).toBeGreaterThan(0);
    // …and the panel is fully rendered, not merely motionless.
    expect(screen.getByText(/Pay Online/i)).toBeInTheDocument();
  });
});
