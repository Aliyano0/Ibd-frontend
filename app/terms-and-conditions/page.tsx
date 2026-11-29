import { Metadata } from "next";
import Link from "next/link";
import { STANDARD_DELIVERY_DAYS } from "@/lib/business";

// TODO: Cache Components adoption. Refactor this route so this opt-out can be removed.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
// export const instant = false;

export const metadata: Metadata = {
  title: "Terms and Conditions | Iqbal Book Depot",
  description:
    "Read the terms and conditions for using Iqbal Book Depot e-commerce platform. Learn about our policies, shipping, returns, and user responsibilities.",
  keywords:
    "terms and conditions, iqbal book depot, policies, legal terms, stationery store karachi",
  openGraph: {
    title: "Terms and Conditions | Iqbal Book Depot",
    description: "Read the terms and conditions for using Iqbal Book Depot e-commerce platform.",
    type: "website",
  },
};

export default function TermsAndConditionsPage() {
  const lastUpdated = "October 11, 2026";

  return (
    <div className="min-h-screen bg-ibd-cream">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-300 mx-auto px-6 py-8 md:py-10">
          <h1 className="font-heading text-3xl md:text-4xl text-ibd-dark">Terms and Conditions</h1>
          <p className="mt-2 text-sm text-gray-600">
            Last Updated: <span className="font-medium">{lastUpdated}</span>
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-300 mx-auto px-6 py-8 lg:py-12">
        <div className="lg:grid lg:grid-cols-12 lg:gap-8">
          {/* Sidebar Navigation - Desktop */}
          <aside className="hidden lg:block lg:col-span-3">
            <nav className="sticky top-8 space-y-1">
              <NavLink href="#introduction">1. Introduction</NavLink>
              <NavLink href="#definitions">2. Definitions</NavLink>
              <NavLink href="#acceptance">3. Acceptance of Terms</NavLink>
              <NavLink href="#products">4. Products and Services</NavLink>
              <NavLink href="#orders">5. Orders and Payments</NavLink>
              <NavLink href="#shipping">6. Shipping and Delivery</NavLink>
              <NavLink href="#returns">7. Returns and Refunds</NavLink>
              <NavLink href="#warranties">8. Warranties</NavLink>
              <NavLink href="#user-responsibilities">9. User Responsibilities</NavLink>
              <NavLink href="#intellectual-property">10. Intellectual Property</NavLink>
              <NavLink href="#privacy">11. Privacy and Data Protection</NavLink>
              <NavLink href="#liability">12. Limitation of Liability</NavLink>
              <NavLink href="#disputes">13. Dispute Resolution</NavLink>
              <NavLink href="#contact">14. Contact Information</NavLink>
            </nav>
          </aside>

          {/* Main Content Area */}
          <div className="lg:col-span-9">
            <div className="bg-white rounded-3xl shadow-sm p-6 md:p-8 lg:p-10 space-y-10">
              {/* Introduction */}
              <Section id="introduction" title="1. Introduction">
                <p>
                  Welcome to Iqbal Book Depot. These Terms and Conditions (&quot;Terms&quot;) govern
                  your access to and use of our website and e-commerce platform. By accessing or
                  using our services, you agree to be bound by these Terms.
                </p>
                <p>
                  Iqbal Book Depot is a sole proprietorship registered in Karachi, Sindh, Pakistan,
                  specializing in stationery items, office supplies, and locally-manufactured
                  registers and journals.
                </p>
                <p>
                  Please read these Terms carefully before using our platform. If you do not agree
                  with any part of these Terms, you must not use our services.
                </p>
              </Section>

              {/* Definitions */}
              <Section id="definitions" title="2. Definitions">
                <p>In these Terms, unless the context requires otherwise:</p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>
                    <strong>&quot;We&quot;, &quot;Us&quot;, &quot;Our&quot;</strong> refers to Iqbal
                    Book Depot
                  </li>
                  <li>
                    <strong>&quot;You&quot;, &quot;Your&quot;, &quot;User&quot;</strong> refers to
                    any person accessing or using our services
                  </li>
                  <li>
                    <strong>&quot;Platform&quot;</strong> refers to our website, mobile application,
                    and related services
                  </li>
                  <li>
                    <strong>&quot;Products&quot;</strong> refers to stationery items, office
                    supplies, registers, journals, and related goods offered for sale
                  </li>
                  <li>
                    <strong>&quot;Order&quot;</strong> refers to your request to purchase products
                    from us
                  </li>
                  <li>
                    <strong>&quot;Account&quot;</strong> refers to your registered user account on
                    our platform
                  </li>
                  <li>
                    <strong>&quot;Content&quot;</strong> refers to text, images, videos, and other
                    materials available on the platform
                  </li>
                </ul>
              </Section>

              {/* Acceptance of Terms */}
              <Section id="acceptance" title="3. Acceptance of Terms">
                <Subsection title="3.1 Agreement to Terms">
                  <p>
                    By creating an account, placing an order, or otherwise using our platform, you
                    acknowledge that you have read, understood, and agree to be bound by these Terms
                    and our Privacy Policy.
                  </p>
                </Subsection>

                <Subsection title="3.2 Modifications">
                  <p>
                    We reserve the right to modify these Terms at any time. Changes will be
                    effective immediately upon posting on the platform. Your continued use of the
                    platform after changes constitutes acceptance of the modified Terms. We will
                    notify registered users of material changes via email or platform notification.
                  </p>
                </Subsection>

                <Subsection title="3.3 Eligibility">
                  <p>
                    You must be at least 18 years old to create an account and make purchases. By
                    using our platform, you represent that you meet this age requirement and have
                    the legal capacity to enter into binding contracts.
                  </p>
                </Subsection>
              </Section>

              {/* Products and Services */}
              <Section id="products" title="4. Products and Services">
                <Subsection title="4.1 Product Descriptions">
                  <p>
                    We strive to provide accurate descriptions, images, and specifications for all
                    products. However, we do not warrant that product descriptions, colors,
                    information, or other content is accurate, complete, reliable, current, or
                    error-free.
                  </p>
                </Subsection>

                <Subsection title="4.2 Pricing">
                  <p>
                    All prices are listed in Pakistani Rupees (PKR) and are subject to change
                    without notice. We reserve the right to modify prices at any time. The price
                    applicable to your order will be the price displayed at the time you complete
                    your purchase.
                  </p>
                </Subsection>

                <Subsection title="4.3 Availability">
                  <p>
                    Product availability is subject to stock levels. We do our best to ensure
                    product availability, but we cannot guarantee that products will always be in
                    stock. If a product becomes unavailable after you place an order, we will notify
                    you and offer alternatives or a full refund.
                  </p>
                </Subsection>

                <Subsection title="4.4 Product Categories">
                  <p>Our product range includes:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Notebooks and registers (including locally-manufactured items)</li>
                    <li>Writing instruments (pens, pencils, markers)</li>
                    <li>Office supplies (staplers, files, folders)</li>
                    <li>Art supplies</li>
                    <li>School supplies</li>
                    <li>Custom registers and journals</li>
                  </ul>
                </Subsection>
              </Section>

              {/* Orders and Payments */}
              <Section id="orders" title="5. Orders and Payments">
                <Subsection title="5.1 Order Placement">
                  <p>
                    When you place an order, you are making an offer to purchase products. All
                    orders are subject to acceptance by us. We reserve the right to refuse or cancel
                    any order for any reason, including product unavailability, pricing errors, or
                    suspected fraudulent activity.
                  </p>
                </Subsection>

                <Subsection title="5.2 Payment Methods">
                  <p>We accept the following payment methods:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>
                      <strong>Pay Online — Cards and JazzCash:</strong> Debit/credit cards (Visa,
                      Mastercard) and JazzCash mobile wallet, processed by{" "}
                      <strong>XPay by PostEX</strong> — Pakistan&apos;s PCI-DSS certified payment
                      gateway, with EMV-standard tokenization, 3-D Secure authentication and XShield
                      fraud protection
                    </li>
                    <li>
                      <strong>Cash on Delivery (COD):</strong> Pay in cash when your order is
                      delivered
                    </li>
                    <li>
                      <strong>Bank Transfer:</strong> Direct bank deposit to our designated account,
                      with your deposit receipt uploaded at checkout
                    </li>
                  </ul>
                  <p className="mt-3">
                    Online payment happens <strong>without leaving our checkout</strong>. The card
                    and wallet fields you see are served by XPay directly into the page in a secure,
                    isolated frame, and everything you type there is transmitted straight to XPay —
                    never to our servers. See Section 5.4 for what we store.
                  </p>
                </Subsection>

                <Subsection title="5.3 Order Confirmation">
                  <p>
                    Once your order is placed, you will receive an order confirmation email with
                    your order details. This confirmation does not constitute acceptance of your
                    order. We will notify you separately when your order is confirmed and processed.
                  </p>
                </Subsection>

                <Subsection title="5.4 Payment Security">
                  <p>
                    <strong>Your card details never reach us.</strong> When you pay online, the card
                    number, expiry date and CVV are entered into payment fields that{" "}
                    <strong>XPay by PostEX</strong> serves into the page inside a secure, isolated
                    frame. They are encrypted in your browser and sent directly to XPay. We do not
                    receive, see, process or store them at any point, and no card data is written to
                    our database.
                  </p>
                  <p className="mt-3">
                    What we keep is the <strong>result</strong> of the payment and nothing more: the
                    order it belongs to, the amount and currency, whether it succeeded or failed,
                    the time it happened, and the gateway&apos;s reference for that transaction.
                    That is what lets us confirm your order and, if needed, issue a refund against
                    the same payment. We never store a full card number, expiry date or CVV, and we
                    do not need them to process a refund.
                  </p>
                  <p className="mt-3">
                    The protections that apply to your payment are XPay&apos;s own, and they are
                    built for this market:
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>
                      <strong>PCI-DSS certified gateway:</strong> XPay is certified for handling
                      cardholder data to global payment-security standards.
                    </li>
                    <li>
                      <strong>Tokenization:</strong> card details are replaced by secure tokens
                      built on PCI-DSS and EMV tokenization standards — as XPay puts it, card
                      details never touch the merchant&apos;s servers.
                    </li>
                    <li>
                      <strong>3-D Secure authentication:</strong> where your bank requires it, you
                      complete your bank&apos;s verification step (for example an OTP) before the
                      payment is approved.
                    </li>
                    <li>
                      <strong>XShield fraud protection:</strong> transactions are screened in real
                      time using signals such as email, phone, card BIN, IP and device/card
                      fingerprint, and suspicious attempts are flagged or blocked.
                    </li>
                    <li>
                      <strong>Encrypted transport:</strong> the entire checkout, including the
                      payment frame, is served over HTTPS/TLS.
                    </li>
                  </ul>
                  <p className="mt-3">
                    XPay is operated by PostEX and is used by many of Pakistan&apos;s leading online
                    brands. You can read more about the gateway at{" "}
                    <a
                      href="https://xpay.postexglobal.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-ibd-navy underline"
                    >
                      xpay.postexglobal.com
                    </a>
                    .
                  </p>
                  <p className="mt-3">
                    <strong>Please note:</strong> we will never ask you for your card number, expiry
                    date, CVV, OTP or banking password by phone, email, SMS or WhatsApp. If anyone
                    contacts you asking for those details (or claiming a refund requires them), it
                    is a fraud attempt — do not share them, and report it to us using the contact
                    details in Section 14.
                  </p>
                </Subsection>

                <Subsection title="5.5 Order Cancellation">
                  <p>
                    You may cancel your order before it is shipped by contacting our customer
                    support. Once an order is shipped, it cannot be cancelled but may be eligible
                    for return under our Returns Policy.
                  </p>
                </Subsection>
              </Section>

              {/* Shipping and Delivery */}
              <Section id="shipping" title="6. Shipping and Delivery">
                <Subsection title="6.1 Delivery Areas">
                  <p>
                    <strong>Current Service Area:</strong> We currently deliver within Karachi,
                    Pakistan only.
                  </p>
                  <p>
                    <strong>Expansion Plans:</strong> We plan to expand our delivery services to
                    cover all major cities across Pakistan in the near future.
                  </p>
                </Subsection>

                <Subsection title="6.2 Delivery Time">
                  <p>
                    Standard delivery typically takes {STANDARD_DELIVERY_DAYS} business days within
                    Karachi. Delivery times may vary based on your location, product availability,
                    and unforeseen circumstances. We will provide estimated delivery dates at the
                    time of order placement.
                  </p>
                </Subsection>

                <Subsection title="6.3 Shipping Costs">
                  <p>
                    Shipping costs are calculated based on your delivery location and order value.
                    Free shipping may be offered on orders above a certain value, as indicated on
                    the platform.
                  </p>
                </Subsection>

                <Subsection title="6.4 Delivery Verification">
                  <p>
                    A signature or verification may be required upon delivery. Please ensure someone
                    is available to receive the package. We are not responsible for packages left
                    unattended at your request.
                  </p>
                </Subsection>

                <Subsection title="6.5 Failed Delivery">
                  <p>
                    If delivery fails due to incorrect address, unavailability, or refusal to
                    accept, additional delivery charges may apply for re-delivery attempts.
                  </p>
                </Subsection>
              </Section>

              {/* Returns and Refunds */}
              <Section id="returns" title="7. Returns and Refunds">
                <Subsection title="7.1 Return Policy">
                  <p>
                    We accept returns within <strong>3 days of delivery</strong>. If the product is
                    unused, undamaged and still in its original packaging, you can return it for any
                    reason. If a product arrives damaged or defective, we accept it back within the
                    same 3 days. The items listed in Section 7.3 cannot be returned.
                  </p>
                </Subsection>

                <Subsection title="7.2 Conditions for Returns">
                  <p>To be eligible for a return, products must meet the following conditions:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>The return is requested within 3 days of delivery</li>
                    <li>
                      The product is unused and in the same condition as delivered, in its original
                      packaging (where applicable)
                    </li>
                    <li>
                      The product has not been intentionally damaged, altered or tampered with
                    </li>
                    <li>Photographic evidence may be required for damaged or defective items</li>
                  </ul>
                </Subsection>

                <Subsection title="7.3 Non-Returnable Items">
                  <p>The following items cannot be returned unless defective:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Customized or personalized products</li>
                    <li>Products with broken seals (where applicable)</li>
                    <li>Used or damaged products (not due to our fault)</li>
                    <li>Sale or clearance items (unless defective)</li>
                    <li>Items we have gift wrapped at your request (unless defective)</li>
                  </ul>
                  <p>
                    Gift wrap is an optional paid extra. If you cancel an order before we have
                    wrapped the item, the gift wrap fee is refunded together with the order. Once an
                    item has been wrapped it cannot be returned, because opening the wrapping spoils
                    it.
                  </p>
                </Subsection>

                <Subsection title="7.4 Return Process">
                  <p>To initiate a return:</p>
                  <ol className="list-decimal list-inside space-y-1 ml-4">
                    <li>Contact us on WhatsApp, by phone or by email within 3 days of delivery</li>
                    <li>Provide your order number and reason for return</li>
                    <li>Submit photos of damaged product (if applicable)</li>
                    <li>Wait for return authorization</li>
                    <li>Return the product using the provided instructions</li>
                  </ol>
                </Subsection>

                <Subsection title="7.5 Refund Policy">
                  <p>
                    Once we receive and inspect your returned product, we will notify you of the
                    approval or rejection of your refund. If approved, refunds will be processed
                    within <strong>7-10 business days</strong> to your original payment method or as
                    store credit, at your preference.
                  </p>
                  <p className="mt-3">
                    For orders paid online, the refund is issued back through <strong>XPay</strong>{" "}
                    to the same card or wallet you paid with — we do not need your card details to
                    do this, because the refund is raised against the original transaction. Bank
                    posting times are outside our control, so it can take a few additional days for
                    the amount to appear on your statement.
                  </p>
                </Subsection>

                <Subsection title="7.6 Return Shipping">
                  <p>
                    For damaged or defective products, we will arrange for product pickup or cover
                    return shipping costs. For returns due to customer preference: if we delivered
                    your order ourselves within Karachi, we do not charge a return delivery fee; if
                    your order was delivered by a third-party courier service, the return shipping
                    cost will be borne by the customer.
                  </p>
                </Subsection>
              </Section>

              {/* Warranties */}
              <Section id="warranties" title="8. Warranties">
                <Subsection title="8.1 Product Quality">
                  <p>
                    We guarantee that all products are genuine and of merchantable quality. We stand
                    behind the quality of our locally-manufactured registers and journals.
                  </p>
                </Subsection>

                <Subsection title="8.2 Stationery Products">
                  <p>
                    Standard stationery products (pens, pencils, notebooks, etc.) are sold as
                    consumable goods without extended warranties. However, if products are defective
                    upon receipt, they are covered under our return policy.
                  </p>
                </Subsection>

                <Subsection title="8.3 Locally-Manufactured Products">
                  <p>
                    Our locally-manufactured registers and journals come with a quality guarantee.
                    If you experience any manufacturing defects within 30 days of purchase, we will
                    replace the product free of charge.
                  </p>
                </Subsection>

                <Subsection title="8.4 Manufacturer Warranties">
                  <p>
                    Some products may come with manufacturer warranties. These warranties are
                    provided by the manufacturer, not by Iqbal Book Depot. Please refer to the
                    manufacturer&apos;s warranty documentation included with the product.
                  </p>
                </Subsection>

                <Subsection title="8.5 Disclaimer">
                  <p>
                    Except as expressly stated in these Terms, we make no warranties or
                    representations about the accuracy or completeness of the platform&apos;s
                    content or the content of any websites linked to this platform.
                  </p>
                </Subsection>
              </Section>

              {/* User Responsibilities */}
              <Section id="user-responsibilities" title="9. User Responsibilities">
                <Subsection title="9.1 Account Security">
                  <p>
                    You are responsible for maintaining the confidentiality of your account
                    credentials and for all activities that occur under your account. You must
                    notify us immediately of any unauthorized use of your account.
                  </p>
                </Subsection>

                <Subsection title="9.2 Accurate Information">
                  <p>
                    You agree to provide accurate, current, and complete information during
                    registration and checkout. You must update your information promptly if it
                    changes.
                  </p>
                </Subsection>

                <Subsection title="9.3 Prohibited Uses">
                  <p>You agree not to:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Use the platform for any unlawful purpose</li>
                    <li>Impersonate any person or entity</li>
                    <li>Interfere with or disrupt the platform or servers</li>
                    <li>Attempt to gain unauthorized access to any part of the platform</li>
                    <li>Transmit any viruses, malware, or harmful code</li>
                    <li>Engage in fraudulent activities</li>
                    <li>Harass, abuse, or harm other users</li>
                    <li>Scrape or extract data from the platform without permission</li>
                  </ul>
                </Subsection>

                <Subsection title="9.4 Compliance with Laws">
                  <p>
                    You agree to comply with all applicable laws and regulations of Pakistan when
                    using our platform and services.
                  </p>
                </Subsection>
              </Section>

              {/* Intellectual Property */}
              <Section id="intellectual-property" title="10. Intellectual Property">
                <Subsection title="10.1 Ownership">
                  <p>
                    All content on this platform, including text, graphics, logos, images, software,
                    and other materials, is the property of Iqbal Book Depot or its content
                    suppliers and is protected by Pakistani and international copyright, trademark,
                    and other intellectual property laws.
                  </p>
                </Subsection>

                <Subsection title="10.2 Limited License">
                  <p>
                    We grant you a limited, non-exclusive, non-transferable license to access and
                    use the platform for personal, non-commercial purposes. You may not reproduce,
                    distribute, modify, create derivative works, publicly display, or exploit any
                    content without our prior written permission.
                  </p>
                </Subsection>

                <Subsection title="10.3 Trademarks">
                  <p>
                    &quot;Iqbal Book Depot&quot; and related logos are trademarks of Iqbal Book
                    Depot. You may not use these trademarks without our prior written consent.
                  </p>
                </Subsection>

                <Subsection title="10.4 User-Generated Content">
                  <p>
                    By submitting reviews, comments, or other content to our platform, you grant us
                    a perpetual, royalty-free, worldwide license to use, reproduce, modify, and
                    display such content for business purposes.
                  </p>
                </Subsection>
              </Section>

              {/* Privacy and Data Protection */}
              <Section id="privacy" title="11. Privacy and Data Protection">
                <Subsection title="11.1 Data Collection">
                  <p>
                    We collect and process personal information in accordance with our Privacy
                    Policy. By using our platform, you consent to the collection and use of your
                    information as described in our Privacy Policy.
                  </p>
                </Subsection>

                <Subsection title="11.2 Data Security">
                  <p>
                    We implement appropriate technical and organizational measures to protect your
                    personal data against unauthorized access, alteration, disclosure, or
                    destruction.
                  </p>
                  <p className="mt-3">
                    <strong>Cardholder data is out of scope for us by design.</strong> Online card
                    and wallet details are collected by XPay inside its own secure frame — they are
                    never entered into, transmitted through, or stored by our systems (Section 5.4).
                    Our payment records hold only the payment result and the gateway&apos;s
                    reference, so a compromise of our database cannot expose a card number, expiry
                    date or CVV.
                  </p>
                </Subsection>

                <Subsection title="11.3 Compliance">
                  <p>
                    We comply with applicable Pakistani data protection laws and regulations,
                    including the Electronic Transactions Ordinance 2002 and other relevant
                    legislation.
                  </p>
                </Subsection>

                <Subsection title="11.4 Third-Party Services">
                  <p>
                    We may use third-party service providers (payment processors, delivery services)
                    who may have access to your personal information. These providers are bound by
                    confidentiality obligations and are not permitted to use your information for
                    any other purpose.
                  </p>
                  <p className="mt-3">
                    Our online payment processor is <strong>XPay by PostEX</strong>. In that role
                    XPay receives the payment details you enter and the technical information needed
                    to authenticate and screen the transaction, under its own published privacy
                    policy and its PCI-DSS obligations; the only payment data we receive back is the
                    outcome described in Section 5.4.
                  </p>
                </Subsection>
              </Section>

              {/* Limitation of Liability */}
              <Section id="liability" title="12. Limitation of Liability">
                <Subsection title="12.1 General Limitations">
                  <p>
                    To the maximum extent permitted by law, Iqbal Book Depot shall not be liable for
                    any indirect, incidental, special, consequential, or punitive damages, or any
                    loss of profits or revenues, whether incurred directly or indirectly, or any
                    loss of data, use, goodwill, or other intangible losses.
                  </p>
                </Subsection>

                <Subsection title="12.2 Maximum Liability">
                  <p>
                    Our total liability to you for any claims arising from or related to these Terms
                    or your use of the platform shall not exceed the total amount you paid to us in
                    the twelve (12) months preceding the claim.
                  </p>
                </Subsection>

                <Subsection title="12.3 Force Majeure">
                  <p>
                    We shall not be liable for any failure or delay in performance due to
                    circumstances beyond our reasonable control, including but not limited to acts
                    of God, war, terrorism, riots, embargoes, acts of civil or military authorities,
                    fire, floods, accidents, strikes, or shortages of transportation, facilities,
                    fuel, energy, labor, or materials.
                  </p>
                </Subsection>

                <Subsection title="12.4 Third-Party Links">
                  <p>
                    Our platform may contain links to third-party websites or services. We are not
                    responsible for the content, accuracy, or practices of these third parties. Your
                    use of third-party websites is at your own risk.
                  </p>
                </Subsection>
              </Section>

              {/* Dispute Resolution */}
              <Section id="disputes" title="13. Dispute Resolution">
                <Subsection title="13.1 Governing Law">
                  <p>
                    These Terms shall be governed by and construed in accordance with the laws of
                    Pakistan, without regard to its conflict of law provisions.
                  </p>
                </Subsection>

                <Subsection title="13.2 Jurisdiction">
                  <p>
                    Any disputes arising from or relating to these Terms or your use of our services
                    shall be subject to the exclusive jurisdiction of the courts of Karachi, Sindh,
                    Pakistan.
                  </p>
                </Subsection>

                <Subsection title="13.3 Informal Resolution">
                  <p>
                    Before initiating any legal proceedings, we encourage you to contact us to seek
                    an informal resolution. Most concerns can be resolved quickly and amicably
                    through direct communication.
                  </p>
                </Subsection>

                <Subsection title="13.4 Arbitration (Optional)">
                  <p>
                    For disputes that cannot be resolved informally, parties may agree to submit the
                    dispute to arbitration under the Arbitration Act 1940 of Pakistan, as an
                    alternative to court proceedings.
                  </p>
                </Subsection>
              </Section>

              {/* Contact Information */}
              <Section id="contact" title="14. Contact Information">
                <p>
                  If you have any questions, concerns, or complaints regarding these Terms or our
                  services, please contact us:
                </p>
                <div className="mt-4 space-y-2">
                  <ContactInfo label="Business Name" value="Iqbal Book Depot" />
                  <ContactInfo
                    label="Address"
                    value="QTR 43/1 4/D Landhi No.6, Alamghir Market, Karachi, Landhi Rd, Sector 36 C Landhi Town, Karachi, Sindh, Pakistan"
                  />
                  <ContactInfo label="Phone" value="+92 333 2359864" />
                  <ContactInfo label="Service Area" value="Karachi, Pakistan" />
                </div>
                <p className="mt-4">We aim to respond to all inquiries within 2-3 business days.</p>
              </Section>

              {/* Footer Note */}
              <div className="mt-12 pt-8 border-t border-gray-200">
                <p className="text-sm text-gray-600 text-center">
                  By using Iqbal Book Depot&apos;s platform and services, you acknowledge that you
                  have read, understood, and agree to be bound by these Terms and Conditions.
                </p>
                <p className="text-sm text-gray-600 text-center mt-2">
                  Last Updated: {lastUpdated}
                </p>
                <div className="mt-6 text-center">
                  <Link
                    href="/"
                    className="tap-link text-primary hover:text-primary-dark font-medium transition-colors"
                  >
                    Return to Home
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Navigation Link Component
function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="block px-3 py-2 text-sm font-medium text-gray-700 hover:text-ibd-navy hover:bg-white rounded-md transition-colors"
    >
      {children}
    </a>
  );
}

// Section Component
function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-8">
      <h2 className="font-heading text-2xl md:text-3xl text-ibd-dark mb-4">{title}</h2>
      <div className="space-y-4 text-gray-700 leading-relaxed">{children}</div>
    </section>
  );
}

// Subsection Component
function Subsection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6">
      <h3 className="text-lg md:text-xl font-semibold text-gray-800 mb-3">{title}</h3>
      <div className="space-y-3 text-gray-700 leading-relaxed">{children}</div>
    </div>
  );
}

// Contact Info Component
function ContactInfo({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col sm:flex-row sm:gap-2">
      <span className="font-semibold text-gray-900 min-w-35">{label}:</span>
      <span className="text-gray-700">{value}</span>
    </div>
  );
}
