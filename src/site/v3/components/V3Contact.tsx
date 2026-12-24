import { enquiryFormId } from "../../forms/catalogue";
import { chooseWhatsApp, EnquiryConsent, usePublishedEnquiry } from "../../forms/usePublishedEnquiry";
// Client-facing v3 Contact components (Milestone 3C):
// - core.contact/studio-directory: Editorial contact index reusing doc.brand fields with optional photograph
// - core.contact/editorial-enquiry: Accessible client-side enquiry form preview with validation and demonstration notice
// - core.contact/multi-office: Multi-column office and opening hours directory

import type React from "react";
import { useId, useState } from "react";
import { hasV3MediaSource } from "../blueprint";
import {
  defaultContactRowLabel,
  readContactRows,
  resolveContactRow,
  type ResolvedContactRow,
} from "../contactRows";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3, MediaAssetV3, PageDocumentV3, WebsiteDocumentV3 } from "../types";
import { V3_MEDIA_SIZES } from "../mediaSizes";
import { V3Button, type V3ButtonEnv } from "./V3Button";
import { V3Link, type V3LinkProps } from "./V3Link";
import { V3ContactEnquiryCard } from "./V3ContactEnquiryCard";
import { V3Media } from "./V3Media";

function readText(data: Record<string, unknown>, key: string): string {
  const val = data[key];
  return typeof val === "string" ? val : "";
}

function asLinkTarget(value: unknown): LinkTargetV3 | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const obj = value as Record<string, unknown>;
  if (typeof obj.type !== "string" || typeof obj.value !== "string") return undefined;
  if (!obj.value.trim()) return undefined;
  return obj as unknown as LinkTargetV3;
}

function hasRenderableMedia(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return hasV3MediaSource(value as MediaAssetV3);
}

function readContactItems(value: unknown): ListItemV3[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (entry): entry is ListItemV3 =>
      Boolean(entry) &&
      typeof entry === "object" &&
      !Array.isArray(entry) &&
      typeof (entry as { id?: unknown }).id === "string",
  );
}

function renderContactValueSpan(
  resolved: ResolvedContactRow,
  origIdx: number,
  className?: string,
) {
  switch (resolved.source) {
    case "email":
      return (
        <span data-v3-field="brand.email" className={className}>
          {resolved.rawValue}
        </span>
      );
    case "phone":
      return (
        <span data-v3-field="brand.phone" className={className}>
          {resolved.rawValue}
        </span>
      );
    case "address":
      return (
        <span data-v3-field="brand.address" className={className}>
          {resolved.rawValue}
        </span>
      );
    case "hours":
      return (
        <span data-v3-field="brand.hours" className={className}>
          {resolved.rawValue}
        </span>
      );
    case "linkedin":
    case "instagram":
    case "facebook":
      return <span className={className}>{resolved.rawValue}</span>;
    case "custom":
      return (
        <span data-v3-field={`contactRows[${origIdx}].value`} className={className}>
          {resolved.rawValue}
        </span>
      );
  }
}

