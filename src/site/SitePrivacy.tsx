// Privacy page for a template site. Body copy and layout come from the reference design;
// the site's own header and footer wrap it (see SiteFramePage). Uses theme tokens, so it follows
// the site's light or dark theme.

import React from "react";
import { getThemeClass } from "./themes";
import type { SiteDocument } from "./types";

const SECTIONS = [
  {
    heading: "1. Information we collect",
    body:
      "We collect your name, contact details, date of birth, insurance details, dental and medical history, X-rays and treatment notes when you book or visit us. Our website also collects basic analytics such as pages viewed and device type.",
  },
  {
    heading: "2. How we use it",
    body:
      "We use your information to provide and plan treatment, schedule appointments, send reminders, process payments and insurance claims, and meet our legal obligations. We never sell your data.",
  },
  {
    heading: "3. Who we share it with",
    body:
      "We share records only with your insurer, referred specialists, dental laboratories and payment processors, and only as needed for your care. Each is bound by confidentiality obligations.",
  },
  {
    heading: "4. Storage and security",
    body:
      "Records are stored in encrypted systems with restricted access. We keep clinical records for the period required by law and then securely delete them.",
  },
  {
    heading: "5. Your rights",
    body:
      "You may request a copy of your records, ask us to correct them, or opt out of reminder messages at any time. Contact us at privacy@smithdental.com and we will respond within 30 days.",
  },
];

export function SitePrivacy({ doc }: { doc: SiteDocument }) {
  return (
    <div className={`${getThemeClass(doc)} flex w-full flex-col items-center bg-surface-page`}>
      <article className="flex w-full max-w-[800px] flex-col items-start gap-6 px-16 pb-12 pt-24 mobile:px-4 mobile:pb-8 mobile:pt-12">
        <span className="text-web-eyebrow font-web-eyebrow uppercase tracking-widest text-text-muted">Legal</span>
        <h1 className="text-web-heading-1 font-web-heading-1 text-text-primary mobile:text-web-heading-2 mobile:font-web-heading-2">
          Privacy Policy
        </h1>
        <p className="text-web-small font-web-small text-text-muted">Last updated: January 12, 2026</p>
        <p className="text-web-body font-web-body text-text-secondary">
          {doc.brand.name} respects your privacy. This policy explains what personal and health information we collect,
          how we use it, and the choices you have.
        </p>
      </article>
      <section className="flex w-full max-w-[800px] flex-col items-start gap-10 px-16 pb-24 mobile:gap-8 mobile:px-4 mobile:pb-12">
        {SECTIONS.map((s) => (
          <div key={s.heading} className="flex w-full flex-col items-start gap-3 border-t border-solid border-border-subtle pt-8">
            <h2 className="text-web-heading-3 font-web-heading-3 text-text-primary mobile:text-web-heading-4 mobile:font-web-heading-4">
              {s.heading}
            </h2>
            <p className="text-web-body font-web-body text-text-secondary">{s.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
