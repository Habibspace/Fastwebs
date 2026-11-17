import React from "react";
import { SiteLayout } from "./SiteLayout";

// Privacy page: same structure as the reference design (eyebrow, title, date, intro,
// numbered sections with top rules), on the Fastwebs chrome. Copy follows what Fastwebs
// actually does today and still needs legal review before launch.
const SECTIONS = [
  {
    heading: "1. Information we collect",
    body:
      "The editor does not have accounts yet. The business details you enter, such as your business name, headlines, services, and contact phone and email, are saved in the browser you use.",
  },
  {
    heading: "2. How we use it",
    body:
      "The details you enter are used to show your website in the editor and preview. The editor does not currently send your drafts to our servers.",
  },
  {
    heading: "3. Where your drafts are stored",
    body:
      "Website drafts are saved in your browser's local storage, so they stay on that browser and device. Clearing your browser's site data, or opening the editor in another browser or on another device, removes or hides them.",
  },
  {
    heading: "4. Third-party services",
    body:
      "Pages load fonts from Google Fonts and sample images from third-party image hosts such as Unsplash and Cloudinary. Those services receive standard request information, such as your IP address, when a page loads.",
  },
  {
    heading: "5. Your rights",
    body:
      "You can reset a website to its template copy at any time in the editor. Because drafts are stored in your browser, you can delete them by clearing this site's data in your browser. Account-based data requests will be described here when accounts are available.",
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
        <p className="text-web-small font-web-small text-text-muted">Last updated: November 17, 2026</p>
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