function renderContactRowDefinition(
  resolved: ResolvedContactRow,
  origIdx: number,
  variant: "editorial-enquiry" | "studio-directory",
  linkEnv: {
    doc: WebsiteDocumentV3;
    page: PageDocumentV3;
    interactive: boolean;
    onNavigate?: V3LinkProps["onNavigate"];
  },
) {
  const hasLabel = Boolean(resolved.label.trim());
  const isBreakAll = resolved.source === "email" || Boolean(resolved.link);

  if (variant === "editorial-enquiry") {
    if (resolved.link) {
      return (
        <dd className={hasLabel ? "" : "sm:col-span-2"}>
          <V3Link
            target={resolved.link}
            doc={linkEnv.doc}
            currentPageId={linkEnv.page.id}
            interactive={linkEnv.interactive}
            onNavigate={linkEnv.onNavigate}
            className="text-[var(--v3-text)] underline-offset-4 hover:underline"
          >
            {renderContactValueSpan(resolved, origIdx, "whitespace-pre-line break-words")}
          </V3Link>
        </dd>
      );
    }
    return (
      <dd
        className={`whitespace-pre-line text-[var(--v3-text)] ${
          hasLabel ? "sm:text-right" : ""
        }`}
      >
        {renderContactValueSpan(resolved, origIdx, "whitespace-pre-line break-words")}
      </dd>
    );
  }

  const colSpanClass = hasLabel ? "sm:col-span-8" : "sm:col-span-12";
  if (resolved.link) {
    return (
      <dd className={colSpanClass}>
        <V3Link
          target={resolved.link}
          doc={linkEnv.doc}
          currentPageId={linkEnv.page.id}
          interactive={linkEnv.interactive}
          onNavigate={linkEnv.onNavigate}
          className={`inline-flex min-h-[44px] items-center ${
            isBreakAll ? "break-all" : ""
          } text-base text-[var(--v3-text)] transition-colors hover:text-[var(--v3-accent)]`}
        >
          {renderContactValueSpan(resolved, origIdx, "whitespace-pre-line")}
        </V3Link>
      </dd>
    );
  }

  const textStyleClass =
    resolved.source === "hours"
      ? "whitespace-pre-line text-sm leading-[1.65] text-[var(--v3-text-muted)] sm:text-base"
      : "whitespace-pre-line text-base leading-[1.6] text-[var(--v3-text)]";

  return (
    <dd className={`${colSpanClass} ${textStyleClass}`}>
      {renderContactValueSpan(resolved, origIdx, "whitespace-pre-line")}
    </dd>
  );
}

