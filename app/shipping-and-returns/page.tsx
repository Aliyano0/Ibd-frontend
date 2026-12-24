import type { Metadata } from "next";
import Link from "next/link";
import InfoPage, { InfoCard } from "@/components/info/InfoPage";
import { getShippingMethods } from "@/app/actions/shippingMethods";
import RegionCharges from "@/components/delivery/RegionCharges";
import RuralDeliveryNote from "@/components/delivery/RuralDeliveryNote";
import type { ShippingMethod } from "@/types/api";
import { formatRs, getFreeDeliveryThreshold } from "@/lib/shipping";
import { DELIVERY_CITY_LIST, STANDARD_DELIVERY_DAYS, STORE } from "@/lib/business";
import { whatsAppUrl } from "@/lib/whatsapp";

export const revalidate = 3600; // spec 047: hourly (was 5 minutes)

export const metadata: Metadata = {
  title: "Shipping & Returns",
  description:
    "Stationery delivery to Karachi, Lahore, Islamabad, Rawalpindi and all over Pakistan: times, charges, returns and refunds at Iqbal Book Depot.",
  alternates: { canonical: "/shipping-and-returns" },
};

export default async function ShippingAndReturnsPage() {
  let threshold: number | null = null;
  // Set only while delivery is priced by region (spec 060)
  let regionMethods: ShippingMethod[] | null = null;
  try {
    const res = await getShippingMethods();
    threshold = getFreeDeliveryThreshold(res.data?.shippingMethods);
    if (res.data?.regionalDelivery) regionMethods = res.data.shippingMethods;
  } catch {
    threshold = null;
  }

  return (
    <InfoPage
      eyebrow="Help"
      title="Shipping & returns"
      intro="The short version of how delivery and returns work. The full wording is in our terms and conditions."
    >
      <InfoCard id="delivery" title="Delivery">
        <ul>
          <li>
            We deliver <strong>all over Pakistan</strong>, including {DELIVERY_CITY_LIST}.
          </li>
          {regionMethods ? (
            <li>
              The charge and the delivery time depend on your province. They are listed below, and
              shown at checkout once you select your province.
            </li>
          ) : (
            <li>
              Standard delivery usually takes{" "}
              <strong>{STANDARD_DELIVERY_DAYS} business days</strong> in Karachi. For other cities
              the time depends on your location.
            </li>
          )}
          {!regionMethods && threshold !== null && (
            <li>
              Delivery is <strong>free on orders over {formatRs(threshold)}</strong>. Below that,
              the delivery charge is shown at checkout before you pay.
            </li>
          )}
          <li>
            Someone needs to be available to receive the parcel. If a delivery fails because of a
            wrong address or because the parcel was refused, a re-delivery charge may apply.
          </li>
        </ul>
        {regionMethods && <RegionCharges methods={regionMethods} />}
        <RuralDeliveryNote />
        <p>
          Already ordered? <Link href="/track-order">Track your order</Link>.
        </p>
      </InfoCard>

      <InfoCard id="payment" title="Payment">
        <ul>
          <li>
            <strong>Cash on delivery</strong> — pay when the parcel arrives.
          </li>
          <li>
            <strong>Bank transfer</strong> — pay into our account and upload the receipt at
            checkout.
          </li>
          <li>
            <strong>Cards and JazzCash</strong> — pay online at checkout. Card details go straight
            to the payment provider and never reach us.
          </li>
        </ul>
      </InfoCard>

      <InfoCard id="returns" title="Returns">
        <ul>
          <li>
            You can return an item within <strong>3 days of delivery</strong> if it is unused,
            undamaged and still in its original packaging.
          </li>
          <li>
            If something arrives damaged or faulty, tell us within the same 3 days and we will put
            it right.
          </li>
          <li>
            These can&rsquo;t be returned unless faulty: customized items, items with broken seals,
            used or damaged items, sale or clearance items, and items we have gift wrapped.
          </li>
          <li>
            Gift wrap is optional. If you cancel before we wrap the item, the gift wrap fee is
            refunded. Once an item is wrapped it can&rsquo;t be returned.
          </li>
          <li>
            If we delivered your order ourselves in Karachi there is <strong>no charge</strong> for
            the return. If a third-party courier delivered it, the return shipping is paid by the
            customer. For faulty items we arrange the pickup or cover the cost.
          </li>
        </ul>
        <p>
          To start a return, message us on{" "}
          <a
            href={whatsAppUrl("Assalam o Alaikum! I'd like to return an item from my order.")}
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp
          </a>
          , call <a href={`tel:${STORE.phoneTel}`}>{STORE.phoneDisplay}</a> or email{" "}
          <a href={`mailto:${STORE.email}`}>{STORE.email}</a> with your order number and the reason.
        </p>
      </InfoCard>

      <InfoCard id="refunds" title="Refunds">
        <ul>
          <li>Once we receive and check the item, we tell you if the refund is approved.</li>
          <li>
            Approved refunds are processed within <strong>7–10 business days</strong>, to your
            original payment method or as store credit — your choice.
          </li>
          <li>
            Online payments are refunded to the same card or wallet. Your bank may take a few more
            days to show it.
          </li>
        </ul>
      </InfoCard>
    </InfoPage>
  );
}
