// "Publish" as a demo. Publishing and hosting are not built yet, so nothing here puts a website online. The page shows
// how publishing will work and checks the saved website against what a live site needs. Every check reads the
// website as it is saved; the publish controls are shown disabled, with the reason.

import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { FeatherCheck, FeatherX } from "@subframe/core";
import { Primitives_Button, Primitives_Card, Primitives_FormField } from "@/ui";
import { getTemplate } from "@/templates/registry";
import { getSiteTemplate } from "@/site/template";
import type { SiteDocument } from "@/site/types";
import { browserStore, loadWebsite } from "@/site/editor/websiteStorage";
import { WebsiteRecoveryScreen } from "./WebsiteRecoveryScreen";

interface Check {
  id: string;
  title: string;
  ready: boolean;
  detail: string;
}

/** Every text value the visitor can read or follow: section text, button destinations and the brand's details. */
function visibleValues(doc: SiteDocument): string[] {
  const values: string[] = [doc.brand.name, doc.brand.phone, doc.brand.email];
  for (const s of doc.sections) {
    values.push(...Object.values(s.props));
    for (const b of Object.values(s.buttons ?? {})) values.push(b.link?.value ?? "");
  }
  return values;
}

/** Checks that can be made from the saved content alone. Nothing here is sent or fetched. */
function publishChecks(doc: SiteDocument): Check[] {
  const values = visibleValues(doc);
  const usesDemoPhotos = values.some((v) => /images\.unsplash\.com/.test(v));
  const usesExampleDetails = values.some((v) => /\.example(?:[/?:#]|$)|\(555\) 01/.test(v));
  const template = getSiteTemplate(doc.templateId);
  const policyPages = Object.values(template.pages).filter((p) => p?.reviewNote);

  return [
    {
      id: "contact",
      title: "Contact details",
      ready: Boolean(doc.brand.phone && doc.brand.email),
      detail: doc.brand.phone && doc.brand.email ? "A phone number and email address are set." : "Add a phone number and an email address.",
    },
    {
      id: "photos",
      title: "Photography",
      ready: !usesDemoPhotos,
      detail: usesDemoPhotos
        ? "Demonstration photos are still in use. Replace them with photography you have the right to publish."
        : "No demonstration photos are in use.",
    },
    {
      id: "examples",
      title: "Example details",
      ready: !usesExampleDetails,
      detail: usesExampleDetails
        ? "Example addresses, links or phone numbers are still in place. Replace them with the business's own."
        : "No example addresses, links or phone numbers remain.",
    },
    {
      id: "policies",
      title: "Privacy policy and terms",
      ready: policyPages.length === 0,
      detail:
        policyPages.length === 0
          ? "This template has no policy pages to review."
          : "The policy pages are demonstration text. Have the business review them before publishing.",
    },
  ];
}

export default function PublishDemoPage() {
  const { websiteId = "" } = useParams();
  const loaded = useMemo(() => loadWebsite(browserStore(), websiteId), [websiteId]);

  switch (loaded.kind) {
    case "ok":
      return <PublishDemo websiteId={websiteId} doc={loaded.doc} />;
    case "missing":
      return <WebsiteRecoveryScreen variant="not-found" websiteId={websiteId} />;
    case "unavailable":
      return <WebsiteRecoveryScreen variant="unavailable" />;
    case "unsupported-version":
      return <WebsiteRecoveryScreen variant="unsupported" websiteId={websiteId} raw={loaded.raw} />;
    case "invalid":
      return <WebsiteRecoveryScreen variant="invalid" websiteId={websiteId} raw={loaded.raw} />;
  }
}

function PublishDemo({ websiteId, doc }: { websiteId: string; doc: SiteDocument }) {
  const checks = publishChecks(doc);
  const readyCount = checks.filter((c) => c.ready).length;
  const templateName = getTemplate(doc.templateId)?.name ?? doc.templateId;

  return (
    <div className="flex min-h-screen w-full flex-col items-center bg-surface-subtle">
      <div className="flex w-full max-w-[880px] flex-col gap-8 px-6 py-10 mobile:px-4 mobile:py-6">
        <div className="flex flex-col gap-3">
          <Link to={`/editor/${websiteId}`} className="w-fit text-web-small font-web-small text-text-link underline-offset-2 hover:underline">
            ← Back to editor
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-web-heading-2 font-web-heading-2 text-text-primary">Publish</span>
            <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-web-small font-web-small text-text-secondary">Demo</span>
          </div>
        </div>

        <div role="note" className="rounded-lg border border-solid border-border-subtle bg-surface-page px-5 py-4">
          <span className="text-web-body font-web-body text-text-secondary">
            Publishing is not connected yet. This page shows how publishing will work and checks the website before it goes live.
            Nothing is put online from here.
          </span>
        </div>

        <div className="grid w-full grid-cols-2 gap-6 mobile:grid-cols-1">
          <Primitives_Card className="w-full" variant="surface-page" density="spacious" bordered={true}>
            <div className="flex w-full flex-col gap-5">
              <div className="flex flex-col gap-1">
                <span className="text-web-heading-4 font-web-heading-4 text-text-primary">{doc.brand.name}</span>
                <span className="text-web-small font-web-small text-text-muted">
                  {templateName} · {doc.sections.length} sections
                </span>
              </div>
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-web-small font-web-small font-medium text-text-primary">Before you publish</span>
                  <span className="text-web-small font-web-small text-text-muted">
                    {readyCount} of {checks.length} ready
                  </span>
                </div>
                <ul className="flex w-full flex-col gap-4">
                  {checks.map((c) => (
                    <li key={c.id} className="flex items-start gap-3">
                      <span
                        aria-hidden
                        className={`mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full ${
                          c.ready ? "bg-surface-brand text-text-inverse" : "border border-solid border-border-strong text-text-muted"
                        }`}
                      >
                        {c.ready ? <FeatherCheck className="h-3 w-3" /> : <FeatherX className="h-3 w-3" />}
                      </span>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-web-body font-web-body text-text-primary">
                          {c.title}
                          <span className="sr-only">{c.ready ? ", ready" : ", needs attention"}</span>
                        </span>
                        <span className="text-web-small font-web-small text-text-secondary">{c.detail}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Primitives_Card>

          <Primitives_Card className="w-full" variant="surface-page" density="spacious" bordered={true}>
            <div className="flex w-full flex-col gap-5">
              <span className="text-web-heading-4 font-web-heading-4 text-text-primary">Publish the website</span>
              <Primitives_FormField label="Web address" helpText="Available once hosting is connected.">
                <Primitives_FormField.Input placeholder="yourbusiness.com" value="" disabled />
              </Primitives_FormField>
              <Primitives_Button variant="primary" size="medium" disabled>
                Publish
              </Primitives_Button>
              <span className="text-web-small font-web-small text-text-muted">
                Publishing will be available once hosting is connected. Until then, put the site live with your own host and mark it
                as published from the dashboard.
              </span>
            </div>
          </Primitives_Card>
        </div>
      </div>
    </div>
  );
}