interface EnquiryFormState {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

interface EnquiryValidationErrors {
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
}

function validateEnquiryState(
  state: EnquiryFormState,
  requirePhone: boolean,
): EnquiryValidationErrors {
  const errors: EnquiryValidationErrors = {};
  if (!state.name.trim()) {
    errors.name = "Please enter your name.";
  }
  const trimmedEmail = state.email.trim();
  if (!trimmedEmail) {
    errors.email = "Please enter an email address.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = "Please enter a valid email address.";
  }
  if (requirePhone && !state.phone.trim()) {
    errors.phone = "Please provide a telephone number.";
  }
  if (!state.message.trim()) {
    errors.message = "Please describe your project or enquiry.";
  }
  return errors;
}

export function V3Contact(props: V3SectionRenderProps) {
  const baseId = useId();
  const [formState, setFormState] = useState<EnquiryFormState>({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [errors, setErrors] = useState<EnquiryValidationErrors>({});
  const [demoValidated, setDemoValidated] = useState(false);

  const publicForm = usePublishedEnquiry(props.context.publishedEnquiries, props.context.doc.websiteId, enquiryFormId(props.context.page.id, props.section.id), props.context.interactive);

  if (props.variant.id === "enquiry-card") {
    return <V3ContactEnquiryCard {...props} />;
  }
  const { section, variant, context } = props;
  const { doc, page, interactive, onNavigate } = context;

  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const body = interpolateBrandTokens(readText(section.data, "body"), doc.brand);
  const showEyebrow = section.options?.showEyebrow !== false && Boolean(eyebrow.trim());
  const showEyebrowRule = section.options?.showEyebrowRule !== false;

  if (variant.id === "editorial-enquiry") {
    const showBrandDetails = section.options?.showBrandDetails !== false;
    const showPhoneField = section.options?.showPhoneField !== false;
    const requirePhone = section.options?.requirePhone === true;
    const showSubjectField = section.options?.showSubjectField !== false;

    const resolvedRows = showBrandDetails
      ? readContactRows(section)
          .map((row, origIdx) => ({
            row,
            origIdx,
            resolved: resolveContactRow(row, doc, page.id),
          }))
          .filter((entry) => Boolean(entry.resolved.value))
      : [];

    const nameLabel = readText(section.data, "nameLabel") || "Your Name";
    const emailLabel = readText(section.data, "emailLabel") || "Email Address";
    const phoneLabel = readText(section.data, "phoneLabel") || "Telephone";
    const subjectLabel = readText(section.data, "subjectLabel") || "Project Scope or Timeline";
    const messageLabel = readText(section.data, "messageLabel") || "Project Brief";
    const submitLabel = readText(section.data, "submitLabel") || "Validate Enquiry Preview";
    const demoNotice = interpolateBrandTokens(
      readText(section.data, "demoNotice") ||
        "Demonstration preview only — this form does not send or store enquiries.",
      doc.brand,
    );

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const nextErrors = validateEnquiryState(formState, showPhoneField && requirePhone);
      setErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) {
        setDemoValidated(false);
        return;
      }
      const submitted = { ...formState, phone: showPhoneField ? formState.phone : undefined, subject: showSubjectField ? formState.subject : undefined };
      if (chooseWhatsApp(event,publicForm.whatsapp,publicForm.active)) {
        publicForm.openWhatsApp(submitted);
        return;
      }
      if (publicForm.active) {
        void publicForm.submit(event, submitted);
        return;
      }
      if (publicForm.published) return;
      setDemoValidated(true);
    };

    const noticeId = `${baseId}-demo-notice`;
    const inputClass =
      "min-h-[44px] w-full border border-[var(--v3-border-strong)] bg-[var(--v3-bg)] px-3.5 py-2.5 text-sm text-[var(--v3-text)] placeholder:text-[var(--v3-text-muted)]/60 transition-colors focus:border-[var(--v3-accent)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--v3-accent)]";

    return (
      <section
        id={section.id}
        data-v3-section-id={section.id}
        data-v3-section-type={section.type}
        data-v3-section-variant={section.variant}
        data-v3-role="body"
        style={{ paddingBlock: "var(--v3-section-py)" }}
        className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
      >
        <div className="mx-auto grid w-full max-w-[var(--v3-content-max)] grid-cols-1 gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:gap-16 lg:px-12">
          <div className="lg:col-span-5">
            {showEyebrow ? (
              <div className="mb-4 flex items-center gap-3">
                {showEyebrowRule ? (
                  <span data-v3-decoration="showEyebrowRule" className="h-[1px] w-7 bg-[var(--v3-accent)]" aria-hidden="true" />
                ) : null}
                <p
                  data-v3-field="eyebrow"
                  className="text-xs font-medium uppercase tracking-[0.17em] text-[var(--v3-accent)]"
                >
                  {eyebrow}
                </p>
              </div>
            ) : null}

            <h2
              data-v3-field="heading"
              style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
              className="max-w-[16ch] whitespace-pre-line text-[clamp(2rem,3.6vw,3.15rem)] font-normal leading-[1.09] tracking-[-0.022em]"
            >
              {heading}
            </h2>

            {body.trim() ? (
              <p
                data-v3-field="body"
                className="mt-5 max-w-[44ch] text-sm leading-[1.7] text-[var(--v3-text-muted)] sm:text-base whitespace-pre-line"
              >
                {body}
              </p>
            ) : null}

            {resolvedRows.length > 0 ? (
              <dl className="mt-8 divide-y divide-[var(--v3-border)] border-y border-[var(--v3-border)] text-sm">
                {resolvedRows.map(({ row, origIdx, resolved }) => (
                  <div
                    key={row.id}
                    data-v3-item-id={row.id}
                    className="flex flex-col gap-1 py-3.5 sm:flex-row sm:justify-between sm:gap-4"
                  >
                    {resolved.label.trim() ? (
                      <dt className="text-[11px] uppercase tracking-[0.14em] text-[var(--v3-text-muted)]">
                        <span data-v3-field={`contactRows[${origIdx}].label`}>{resolved.label}</span>
                      </dt>
                    ) : (
                      <dt className="sr-only">{defaultContactRowLabel(resolved.source)}</dt>
                    )}
                    {renderContactRowDefinition(resolved, origIdx, "editorial-enquiry", {
                      doc,
                      page,
                      interactive,
                      onNavigate,
                    })}
                  </div>
                ))}
              </dl>
            ) : null}

            {!publicForm.published && (
            <div
              id={noticeId}
              data-v3-field="demoNotice"
              data-v3-demo-notice="true"
              className="mt-6 whitespace-pre-line border border-[var(--v3-border)] bg-[var(--v3-surface)] px-4 py-3 text-xs leading-[1.6] text-[var(--v3-text-muted)]"
            >
              {demoNotice}
            </div>
            )}
          </div>

          <div className="lg:col-span-7">
            <form
              noValidate
              onSubmit={handleSubmit}
              aria-describedby={publicForm.published ? undefined : noticeId}
              className="border border-[var(--v3-border)] bg-[var(--v3-surface)] p-6 sm:p-8 lg:p-10"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={`${baseId}-name`}
                    className="mb-1.5 block text-xs font-medium uppercase tracking-[0.12em] text-[var(--v3-text)]"
                  >
                    <span data-v3-field="nameLabel">{nameLabel}</span>{" "}
                    <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id={`${baseId}-name`}
                    name="name"
                    type="text"
                    required
                    aria-required="true"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? `${baseId}-name-err` : undefined}
                    value={formState.name}
                    onChange={(e) => {
                      setFormState((s) => ({ ...s, name: e.target.value }));
                      if (errors.name) setErrors((er) => ({ ...er, name: undefined }));
                    }}
                    placeholder="Claire Beaumont"
                    className={inputClass}
                  />
                  {errors.name ? (
                    <p
                      id={`${baseId}-name-err`}
                      role="alert"
                      className="mt-1.5 text-xs text-[var(--v3-accent)]"
                    >
                      {errors.name}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor={`${baseId}-email`}
                    className="mb-1.5 block text-xs font-medium uppercase tracking-[0.12em] text-[var(--v3-text)]"
                  >
                    <span data-v3-field="emailLabel">{emailLabel}</span>{" "}
                    <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id={`${baseId}-email`}
                    name="email"
                    type="email"
                    required
                    aria-required="true"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? `${baseId}-email-err` : undefined}
                    value={formState.email}
                    onChange={(e) => {
                      setFormState((s) => ({ ...s, email: e.target.value }));
                      if (errors.email) setErrors((er) => ({ ...er, email: undefined }));
                    }}
                    placeholder="claire@studio.example"
                    className={inputClass}
                  />
                  {errors.email ? (
                    <p
                      id={`${baseId}-email-err`}
                      role="alert"
                      className="mt-1.5 text-xs text-[var(--v3-accent)]"
                    >
                      {errors.email}
                    </p>
                  ) : null}
                </div>

                {showPhoneField ? (
                  <div className={showSubjectField ? "" : "sm:col-span-2"}>
                    <label
                      htmlFor={`${baseId}-phone`}
                      className="mb-1.5 block text-xs font-medium uppercase tracking-[0.12em] text-[var(--v3-text)]"
                    >
                      <span data-v3-field="phoneLabel">{phoneLabel}</span>
                      {requirePhone ? <span aria-hidden="true"> *</span> : null}
                    </label>
                    <input
                      id={`${baseId}-phone`}
                      name="phone"
                      type="tel"
                      required={requirePhone}
                      aria-required={requirePhone ? "true" : undefined}
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? `${baseId}-phone-err` : undefined}
                      value={formState.phone}
                      onChange={(e) => {
                        setFormState((s) => ({ ...s, phone: e.target.value }));
                        if (errors.phone) setErrors((er) => ({ ...er, phone: undefined }));
                      }}
                      placeholder="+1 (503) 555-0194"
                      className={inputClass}
                    />
                    {errors.phone ? (
                      <p
                        id={`${baseId}-phone-err`}
                        role="alert"
                        className="mt-1.5 text-xs text-[var(--v3-accent)]"
                      >
                        {errors.phone}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {showSubjectField ? (
                  <div className={showPhoneField ? "" : "sm:col-span-2"}>
                    <label
                      htmlFor={`${baseId}-subject`}
                      data-v3-field="subjectLabel"
                      className="mb-1.5 block text-xs font-medium uppercase tracking-[0.12em] text-[var(--v3-text)]"
                    >
                      {subjectLabel}
                    </label>
                    <input
                      id={`${baseId}-subject`}
                      name="subject"
                      type="text"
                      value={formState.subject}
                      onChange={(e) => setFormState((s) => ({ ...s, subject: e.target.value }))}
                      placeholder="New residence · Autumn 2026"
                      className={inputClass}
                    />
                  </div>
                ) : null}
              </div>

              <div className="mt-5">
                <label
                  htmlFor={`${baseId}-message`}
                  className="mb-1.5 block text-xs font-medium uppercase tracking-[0.12em] text-[var(--v3-text)]"
                >
                  <span data-v3-field="messageLabel">{messageLabel}</span>{" "}
                  <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id={`${baseId}-message`}
                  name="message"
                  rows={5}
                  required
                  aria-required="true"
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? `${baseId}-message-err` : undefined}
                  value={formState.message}
                  onChange={(e) => {
                    setFormState((s) => ({ ...s, message: e.target.value }));
                    if (errors.message) setErrors((er) => ({ ...er, message: undefined }));
                  }}
                  placeholder="Share site location, approximate programme, and preferred timeframe."
                  className="w-full border border-[var(--v3-border-strong)] bg-[var(--v3-bg)] px-3.5 py-2.5 text-sm leading-[1.6] text-[var(--v3-text)] placeholder:text-[var(--v3-text-muted)]/60 transition-colors focus:border-[var(--v3-accent)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--v3-accent)]"
                />
                {errors.message ? (
                  <p
                    id={`${baseId}-message-err`}
                    role="alert"
                    className="mt-1.5 text-xs text-[var(--v3-accent)]"
                  >
                    {errors.message}
                  </p>
                ) : null}
              </div>

              {publicForm.active && <EnquiryConsent state={publicForm.state} />}
              <div className="mt-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                {(!publicForm.published || publicForm.active) && <button
                  type="submit"
                  disabled={publicForm.active && (publicForm.state === "sending" || publicForm.state === "success")}
                  data-v3-field="submitLabel"
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center bg-[var(--v3-primary)] px-6 py-2.5 text-xs font-medium uppercase tracking-[0.15em] text-[var(--v3-on-primary)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v3-accent)]"
                >
                  {publicForm.active && /^validate.*preview$/i.test(submitLabel) ? "Send enquiry" : submitLabel}
                </button>}
                {publicForm.whatsapp && <button type="submit" data-enquiry-channel="whatsapp"
                  className="inline-flex min-h-[44px] items-center border border-[var(--v3-border-strong)] px-4 text-xs font-medium uppercase focus-visible:outline-2 focus-visible:outline-[var(--v3-accent)]">Continue in WhatsApp</button>}
                {publicForm.whatsapp && <small className="text-[var(--v3-text-muted)]">Review and send your message in WhatsApp.</small>}
                {!publicForm.published && <span className="text-[11px] uppercase tracking-[0.1em] text-[var(--v3-text-muted)]">Preview validation only · No transmission</span>}
                {publicForm.published && !publicForm.active && !publicForm.whatsapp && <span role="status">This form is unavailable. Please use our contact details.</span>}
              </div>

              {!publicForm.published && demoValidated ? (
                <div
                  role="status"
                  data-v3-demo-submitted="true"
                  className="mt-5 border border-[var(--v3-border-strong)] bg-[var(--v3-bg)] px-4 py-3.5 text-xs leading-[1.65] text-[var(--v3-text)]"
                >
                  <p className="font-medium">
                    Preview check passed — this enquiry was not transmitted or stored.
                  </p>
                  <p className="mt-1 text-[var(--v3-text-muted)]">
                    {demoNotice}
                  </p>
                </div>
              ) : null}
            </form>
          </div>
        </div>
      </section>
    );
  }

  if (variant.id === "multi-office") {
    const items = readContactItems(section.data.items);
    const cols = Math.min(4, Math.max(2, Number(section.options?.columns ?? 4)));
    const columnsClass =
      cols === 2
        ? "sm:grid-cols-2"
        : cols === 3
          ? "sm:grid-cols-2 lg:grid-cols-3"
          : "sm:grid-cols-2 lg:grid-cols-4";

    return (
      <section
        id={section.id}
        data-v3-section-id={section.id}
        data-v3-section-type={section.type}
        data-v3-section-variant={section.variant}
        data-v3-role="body"
        style={{ paddingBlock: "var(--v3-section-py)" }}
        className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
      >
        <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
          {(showEyebrow || heading.trim()) ? (
            <div className="mb-10 max-w-2xl">
              {showEyebrow ? (
                <div className="mb-4 flex items-center gap-3">
                  {showEyebrowRule ? (
                    <span data-v3-decoration="showEyebrowRule" className="h-[1px] w-7 bg-[var(--v3-accent)]" aria-hidden="true" />
                  ) : null}
                  <p
                    data-v3-field="eyebrow"
                    className="text-xs font-medium uppercase tracking-[0.17em] text-[var(--v3-accent)]"
                  >
                    {eyebrow}
                  </p>
                </div>
              ) : null}

              {heading.trim() ? (
                <h2
                  data-v3-field="heading"
                  style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                  className="whitespace-pre-line text-[clamp(1.8rem,3.2vw,2.7rem)] font-medium leading-[1.1] tracking-[-0.02em]"
                >
                  {heading}
                </h2>
              ) : null}
            </div>
          ) : null}

          <div className={`grid grid-cols-1 gap-x-8 gap-y-10 ${columnsClass}`}>
            {items.map((item, idx) => {
              const title =
                typeof item.title === "string" ? interpolateBrandTokens(item.title, doc.brand) : "";
              const line1 =
                typeof item.line1 === "string" ? interpolateBrandTokens(item.line1, doc.brand) : "";
              const line2 =
                typeof item.line2 === "string" ? interpolateBrandTokens(item.line2, doc.brand) : "";
              const line3 =
                typeof item.line3 === "string" ? interpolateBrandTokens(item.line3, doc.brand) : "";

              return (
                <div
                  key={item.id}
                  data-v3-item-id={item.id}
                  className="border-t border-[var(--v3-border-strong)] pt-5"
                >
                  <h3
                    data-v3-field={`items[${idx}].title`}
                    className="whitespace-pre-line text-xs font-semibold uppercase tracking-[0.16em] text-[var(--v3-accent)]"
                  >
                    {title}
                  </h3>
                  <div className="mt-3.5 space-y-1.5 text-sm leading-[1.6] text-[var(--v3-text)]">
                    {line1 ? (
                      <p data-v3-field={`items[${idx}].line1`} className="whitespace-pre-line">
                        {line1}
                      </p>
                    ) : null}
                    {line2 ? (
                      <p
                        data-v3-field={`items[${idx}].line2`}
                        className="whitespace-pre-line text-[var(--v3-text-muted)]"
                      >
                        {line2}
                      </p>
                    ) : null}
                    {line3 ? (
                      <p
                        data-v3-field={`items[${idx}].line3`}
                        className="break-all text-[var(--v3-text-muted)]"
                      >
                        {line3}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  // Studio directory and editorial contact share the same data and link controls.
  const editorial = variant.id === "editorial-contact";
  const showPhoto = section.options?.showPhoto !== false && hasRenderableMedia(section.data.media);
  const resolvedRows = readContactRows(section)
    .map((row, origIdx) => ({
      row,
      origIdx,
      resolved: resolveContactRow(row, doc, page.id),
    }))
    .filter((entry) => Boolean(entry.resolved.value));

  const directionsLabel = readText(section.data, "directionsLabel");
  const directionsLink = asLinkTarget(section.data.directionsLink);
  const ctaSlot = variant.buttons?.find((b) => b.id === "cta");
  const buttonEnv: V3ButtonEnv = {
    section,
    variant,
    doc,
    currentPageId: page.id,
    interactive,
    onNavigate,
  };
  const hasDetails = showPhoto || resolvedRows.length > 0;
  const hasActions = Boolean((ctaSlot && readText(section.data, "ctaLabel").trim()) || (directionsLink && directionsLabel.trim()));

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      style={{ paddingBlock: "var(--v3-section-py)" }}
      className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
    >
      <div className={editorial
        ? "mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12"
        : "mx-auto grid w-full max-w-[var(--v3-content-max)] grid-cols-1 gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:items-start lg:gap-16 lg:px-12"}>
        <div className={editorial ? "mx-auto max-w-3xl text-center" : "lg:col-span-5"}>
          {showEyebrow ? (
            <div className={`mb-4 flex items-center gap-3${editorial ? " justify-center" : ""}`}>
              {showEyebrowRule ? (
                <span data-v3-decoration="showEyebrowRule" className="h-[1px] w-7 bg-[var(--v3-accent)]" aria-hidden="true" />
              ) : null}
              <p
                data-v3-field="eyebrow"
                className="text-xs font-medium uppercase tracking-[0.17em] text-[var(--v3-accent)]"
              >
                {eyebrow}
              </p>
            </div>
          ) : null}

          <h2
            data-v3-field="heading"
            style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
            className={editorial
              ? "mx-auto max-w-[19ch] whitespace-pre-line break-words text-[clamp(2.25rem,6vw,4.5rem)] leading-[1.03] tracking-[-0.04em]"
              : "max-w-[16ch] whitespace-pre-line text-[clamp(2rem,3.6vw,3.15rem)] font-normal leading-[1.09] tracking-[-0.022em]"}
          >
            {heading}
          </h2>

          {body.trim() ? (
            <p
              data-v3-field="body"
              className={`mt-5 max-w-[44ch] whitespace-pre-line text-sm leading-[1.7] text-[var(--v3-text-muted)] sm:text-base${editorial ? " mx-auto break-words" : ""}`}
            >
              {body}
            </p>
          ) : null}

          {!editorial || hasActions ? (
          <div className={`mt-8 flex flex-wrap items-center gap-5${editorial ? " justify-center" : ""}`}>
            {ctaSlot ? <V3Button slot={ctaSlot} env={buttonEnv} motion={editorial ? "subtle-press" : undefined} /> : null}
            {directionsLink && directionsLabel.trim() ? (
              <V3Link
                target={directionsLink}
                doc={doc}
                currentPageId={page.id}
                interactive={interactive}
                onNavigate={onNavigate}
                dataField="directionsLink"
                className="inline-flex min-h-[44px] items-center gap-2 border-b border-[var(--v3-border-strong)] pb-0.5 text-xs font-medium uppercase tracking-[0.14em] text-[var(--v3-text)] transition-colors hover:border-[var(--v3-accent)] hover:text-[var(--v3-accent)]"
              >
                <span data-v3-field="directionsLabel">{directionsLabel}</span>
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  aria-hidden="true"
                >
                  <path d="M7 17 17 7M9 7h8v8" />
                </svg>
              </V3Link>
            ) : null}
          </div>
          ) : null}
        </div>

        <div className={editorial
          ? (hasDetails ? "mx-auto mt-10 grid max-w-5xl gap-6 sm:mt-14 lg:items-start" + (showPhoto && resolvedRows.length ? " lg:grid-cols-2" : "") : "hidden")
          : "lg:col-span-7"}>
          {showPhoto ? (
            <div className={editorial ? undefined : "mb-8"}>
              {editorial ? (
                <V3Media
                  media={section.data.media}
                  fieldKey="media"
                  loading="lazy"
                  sizes={resolvedRows.length ? V3_MEDIA_SIZES.half : V3_MEDIA_SIZES.content}
                  className="aspect-[16/9] w-full border border-[var(--v3-border)]"
                />
              ) : (
                <V3Media
                  media={section.data.media}
                  fieldKey="media"
                  loading="lazy"
                  sizes={V3_MEDIA_SIZES.sevenTwelfths}
                  className="aspect-[16/9] w-full border border-[var(--v3-border)]"
                />
              )}
            </div>
          ) : null}

          {resolvedRows.length > 0 ? (
            <dl className={editorial
              ? `grid gap-x-8 border-b border-[var(--v3-border)]${!showPhoto && resolvedRows.length > 1 ? " sm:grid-cols-2" : ""}`
              : "divide-y divide-[var(--v3-border)] border-y border-[var(--v3-border-strong)]"}>
              {resolvedRows.map(({ row, origIdx, resolved }) => (
                <div
                  key={row.id}
                  data-v3-item-id={row.id}
                  className={editorial ? "min-w-0 border-t border-[var(--v3-border)] py-5" : "grid grid-cols-1 gap-2 py-5 sm:grid-cols-12 sm:gap-6"}
                >
                  {resolved.label.trim() ? (
                    <dt className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--v3-text-muted)] sm:col-span-4">
                      <span data-v3-field={`contactRows[${origIdx}].label`}>{resolved.label}</span>
                    </dt>
                  ) : (
                    <dt className="sr-only">{defaultContactRowLabel(resolved.source)}</dt>
                  )}
                  {renderContactRowDefinition(resolved, origIdx, "studio-directory", {
                    doc,
                    page,
                    interactive,
                    onNavigate,
                  })}
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </div>
    </section>
  );
}
