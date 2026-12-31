import { useMemo } from "react";
import { inspectDemoReadiness } from "../../v3/readiness";
import type { WebsiteDocumentV3 } from "../../v3/types";

/** Nonblocking for private drafts. No external checks or live service activation. */
export function V3ReadinessReview({ doc }: { doc: WebsiteDocumentV3 }) {
  const issues = useMemo(() => inspectDemoReadiness(doc), [doc]);
  const errors = issues.filter(issue => issue.severity === "error").length;
  const warnings = issues.length - errors;
  if (!issues.length) return (
    <p className="text-[12px] leading-relaxed text-text-muted">
      No local content issues flagged. Verify business details, claims, asset rights and external destinations before launch.
    </p>
  );
  return (
    <details className="rounded-lg border border-solid border-border-subtle bg-surface-subtle px-3 py-2 text-[12px] leading-relaxed text-text-secondary">
      <summary className="cursor-pointer font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
        Content review: {errors ? `${errors} launch ${errors === 1 ? "blocker" : "blockers"} · ` : ""}
        {warnings} {warnings === 1 ? "warning" : "warnings"}
      </summary>
      <p className="mt-2 text-text-muted">
        Draft previews remain shareable. Fix launch blockers before going live and review warnings with the client.
        These checks use saved content only; external links, real claims and asset rights are not authenticated here.
      </p>
      <ul className="mt-2 max-h-72 space-y-2 overflow-y-auto pr-1">
        {issues.map((issue, index) => {
          const page = doc.pages.find(p => p.id === issue.pageId);
          return (
            <li key={index} className="border-t border-solid border-border-subtle pt-2">
              <span className="block font-medium text-text-primary">
                {issue.severity === "error" ? "Launch blocker" : "Review"}: {issue.label}
              </span>
              {page ? <span className="block text-text-muted">{page.title}{issue.sectionId ? ` · ${issue.sectionId}` : ""}</span> : null}
              <span>{issue.detail}</span>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
