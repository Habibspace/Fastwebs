import { enquiryFormId } from "../../forms/catalogue";
import { chooseWhatsApp, EnquiryConsent, usePublishedEnquiry } from "../../forms/usePublishedEnquiry";
// Reusable v3 Contact variant: core.contact/enquiry-card
// Refined charcoal/contrast enquiry card with minimal underline inputs, accessible validation,
// full-width light pill button, privacy link, and honest preview-only non-submission notice.

import type React from "react";
import { useId, useState } from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens, resolveV3DesignVars, resolveV3SectionVars } from "../theme";
import { resolveThemeFinish } from "../themeFinishes";
import { contrastRatio } from "../../brandtheme";
import type { LinkTargetV3 } from "../types";
import { V3Media } from "./V3Media";
import { V3Link } from "./V3Link";

function readText(data: Record<string, unknown>, key: string): string {
  const val = data[key];
  return typeof val === "string" ? val : "";
}

function asLinkTarget(value: unknown): LinkTargetV3 | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const obj = value as Record<string, unknown>;
  if (typeof obj.type !== "string" || typeof obj.value !== "string" || !obj.value.trim()) return undefined;
  return obj as unknown as LinkTargetV3;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function V3ContactEnquiryCard({ section, variant, context }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;
  const uid = useId();
  const publicForm = usePublishedEnquiry(context.publishedEnquiries, doc.websiteId, enquiryFormId(page.id, section.id), interactive);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [validated, setValidated] = useState(false);

  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const body = interpolateBrandTokens(readText(section.data, "body"), doc.brand);
  const scenic = section.options?.cardWidth === "scenic";
  const scenicColors = scenic ? { ...resolveV3DesignVars(doc.design).vars, ...resolveV3SectionVars(doc.design, section.style), ...resolveThemeFinish(doc.design, section, variant).vars } : undefined;
  // This intro is on the page surface at phone widths, not on the photograph.
  const scenicAccent = scenicColors && contrastRatio(scenicColors["--v3-accent"], scenicColors["--v3-bg"]) >= 4.5 ? scenicColors["--v3-accent"] : "var(--v3-text)";
  const eyebrow = readText(section.data, "eyebrow");
  const highlight = readText(section.data, "highlight");
  const projectLabel = readText(section.data, "projectLabel");
  const hi = highlight ? heading.toLocaleLowerCase().indexOf(highlight.toLocaleLowerCase()) : -1;
  const nameLabel = readText(section.data, "nameLabel") || "Name";
  const phoneLabel = readText(section.data, "phoneLabel") || "Phone";
  const emailLabel = readText(section.data, "emailLabel") || "Email";
  const messageLabel = readText(section.data, "messageLabel") || "Message";
  const submitLabel = readText(section.data, "submitLabel") || "Submit request";
  const privacyNotice = readText(section.data, "privacyNotice");
  const privacyLabel = readText(section.data, "privacyLabel");
  const privacyLink = asLinkTarget(section.data.privacyLink);
  const demoNotice = interpolateBrandTokens(readText(section.data, "demoNotice"), doc.brand);

  const showPhone = section.options?.showPhoneField !== false;
  const requirePhone = section.options?.requirePhone === true;
  const isBoxed = section.options?.inputStyle === "boxed";
  const photoLayout = section.options?.cardWidth === "photo";
  const hasPhoto = photoLayout && Boolean(section.data.media);
  const isCompact = section.options?.cardWidth === "compact";
  const isContrastTone = section.style?.tone === "contrast" || doc.design.theme === "dark";

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (scenic && !interactive) return;
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = `Please enter your ${nameLabel.toLowerCase()}.`;
    if (showPhone && requirePhone && !phone.trim()) nextErrors.phone = `Please enter your ${phoneLabel.toLowerCase()}.`;
    if (!email.trim()) {
      nextErrors.email = `Please enter your ${emailLabel.toLowerCase()}.`;
    } else if (!EMAIL_RE.test(email.trim())) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (!message.trim()) nextErrors.message = `Please include a brief ${messageLabel.toLowerCase()}.`;

    setErrors(nextErrors);
    if (publicForm.published) {
      if (Object.keys(nextErrors).length === 0) {
        const project = new FormData(e.currentTarget).get("project");
        const fields={ name, email, phone: showPhone ? phone : undefined, subject: typeof project === "string" ? project : undefined, message };
        if(chooseWhatsApp(e,publicForm.whatsapp,publicForm.active))publicForm.openWhatsApp(fields);
        else if(publicForm.active)void publicForm.submit(e,fields);
      }
      return;
    }
    setValidated(Object.keys(nextErrors).length === 0);
  };

  // Keep the dark architectural card contrast inside a crisp outer canvas regardless of global tone
  const outerClass = isContrastTone
    ? "w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
    : "w-full bg-[var(--v3-bg)] text-[var(--v3-text)]";
  const cardSurfaceClass = photoLayout
    ? "bg-[var(--v3-surface)] text-[var(--v3-text)]"
    : isContrastTone
    ? "bg-[var(--v3-surface)] text-[var(--v3-text)]"
    : "bg-[#26282B] text-white";
  const mutedTextClass = photoLayout || isContrastTone ? "text-[var(--v3-text-muted)]" : "text-[#C5CAD1]";
  const errorClass = photoLayout ? "mt-1.5 text-[12px] text-[var(--v3-text)]" : "mt-1.5 text-[12px] text-[#F5B4A8]";
  const fieldBaseClass = photoLayout
    ? `w-full border-[var(--v3-border-strong)] py-2.5 text-sm text-[var(--v3-text)] placeholder:text-[var(--v3-text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v3-text)] ${isBoxed ? "border bg-[var(--v3-bg)] px-3" : "border-0 border-b bg-transparent px-0"}`
    : isBoxed
    ? "w-full rounded-lg border border-white/25 bg-white/5 px-3.5 py-2.5 text-[14px] text-white placeholder:text-white/50 focus:border-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
    : "w-full border-0 border-b border-white/28 bg-transparent px-0 py-2.5 text-[14px] text-white placeholder:text-white/55 focus:border-white focus:outline-none";

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      style={{ paddingBlock: scenic ? "0" : "clamp(2rem, 4.5vw, 4rem)" }}
      className={outerClass}
    >
      <div className={scenic ? "v3-ed-frame" : "mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12"}>
        <div
          className={scenic ? "v3-ed-scenic" : photoLayout
            ? `mx-auto grid w-full gap-7 p-6 sm:p-10 lg:gap-x-14 lg:p-12 ${cardSurfaceClass} ${hasPhoto ? "lg:grid-cols-2" : "max-w-2xl"}`
            : `mx-auto w-full rounded-[24px] px-6 py-9 sm:rounded-[28px] sm:px-10 sm:py-12 lg:px-14 lg:py-14 ${cardSurfaceClass} ${
              isCompact ? "max-w-[560px]" : "grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.44fr)_minmax(0,0.56fr)] lg:items-start lg:gap-14"
            }`
          }
        >
          {scenic && <>
            <div className="v3-ed-scenic-bg"><V3Media media={section.data.media} fieldKey="media" sizes="(max-width: 1240px) 96vw, 1240px" className="h-full w-full" /></div>
            <div className="v3-ed-scenic-shade" aria-hidden="true"/>
          </>}
          <div className={scenic ? "v3-ed-scenic-intro max-w-[420px]" : isCompact ? "" : "max-w-[420px]"}>
            {scenic && eyebrow && <span data-v3-field="eyebrow" className="v3-ed-tag">{eyebrow}</span>}
            <h2
              data-v3-field="heading"
              style={{ fontFamily: "var(--v3-font-display)", ...(scenic ? { "--v3-scenic-mobile-accent": scenicAccent } : {}) } as React.CSSProperties}
              className={`text-balance whitespace-pre-line break-words text-[clamp(2rem,3.4vw,2.9rem)] font-medium leading-[1.08] tracking-[-0.028em] ${photoLayout || scenic ? "" : "text-white"}`}
            >
              {scenic && hi >= 0 ? <>{heading.slice(0,hi)}<em>{heading.slice(hi,hi+highlight.length)}</em>{heading.slice(hi+highlight.length)}</> : heading}
            </h2>
            {body.trim() ? (
              <p
                data-v3-field="body"
                className={`mt-3.5 whitespace-pre-line break-words text-[14px] leading-[1.6] sm:mt-4 sm:text-[15px] ${mutedTextClass}`}
              >
                {body}
              </p>
            ) : null}
            {!publicForm.published && demoNotice.trim() ? (
              <p
                data-v3-field="demoNotice"
                className={`mt-5 text-[12px] leading-[1.55] ${mutedTextClass}`}
              >
                {demoNotice}
              </p>
            ) : null}
          </div>

          <form
            noValidate
            onSubmit={handleSubmit}
            className={scenic ? "space-y-2" : isCompact ? "mt-7 space-y-5" : hasPhoto ? "space-y-5 lg:col-start-1" : "space-y-5"}
          >
            <div>
              <label htmlFor={`${uid}-name`} className="sr-only">
                {nameLabel}
              </label>
              <input
                id={`${uid}-name`}
                name="name"
                type="text"
                autoComplete="name"
                placeholder={nameLabel}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (validated) setValidated(false);
                }}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? `${uid}-name-err` : undefined}
                className={fieldBaseClass}
              />
              {errors.name ? (
                <p id={`${uid}-name-err`} role="alert" className={errorClass}>
                  {errors.name}
                </p>
              ) : null}
            </div>

            {showPhone ? (
              <div>
                <label htmlFor={`${uid}-phone`} className="sr-only">
                  {phoneLabel}
                </label>
                <input
                  id={`${uid}-phone`}
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder={phoneLabel}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (validated) setValidated(false);
                  }}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? `${uid}-phone-err` : undefined}
                  className={fieldBaseClass}
                />
                {errors.phone ? (
                  <p id={`${uid}-phone-err`} role="alert" className={errorClass}>
                    {errors.phone}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div>
              <label htmlFor={`${uid}-email`} className="sr-only">
                {emailLabel}
              </label>
              <input
                id={`${uid}-email`}
                name="email"
                type="email"
                autoComplete="email"
                placeholder={emailLabel}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (validated) setValidated(false);
                }}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? `${uid}-email-err` : undefined}
                className={fieldBaseClass}
              />
              {errors.email ? (
                <p id={`${uid}-email-err`} role="alert" className={errorClass}>
                  {errors.email}
                </p>
              ) : null}
            </div>

            {scenic && projectLabel && <div>
              <label className="sr-only" htmlFor={`${uid}-project`}>{projectLabel}</label>
              <input id={`${uid}-project`} name="project" type="text" maxLength={180} placeholder={projectLabel} className={fieldBaseClass} />
            </div>}
            <div>
              <label htmlFor={`${uid}-message`} className="sr-only">
                {messageLabel}
              </label>
              <textarea
                id={`${uid}-message`}
                name="message"
                rows={3}
                placeholder={messageLabel}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (validated) setValidated(false);
                }}
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? `${uid}-message-err` : undefined}
                className={`${fieldBaseClass} resize-none`}
              />
              {errors.message ? (
                <p id={`${uid}-message-err`} role="alert" className={errorClass}>
                  {errors.message}
                </p>
              ) : null}
            </div>

            {!publicForm.published && validated ? (
              <div
                role="status"
                aria-live="polite"
                className={photoLayout ? "border border-[var(--v3-border-strong)] px-4 py-3 text-sm" : "rounded-xl border border-white/20 bg-white/8 px-4 py-3 text-[13px] leading-[1.5] text-white"}
              >
                All required fields are valid. No message was sent because this template preview is not connected to a backend.
                {doc.brand.email ? ` Reach us directly at ${doc.brand.email}.` : ""}
              </div>
            ) : null}

            {publicForm.active && <EnquiryConsent state={publicForm.state} />}
            <div className="pt-2">
              {(!publicForm.published || publicForm.active) && <button
                type="submit"
                disabled={scenic && !interactive || publicForm.active && (publicForm.state === "sending" || publicForm.state === "success")}
                data-v3-field="submitLabel"
                className={photoLayout
                  ? "inline-flex min-h-[48px] items-center justify-center bg-[var(--v3-text)] px-6 py-3 text-sm font-medium text-[var(--v3-bg)] hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2"
                  : "inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-white px-6 py-3 text-[14px] font-medium text-[#1D1F22] transition-colors hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                }
              >
                {submitLabel}
              </button>}
              {publicForm.whatsapp && <div className="mt-2">
                <button type="submit" data-enquiry-channel="whatsapp" className={`inline-flex min-h-[44px] items-center justify-center rounded-full border px-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 ${photoLayout?"border-[var(--v3-border-strong)]":"border-white/70 text-white"}`}>Continue in WhatsApp</button>
                <p className="mt-1 text-xs">Review and send your message in WhatsApp.</p>
              </div>}
              {publicForm.published && !publicForm.active && !publicForm.whatsapp && <p role="status">This form is unavailable. Please use our contact details.</p>}
            </div>

            {privacyNotice.trim() || privacyLabel.trim() ? (
              <p className={`text-center text-[11px] leading-[1.5] ${mutedTextClass}`}>
                {privacyNotice.trim() ? <span data-v3-field="privacyNotice">{privacyNotice} </span> : null}
                {privacyLabel.trim() && privacyLink ? (
                  <V3Link
                    target={privacyLink}
                    doc={doc}
                    currentPageId={page.id}
                    interactive={interactive}
                    onNavigate={onNavigate}
                    className={photoLayout ? "underline underline-offset-2" : "underline underline-offset-2 hover:text-white"}
                  >
                    <span data-v3-field="privacyLabel">{privacyLabel}</span>
                  </V3Link>
                ) : privacyLabel.trim() ? (
                  <span data-v3-field="privacyLabel" className="underline underline-offset-2">
                    {privacyLabel}
                  </span>
                ) : null}
              </p>
            ) : null}
          </form>
          {hasPhoto ? (
            <V3Media media={section.data.media} fieldKey="media" loading="lazy"
              sizes="(min-width: 1280px) 540px, (min-width: 1024px) 44vw, calc(100vw - 88px)"
              className="aspect-[4/3] w-full lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:aspect-auto lg:min-h-[30rem]"
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
