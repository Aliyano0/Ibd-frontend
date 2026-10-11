import type { Metadata } from 'next';
import { OrderPendingClient } from './OrderPendingClient';

export const metadata: Metadata = {
  title: 'Order Pending Verification | IBD',
  robots: { index: false, follow: false },
};

interface PageProps {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Order Placed — Pending Verification (Spec 039 — Feature 4)
 *
 * Shown after a successful Bank Transfer order. The order sits in PENDING
 * until an admin verifies the uploaded receipt (CONFIRMED or PAYMENT_REJECTED).
 * Guests never reach this page — CheckoutClient redirects them to
 * /track-order?orderNumber={n} instead.
 */
export default async function OrderPendingPage({ params, searchParams }: PageProps) {
  const { orderId } = await params;
  const query = await searchParams;

  const first = (key: string): string =>
    typeof query[key] === 'string' ? (query[key] as string) : '';

  return (
    <OrderPendingClient
      orderId={orderId}
      orderNumber={first('orderNumber')}
      displayNumber={first('displayNumber')}
      account={first('account')}
      total={first('total')}
    />
  );
}
