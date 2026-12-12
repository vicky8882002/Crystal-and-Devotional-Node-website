import {useState} from 'react';

type PolicyTab = 'privacy' | 'terms' | 'shipping' | 'refund';

interface PoliciesPageProps {
  websiteName?: string;
}

export function PoliciesPage({websiteName = 'Advitya Sanatani Store'}: PoliciesPageProps) {
  const [tab, setTab] = useState<PolicyTab>('privacy');

  return (
    <main className="w-full px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto py-12 space-y-8">
      <div>
        <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#9A6F26] mb-1.5">
          Store Governance &amp; Assurances
        </p>
        <h1 className="font-display text-4xl font-semibold text-[#1F1A16]">
          {websiteName} — Policies &amp; Terms
        </h1>
      </div>

      <div className="flex flex-wrap gap-1.5 p-1 bg-[#F3ECE1] border border-[#E4D9C8] rounded-lg w-fit">
        {(
          [
            ['privacy', 'Privacy Policy'],
            ['terms', 'Terms & Conditions'],
            ['shipping', 'Shipping Policy'],
            ['refund', 'Returns & Authenticity'],
          ] as Array<[PolicyTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === key ? 'bg-white text-[#7A241D] shadow-xs' : 'text-[#6B5E52] hover:text-[#1F1A16]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <article className="bg-white border border-[#E4D9C8] rounded-xl p-8 space-y-4 text-sm text-[#4A3F35] leading-relaxed">
        {tab === 'privacy' && (
          <>
            <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">Privacy Policy</h2>
            <p>
              {websiteName} collects only the customer details required to process orders,
              perform optional Sankalp pujas, arrange courier delivery, and send order
              or restock notifications requested by you.
            </p>
            <p>
              All online payments are processed via PCI-DSS compliant Indian payment gateways
              (Razorpay, Cashfree, PhonePe, Paytm, PayU, Instamojo). We never store raw card numbers
              or UPI PINs on our servers. Passwords are stored exclusively using salted cryptographic
              hashing (`scrypt`).
            </p>
          </>
        )}

        {tab === 'terms' && (
          <>
            <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
              Terms &amp; Conditions
            </h2>
            <p>
              All Rudraksha beads, Karungali malas, Sphatik crystals, and hand-cast Chola brass
              idols are natural or artisan-crafted items. Slight organic variations in grain,
              weight, or antique patina are hallmarks of genuine handcrafted materials rather than
              defects.
            </p>
            <p>
              Base catalog prices are maintained in Indian Rupees (INR). Foreign currency displays
              (USD, EUR, GBP) reflect live conversion rates configured in our store panel. Prepaid
              promotional gifts (such as the complimentary 5 Mukhi Nepali Rudraksha) apply strictly
              to completed online prepaid orders.
            </p>
          </>
        )}

        {tab === 'shipping' && (
          <>
            <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
              Fast &amp; Secure Shipping Policy — National &amp; International
            </h2>
            <p>
              Orders are dispatched within 24–48 business hours from our origin fulfillment hubs via
              verified national and international courier partners (BlueDart, Delhivery, DTDC,
              Xpressbees, India Post, DHL, FedEx &amp; UPS). Standard domestic delivery takes 2–6
              business days and international air express takes 5–9 business days depending on your
              PIN or postal code.
            </p>
            <p>
              Every parcel is insured against transit breakage. You receive an automated email with
              your courier AWB tracking number upon dispatch, which can also be checked anytime on
              the Track Order page.
            </p>
          </>
        )}

        {tab === 'refund' && (
          <>
            <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
              Returns, Refunds &amp; Lab Authenticity Guarantee
            </h2>
            <p>
              Every Rudraksha bead carries a lifetime authenticity guarantee backed by an
              independent laboratory certificate. In the rare event of transit damage or an
              incorrect item, share an unboxing video within 48 hours of delivery for a free
              replacement or full refund.
            </p>
            <p>
              Prepaid refunds are credited back to your original UPI, card, or netbanking source
              within 5–7 business days.
            </p>
          </>
        )}
      </article>
    </main>
  );
}
