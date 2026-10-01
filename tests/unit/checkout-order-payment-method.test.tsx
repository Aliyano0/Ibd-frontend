/**
 * The payment method `POST /orders` receives (spec 041 §5.4)
 *
 * The regression this file pins down, because nobody noticed it until it reached a
 * browser: the order payload was assembled with
 *
 *     paymentMethod: formData.payment.method.toUpperCase() as 'COD' | 'BANK_TRANSFER' | …
 *
 * which happens to be correct for `'cod'` and `'bank_transfer'` but turns the UI's
 * `'xpay'` into `'XPAY'` — not a member of the backend enum
 * (`COD | BANK_TRANSFER | XPAY_ONLINE`, `ibd-backend/src/validators/order.validator.ts`).
 * Every "Continue to Payment" click therefore ended in a bare `Validation failed`
 * before the payment panel could open. The cast hid the mismatch from `tsc`, and the
 * integration suites all mock `placeOrder`, so no test ever read the argument.
 *
 * Two properties are asserted, and both are needed:
 *
 *  - the **contract** — whatever is sent must be a member of the backend enum, so a
 *    future renaming on the UI side fails here rather than in a customer's browser;
 *  - the **exact value** for `xpay`, including the tripwire that `'XPAY'` never leaves
 *    the client, since that is the literal string that broke checkout.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useOrderSubmission } from '@/app/(protected)/checkout/hooks/useOrderSubmission';
import type { CheckoutFormData } from '@/app/(protected)/checkout/types';
import type { CreateOrderData } from '@/types/api';

// ── The only boundary this test needs: the server action and the cart store ──────
const mockPlaceOrder = vi.fn();

vi.mock('@/app/actions/orders', () => ({
  placeOrder: (...args: unknown[]) => mockPlaceOrder(...args),
}));

vi.mock('@/app/actions/promoCode', () => ({
  validatePromoCode: vi.fn(),
}));

vi.mock('@/store/useCartStore', () => ({
  useCartStore: () => ({
    items: [{ id: 'prod-1', quantity: 1, price: 1150, name: 'Book' }],
    subtotal: () => 1150,
    clearCart: vi.fn(),
  }),
}));

/** Mirrors `paymentMethod` in `ibd-backend/src/validators/order.validator.ts` */
const BACKEND_PAYMENT_METHODS = ['COD', 'BANK_TRANSFER', 'XPAY_ONLINE'];

type UiPaymentMethod = CheckoutFormData['payment']['method'];

/** A minimal complete form for one payment method — the shape a real customer submits */
const formDataFor = (method: UiPaymentMethod): CheckoutFormData => ({
  shipping: {
    fullName: 'Iqbal Book Depot',
    email: 'orders@example.com',
    phone: '03001234567',
    address: 'Area 36C Korangi Block 5',
    city: 'Karachi',
    province: 'Sindh',
    postalCode: '74900',
    saveAddress: false,
  },
  billing: null,
  useSeparateBilling: false,
  payment: { method, account: method === 'bank_transfer' ? 'bank' : null },
  shippingMethodId: '29edfd66-328f-4977-be37-43373477f415',
  promo: { code: null, applied: false },
  guest: { createAccount: false, password: '', honeypot: '' },
  receipt:
    method === 'bank_transfer'
      ? {
          token: 'receipt-token',
          fileType: 'image/png',
          fileName: 'receipt.png',
          uploadedAt: '2026-09-28T00:00:00.000Z',
        }
      : null,
});

/** Submit one checkout for `method` and hand back the payload `placeOrder` received */
const submitFor = async (method: UiPaymentMethod): Promise<CreateOrderData> => {
  const { result } = renderHook(() => useOrderSubmission('csrf-token', 'csrf-signature'));

  await act(async () => {
    await result.current.submitOrder(formDataFor(method), 250, 0, null);
  });

  expect(mockPlaceOrder).toHaveBeenCalledTimes(1);
  return mockPlaceOrder.mock.calls[0][0] as CreateOrderData;
};

describe('order payload — paymentMethod (spec 041 §5.4)', () => {
  beforeEach(() => {
    mockPlaceOrder.mockReset();
    mockPlaceOrder.mockResolvedValue({
      success: true,
      data: { id: 'order-1', orderNumber: 'IBD-1001' },
      message: 'Order created',
    });
  });

  it.each([
    ['cod', 'COD'],
    ['bank_transfer', 'BANK_TRANSFER'],
    ['xpay', 'XPAY_ONLINE'],
  ] as const)('maps the UI method %s to the API value %s', async (uiMethod, apiValue) => {
    const payload = await submitFor(uiMethod);

    expect(payload.paymentMethod).toBe(apiValue);
    // The contract, not just today's spelling: green here means the backend's
    // `z.enum([...])` cannot reject the value we send.
    expect(BACKEND_PAYMENT_METHODS).toContain(payload.paymentMethod);
  });

  it("never sends the UI's own 'XPAY' spelling — the value that failed validation", async () => {
    const payload = await submitFor('xpay');

    expect(payload.paymentMethod).not.toBe('XPAY');
    expect(payload.paymentMethod).toBe('XPAY_ONLINE');
  });

  it('keeps the bank-transfer fields a BANK_TRANSFER order cannot be placed without', async () => {
    const payload = await submitFor('bank_transfer');

    // `createOrderSchema.superRefine` rejects a BANK_TRANSFER order that arrives
    // without these two, so the conditional spread that adds them is load-bearing.
    expect(payload.paymentAccountSelected).toBe('bank');
    expect(payload.receiptToken).toBe('receipt-token');
  });

  it('sends no bank-transfer fields for an online payment', async () => {
    const payload = await submitFor('xpay');

    // The account/receipt spread stays conditional on `bank_transfer`
    expect(payload).not.toHaveProperty('paymentAccountSelected');
    expect(payload).not.toHaveProperty('receiptToken');
  });
});
