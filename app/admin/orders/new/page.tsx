import { getShippingMethods } from "@/app/actions/shippingMethods";
import { getStoreSettings } from "@/app/actions/storeSettings";
import { getPaymentAccounts } from "@/app/actions/payment";
import ManualOrderForm from "./ManualOrderForm";

export const dynamic = "force-dynamic";

/**
 * New manual order (spec 051, backend 054).
 *
 * Staff only — the proxy sends a visitor to login and a moderator is allowed here because entering
 * an order is part of their job. The backend still decides what each role may change (only an admin
 * may override a price, the delivery fee or a discount). Delivery methods, the gift-wrap fee and the
 * bank/wallet details are read once on the server; the item picker does its own searches.
 */
export default async function NewManualOrderPage() {
  const [methodsResponse, settingsResponse, accountsResponse] = await Promise.all([
    getShippingMethods(),
    getStoreSettings(),
    getPaymentAccounts(),
  ]);

  const shippingMethods = methodsResponse.success
    ? (methodsResponse.data?.shippingMethods ?? [])
    : [];
  const settings = settingsResponse.success ? settingsResponse.data : undefined;

  return (
    <ManualOrderForm
      shippingMethods={shippingMethods}
      regionalDelivery={methodsResponse.data?.regionalDelivery === true}
      giftWrap={{
        enabled: settings?.features?.giftWrap === true,
        fee: Number(settings?.giftWrapFee ?? 0),
      }}
      paymentAccounts={accountsResponse.success ? (accountsResponse.data ?? null) : null}
    />
  );
}
