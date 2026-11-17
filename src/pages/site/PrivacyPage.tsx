import React from "react";
import { SiteLayout } from "./SiteLayout";

// Privacy page: same structure as the reference design (eyebrow, title, date, intro,
// numbered sections with top rules), on the Fastwebs chrome. Copy follows what Fastwebs
// actually does today and still needs legal review before launch.
const SECTIONS = [
  {
    heading: "1. Information we collect",
    body:
      "We collect the account details you give us, such as your name and email address. In the editor we also keep the business details you enter, such as your business name, headlines, services, and contact phone and email.",
  },
  {
    heading: "2. How we use it",
    body:
      "We use your information to run the editor, keep your work, and improve Fastwebs. We never sell your data.",
  },
  {
    heading: "3. Where your drafts are stored",
    body:
      "Website drafts autosave in the browser you use. They are not uploaded to our servers yet, so clearing your browser data removes them.",
  },
  {
    heading: "4. Who we share it with",
    body:
      "We do not share personal information except as needed to run Fastwebs or when the law requires it.",
  },
  {
    heading: "5. Your rights",
    body:
      "You can edit or reset your website at any time. You can also ask us to delete your data. Contact us and we will respond within 30 days.",
  },
];

export default function PrivacyPage() {
  return (
    <SiteLayout>
      <article className="flex w-full max-w-[800px] flex-col items-start gap-6 px-6 pb-12 pt-24 mobile:px-4 mobile:pb-8 mobile:pt-12">
        <span className="text-web-eyebrow font-web-eyebrow uppercase tracking-widest text-text-muted">Legal</span>
        <h1 className="text-web-heading-1 font-web-heading-1 text-text-primary mobile:text-web-heading-2 mobile:font-web-heading-2">
          Privacy Policy
        </h1>
        <p className="text-web-small font-web-small text-text-muted">Last updated: January 12, 2026</p>
        <p className="text-web-body font-web-body text-text-secondary">
          Fastwebs respects your privacy. This policy explains what information we collect, how we use it, and the
          choices you have.
        </p>
      </article>
      <section className="flex w-full max-w-[800px] flex-col items-start gap-10 px-6 pb-24 mobile:gap-8 mobile:px-4 mobile:pb-12">
        {SECTIONS.map((s) => (
          <div key={s.heading} className="flex w-full flex-col items-start gap-3 border-t border-solid border-border-subtle pt-8">
            <h2 className="text-web-heading-3 font-web-heading-3 text-text-primary mobile:text-web-heading-4 mobile:font-web-heading-4">
              {s.heading}
            </h2>
            <p className="text-web-body font-web-body text-text-secondary">{s.body}</p>
          </div>
        ))}
      </section>
    </SiteLayout>
  );
}
