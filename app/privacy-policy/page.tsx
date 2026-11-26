import { Metadata } from "next";
import Link from "next/link";

// TODO: Cache Components adoption. Refactor this route so this opt-out can be removed.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
// export const instant = false;

export const metadata: Metadata = {
  title: "Privacy Policy | Iqbal Book Depot",
  description:
    "Learn how Iqbal Book Depot collects, uses, and protects your personal information. Our privacy policy explains your data rights under Pakistani law.",
  keywords:
    "privacy policy, data protection, iqbal book depot, personal information, pakistan data laws",
  openGraph: {
    title: "Privacy Policy | Iqbal Book Depot",
    description: "Learn how we protect your personal information and respect your privacy.",
    type: "website",
  },
};

export default function PrivacyPolicyPage() {
  const lastUpdated = "July 25, 2026";

  return (
    <div className="min-h-screen bg-ibd-cream">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-300 mx-auto px-6 py-8 md:py-10">
          <h1 className="font-heading text-3xl md:text-4xl text-ibd-dark">Privacy Policy</h1>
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
              <NavLink href="#information-we-collect">2. Information We Collect</NavLink>
              <NavLink href="#how-we-use">3. How We Use Your Information</NavLink>
              <NavLink href="#cookies">4. Cookies and Tracking</NavLink>
              <NavLink href="#data-sharing">5. Data Sharing</NavLink>
              <NavLink href="#data-security">6. Data Security</NavLink>
              <NavLink href="#your-rights">7. Your Rights</NavLink>
              <NavLink href="#data-retention">8. Data Retention</NavLink>
              <NavLink href="#children">9. Children's Privacy</NavLink>
              <NavLink href="#changes">10. Policy Changes</NavLink>
              <NavLink href="#contact">11. Contact Us</NavLink>
            </nav>
          </aside>

          {/* Main Content Area */}
          <div className="lg:col-span-9">
            <div className="bg-white rounded-3xl shadow-sm p-6 md:p-8 lg:p-10 space-y-10">
              {/* Introduction */}
              <Section id="introduction" title="1. Introduction">
                <p>
                  At Iqbal Book Depot (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;), we
                  respect your privacy and are committed to protecting your personal information.
                  This Privacy Policy explains how we collect, use, disclose, and safeguard your
                  information when you visit our website and use our e-commerce services.
                </p>
                <p>
                  By using our platform, you agree to the collection and use of information in
                  accordance with this policy. If you do not agree with our policies and practices,
                  please do not use our services.
                </p>
                <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mt-4">
                  <p className="text-sm text-blue-900">
                    <strong>Quick Summary:</strong> We collect only the information necessary to
                    provide you with our services, process your orders, and improve your shopping
                    experience. We never sell your personal information to third parties.
                  </p>
                </div>
              </Section>

              {/* Information We Collect */}
              <Section id="information-we-collect" title="2. Information We Collect">
                <Subsection title="2.1 Information You Provide">
                  <p>We collect information that you voluntarily provide to us when you:</p>
                  <ul className="list-disc list-inside space-y-2 ml-4">
                    <li>Register for an account</li>
                    <li>Place an order</li>
                    <li>Subscribe to our newsletter</li>
                    <li>Contact customer support</li>
                    <li>Leave product reviews</li>
                  </ul>
                  <p className="mt-3">This information may include:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>
                      <strong>Personal Identification:</strong> Full name, email address, phone
                      number
                    </li>
                    <li>
                      <strong>Account Credentials:</strong> Username, password (encrypted)
                    </li>
                    <li>
                      <strong>Delivery Information:</strong> Shipping address, billing address
                    </li>
                    <li>
                      <strong>Payment Information:</strong> the payment method you choose and the
                      outcome of the payment (status, amount, gateway reference). We do{" "}
                      <strong>not</strong> collect, receive or store card numbers, expiry dates or
                      CVV — see Section 2.4
                    </li>
                    <li>
                      <strong>Order Details:</strong> Products purchased, order history
                    </li>
                    <li>
                      <strong>Communications:</strong> Messages you send to us, product reviews
                    </li>
                  </ul>
                </Subsection>

                <Subsection title="2.2 Information Automatically Collected">
                  <p>
                    When you visit our website, we automatically collect certain information about
                    your device and browsing behavior:
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>
                      <strong>Device Information:</strong> IP address, browser type, operating
                      system
                    </li>
                    <li>
                      <strong>Usage Data:</strong> Pages viewed, time spent, links clicked
                    </li>
                    <li>
                      <strong>Location Data:</strong> General location based on IP address
                    </li>
                    <li>
                      <strong>Cookies:</strong> See Section 4 for details
                    </li>
                  </ul>
                </Subsection>

                <Subsection title="2.3 Information from Third Parties">
                  <p>We may receive information from:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>
                      <strong>Payment Processors:</strong> from <strong>XPay by PostEX</strong>, the
                      result of your payment, its transaction reference and whether it passed fraud
                      screening (see Section 2.4)
                    </li>
                    <li>
                      <strong>Delivery Services:</strong> Delivery status and tracking information
                    </li>
                    <li>
                      <strong>Social Media:</strong> If you choose to log in via Google OAuth
                    </li>
                  </ul>
                </Subsection>

                <Subsection title="2.4 Payment Data and XPay (Our Payment Gateway)">
                  <p>
                    Online payments on our store are processed by <strong>XPay by PostEX</strong>, a
                    PCI-DSS certified payment gateway operating in Pakistan and used by many of the
                    country&apos;s leading online brands. When you choose to pay online:
                  </p>
                  <ul className="list-disc list-inside space-y-2 ml-4">
                    <li>
                      <strong>You enter your details into XPay&apos;s fields, not ours.</strong> The
                      card and wallet fields are served by XPay into our checkout page inside a
                      secure, isolated frame, so what you type there is transmitted{" "}
                      <strong>directly to XPay</strong> and does not pass through our servers or our
                      code.
                    </li>
                    <li>
                      <strong>We never hold cardholder data.</strong> We do not receive, process,
                      store or have access to your card number, expiry date, CVV, OTP or wallet
                      credentials. There is no card data in our database to be exposed.
                    </li>
                    <li>
                      <strong>What we do store</strong> is the payment record we need to run the
                      store and support you: which order it belongs to, the amount and currency,
                      whether the payment succeeded, failed or is still pending, the time it
                      happened, and the gateway&apos;s reference for the transaction.
                    </li>
                    <li>
                      <strong>Authentication and fraud screening</strong> are performed by XPay and
                      your bank: where your bank requires it they run a <strong>3-D Secure</strong>{" "}
                      verification step, and XPay uses its XShield fraud engine, which may evaluate
                      technical signals such as IP address, device or card fingerprint, email, phone
                      number and card BIN. Those checks are carried out by them, under their own
                      privacy policy.
                    </li>
                    <li>
                      <strong>Refunds</strong> are raised against the original transaction through
                      XPay, which is why we never need your card details again (see the Terms &amp;
                      Conditions, Section 7.5).
                    </li>
                  </ul>
                  <p className="mt-3">
                    For details of XPay&apos;s own data handling, certification and protections, see{" "}
                    <a
                      href="https://xpay.postexglobal.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-ibd-navy underline"
                    >
                      xpay.postexglobal.com
                    </a>{" "}
                    and PostEX&apos;s published privacy policy. If you have a question about a
                    payment on our store, you can always contact us first — see Section 11.
                  </p>
                </Subsection>
              </Section>

              {/* How We Use Your Information */}
              <Section id="how-we-use" title="3. How We Use Your Information">
                <p>We use the collected information for the following purposes:</p>

                <Subsection title="3.1 To Provide Services">
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Process and fulfill your orders</li>
                    <li>Manage your account and preferences</li>
                    <li>Send order confirmations and shipping updates</li>
                    <li>Provide customer support</li>
                    <li>Process payments securely</li>
                  </ul>
                </Subsection>

                <Subsection title="3.2 To Improve Our Services">
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Analyze usage patterns and trends</li>
                    <li>Improve website functionality and user experience</li>
                    <li>Develop new products and features</li>
                    <li>Conduct internal research and analytics</li>
                  </ul>
                </Subsection>

                <Subsection title="3.3 To Communicate With You">
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Send transactional emails (order confirmations, shipping updates)</li>
                    <li>Respond to your inquiries and requests</li>
                    <li>Send promotional emails (only if you opted in)</li>
                    <li>Notify you of policy changes or important updates</li>
                  </ul>
                </Subsection>

                <Subsection title="3.4 For Security and Legal Compliance">
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Prevent fraud and unauthorized access</li>
                    <li>Comply with legal obligations</li>
                    <li>Enforce our Terms and Conditions</li>
                    <li>Protect our rights and property</li>
                  </ul>
                </Subsection>
              </Section>

              {/* Cookies and Tracking */}
              <Section id="cookies" title="4. Cookies and Tracking Technologies">
                <Subsection title="4.1 What Are Cookies">
                  <p>
                    Cookies are small text files stored on your device that help us provide and
                    improve our services. We use both session cookies (temporary) and persistent
                    cookies (stored until deleted).
                  </p>
                </Subsection>

                <Subsection title="4.2 Types of Cookies We Use">
                  <ul className="list-disc list-inside space-y-2 ml-4">
                    <li>
                      <strong>Essential Cookies:</strong> Required for the website to function
                      properly (login sessions, shopping cart)
                    </li>
                    <li>
                      <strong>Performance Cookies:</strong> Help us understand how visitors use our
                      website
                    </li>
                    <li>
                      <strong>Functional Cookies:</strong> Remember your preferences and settings
                    </li>
                    <li>
                      <strong>Authentication Cookies:</strong> Keep you signed in securely
                    </li>
                  </ul>
                </Subsection>

                <Subsection title="4.3 Managing Cookies">
                  <p>
                    You can control cookies through your browser settings. However, disabling
                    cookies may affect website functionality and your ability to use certain
                    features.
                  </p>
                </Subsection>

                <Subsection title="4.4 Third-Party Tracking">
                  <p>We use the following third-party services:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>
                      <strong>Cloudinary:</strong> For image hosting and optimization
                    </li>
                    <li>
                      <strong>XPay by PostEX:</strong> while you are on the payment step, the
                      payment frame is served by XPay and may set its own cookies or local storage
                      that it needs to process and secure the transaction, under XPay&apos;s own
                      policies (Section 2.4)
                    </li>
                  </ul>
                  <p className="mt-3">
                    We do not load third-party advertising or behavioural-tracking scripts on the
                    checkout page. The checkout path is deliberately kept free of them so that
                    nothing of ours can observe what you type into the payment fields.
                  </p>
                </Subsection>
              </Section>

              {/* Data Sharing */}
              <Section id="data-sharing" title="5. Data Sharing and Disclosure">
                <Subsection title="5.1 We Do NOT Sell Your Data">
                  <p className="font-semibold">
                    We do not sell, rent, or trade your personal information to third parties for
                    marketing purposes.
                  </p>
                </Subsection>

                <Subsection title="5.2 Service Providers">
                  <p>
                    We share information with trusted third-party service providers who assist us
                    in:
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>
                      <strong>Payment Processing:</strong> <strong>XPay by PostEX</strong> — a
                      PCI-DSS certified gateway with EMV-standard tokenization, 3-D Secure
                      authentication and XShield fraud protection. Online payments are processed
                      through it, and the cardholder data it collects never reaches us (Section 2.4)
                    </li>
                    <li>
                      <strong>Email Services:</strong> For sending transactional emails
                    </li>
                    <li>
                      <strong>Delivery Services:</strong> To ship your orders
                    </li>
                    <li>
                      <strong>Cloud Hosting:</strong> For secure data storage
                    </li>
                  </ul>
                  <p className="mt-3">
                    These providers are contractually obligated to protect your data and use it only
                    for the services they provide to us.
                  </p>
                </Subsection>

                <Subsection title="5.3 Legal Requirements">
                  <p>We may disclose your information if required to:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Comply with legal obligations or court orders</li>
                    <li>Protect our rights, property, or safety</li>
                    <li>Investigate fraud or security issues</li>
                    <li>Respond to government requests</li>
                  </ul>
                </Subsection>

                <Subsection title="5.4 Business Transfers">
                  <p>
                    In the event of a merger, acquisition, or sale of assets, your personal
                    information may be transferred to the new owner. We will notify you of any such
                    change.
                  </p>
                </Subsection>
              </Section>

              {/* Data Security */}
              <Section id="data-security" title="6. Data Security">
                <Subsection title="6.1 Security Measures">
                  <p>
                    We implement appropriate technical and organizational measures to protect your
                    personal information:
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>
                      <strong>Encryption:</strong> HTTPS/SSL encryption for data transmission
                    </li>
                    <li>
                      <strong>Secure Storage:</strong> Passwords are hashed using industry-standard
                      algorithms
                    </li>
                    <li>
                      <strong>Access Controls:</strong> Limited access to personal data on a
                      need-to-know basis
                    </li>
                    <li>
                      <strong>Regular Security Audits:</strong> Ongoing monitoring and testing
                    </li>
                    <li>
                      <strong>Cloudflare WAF:</strong> Web Application Firewall for DDoS protection
                    </li>
                    <li>
                      <strong>No cardholder data in our systems:</strong> card and wallet details
                      are collected inside XPay&apos;s PCI-DSS certified payment frame, so our
                      databases and logs contain only the payment result and the gateway&apos;s
                      reference (Section 2.4)
                    </li>
                  </ul>
                </Subsection>

                <Subsection title="6.2 Your Responsibility">
                  <p>You are responsible for:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Keeping your password confidential</li>
                    <li>Logging out after each session on shared devices</li>
                    <li>Notifying us immediately of any unauthorized access</li>
                  </ul>
                </Subsection>

                <Subsection title="6.3 No Absolute Security">
                  <p>
                    While we strive to protect your personal information, no method of transmission
                    over the Internet or electronic storage is 100% secure. We cannot guarantee
                    absolute security.
                  </p>
                </Subsection>
              </Section>

              {/* Your Rights */}
              <Section id="your-rights" title="7. Your Privacy Rights">
                <p>
                  Under Pakistani law and our commitment to privacy, you have the following rights:
                </p>

                <Subsection title="7.1 Access and Correction">
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Access your personal information we hold</li>
                    <li>Request corrections to inaccurate data</li>
                    <li>Update your account information at any time</li>
                  </ul>
                </Subsection>

                <Subsection title="7.2 Deletion">
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Request deletion of your account and personal data</li>
                    <li>
                      We may retain certain information as required by law or for legitimate
                      business purposes
                    </li>
                  </ul>
                </Subsection>

                <Subsection title="7.3 Data Portability">
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Request a copy of your personal data in a structured format</li>
                    <li>Transfer your data to another service provider</li>
                  </ul>
                </Subsection>

                <Subsection title="7.4 Marketing Opt-Out">
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Unsubscribe from marketing emails at any time</li>
                    <li>You will still receive transactional emails (order confirmations, etc.)</li>
                  </ul>
                </Subsection>

                <Subsection title="7.5 Exercising Your Rights">
                  <p>
                    To exercise any of these rights, contact us at{" "}
                    <a
                      href="mailto:info@iqbalbookdepot.com"
                      className="text-primary hover:underline"
                    >
                      info@iqbalbookdepot.com
                    </a>{" "}
                    or call{" "}
                    <a href="tel:+923332359864" className="text-primary hover:underline">
                      +92 333 2359864
                    </a>
                    . We will respond within 30 days.
                  </p>
                </Subsection>
              </Section>

              {/* Data Retention */}
              <Section id="data-retention" title="8. Data Retention">
                <p>We retain your personal information for as long as necessary to:</p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Provide our services to you</li>
                  <li>Comply with legal obligations (tax records, etc.)</li>
                  <li>Resolve disputes and enforce agreements</li>
                  <li>Maintain business records</li>
                </ul>
                <p className="mt-3">
                  <strong>Retention Periods:</strong>
                </p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>
                    <strong>Account Information:</strong> Until account deletion + 90 days
                  </li>
                  <li>
                    <strong>Order History:</strong> 7 years (tax compliance)
                  </li>
                  <li>
                    <strong>Customer Support:</strong> 3 years
                  </li>
                  <li>
                    <strong>Marketing Data:</strong> Until opt-out + 30 days
                  </li>
                </ul>
              </Section>

              {/* Children's Privacy */}
              <Section id="children" title="9. Children's Privacy">
                <p>
                  Our services are not intended for children under 18 years of age. We do not
                  knowingly collect personal information from children. If you are a parent or
                  guardian and believe your child has provided us with personal information, please
                  contact us immediately, and we will delete such information.
                </p>
              </Section>

              {/* Changes to Policy */}
              <Section id="changes" title="10. Changes to This Privacy Policy">
                <p>
                  We may update this Privacy Policy from time to time to reflect changes in our
                  practices, technology, legal requirements, or for other operational reasons.
                </p>
                <p>
                  <strong>How We Notify You:</strong>
                </p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Update the &quot;Last Updated&quot; date at the top of this page</li>
                  <li>Send email notification for material changes</li>
                  <li>Display a prominent notice on our website</li>
                </ul>
                <p className="mt-3">
                  We encourage you to review this Privacy Policy periodically. Your continued use of
                  our services after changes constitutes acceptance of the updated policy.
                </p>
              </Section>

              {/* Contact Information */}
              <Section id="contact" title="11. Contact Us">
                <p>
                  If you have any questions, concerns, or complaints about this Privacy Policy or
                  our data practices, please contact us:
                </p>
                <div className="mt-4 space-y-2">
                  <ContactInfo label="Business Name" value="Iqbal Book Depot" />
                  <ContactInfo
                    label="Address"
                    value="QTR 43/1 4/D Landhi No.6, Alamghir Market, Karachi, Sindh 75160, Pakistan"
                  />
                  <ContactInfo label="Phone" value="+92 333 2359864" />
                  <ContactInfo label="Email" value="info@iqbalbookdepot.com" />
                </div>
                <p className="mt-4">
                  We aim to respond to all privacy-related inquiries within 2-3 business days.
                </p>
              </Section>

              {/* Legal Framework */}
              <div className="mt-12 pt-8 border-t border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Legal Framework</h3>
                <p className="text-sm text-gray-600">
                  This Privacy Policy complies with the following Pakistani laws and regulations:
                </p>
                <ul className="list-disc list-inside space-y-1 ml-4 mt-2 text-sm text-gray-600">
                  <li>Electronic Transactions Ordinance 2002</li>
                  <li>Prevention of Electronic Crimes Act 2016</li>
                  <li>State Bank of Pakistan regulations for electronic payments</li>
                  <li>Applicable consumer protection laws of Pakistan</li>
                </ul>
              </div>

              {/* Footer Note */}
              <div className="mt-8 pt-8 border-t border-gray-200">
                <p className="text-sm text-gray-600 text-center">
                  By using Iqbal Book Depot&apos;s platform and services, you acknowledge that you
                  have read and understood this Privacy Policy.
                </p>
                <p className="text-sm text-gray-600 text-center mt-2">
                  Last Updated: {lastUpdated}
                </p>
                <div className="mt-6 text-center space-x-6">
                  <Link
                    href="/"
                    className="tap-link text-primary hover:text-primary-dark font-medium transition-colors text-sm"
                  >
                    Return to Home
                  </Link>
                  <Link
                    href="/terms-and-conditions"
                    className="text-primary hover:text-primary-dark font-medium transition-colors text-sm"
                  >
                    View Terms & Conditions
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
