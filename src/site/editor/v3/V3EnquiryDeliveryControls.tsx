import { useEffect, useId, useState, type FormEvent } from "react";
import { Primitives_Button, Primitives_FormField } from "@/ui";
import { identifyEnquiryForm } from "../../forms/catalogue";
import {
  normalizeEnquiryEmail, normalizeWhatsApp, resolveEnquiryDelivery,
  type EnquiryDelivery, type EnquiryDeliveryMethod,
} from "../../forms/delivery";
import { setEnquiryDelivery, updateBrand } from "../../v3/operations";
import type { SectionInstanceV3, WebsiteDocumentV3 } from "../../v3/types";
import { SchemaFieldGroup } from "../../v3/studio/SchemaSectionControls";
import type { V3Commit } from "./useV3Document";

const small = "text-xs text-text-secondary";
const change = "inline-flex min-h-9 items-center whitespace-nowrap rounded px-1 text-xs font-medium text-text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-focus-ring";
const selector = "w-full min-h-10 rounded-md border border-border-strong bg-surface-page px-2 py-1.5 text-web-small text-text-primary focus-visible:outline-2 focus-visible:outline-focus-ring";

function DestinationControl({ channel, source, value, onSave, onReset, onSetBusiness }: {
  channel: "email" | "whatsapp"; source: "business" | "custom"; value?: string;
  onSave: (value: string) => void; onReset: () => void; onSetBusiness?: (value: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const email = channel === "email";
  const title = email ? "Email recipient" : "WhatsApp number";
  const reset = email ? "Use business email" : "Use business WhatsApp";
  const canSetBusiness = !value && source === "business" && onSetBusiness;
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = email ? normalizeEnquiryEmail(draft) : normalizeWhatsApp(draft);
    if (!normalized) {
      setError(email ? "Enter a valid email address." : "Include the country code, starting with +.");
      return;
    }
    if (canSetBusiness && (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "business") {
      canSetBusiness(normalized);
    } else {
      onSave(normalized);
    }
    setEditing(false);
    setError("");
  };

  return <div>
    <div className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        <p className="text-web-small font-medium text-text-primary">{title}</p>
        <p className={small + " break-words [overflow-wrap:anywhere]"}>{value ?? "Not set"}{source === "business" && " · Business details"}</p>
      </div>
      {!editing && <button type="button" className={change} aria-label={email ? "Change email recipient" : "Change WhatsApp number"}
        onClick={() => { setDraft(value ?? ""); setError(""); setEditing(true); }}>Change</button>}
    </div>
    {editing && <form className="mt-2 space-y-2" onSubmit={save} noValidate>
      <Primitives_FormField label={email ? "Custom recipient email" : "Custom WhatsApp number"} error={Boolean(error)} helpText={error || undefined}>
        <Primitives_FormField.Input autoFocus type={email ? "email" : "tel"} value={draft} maxLength={email ? 254 : 48}
          placeholder={email ? "enquiries@example.com" : "+91 98765 43210"} onChange={e => { setDraft(e.target.value); setError(""); }}/>
      </Primitives_FormField>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Primitives_Button type="submit" size="small">Save</Primitives_Button>
        <button type="button" className={change} onClick={() => setEditing(false)}>Cancel</button>
        {canSetBusiness && <button type="submit" className={change} value="business">Save to business details</button>}
        {source === "custom" && <button type="button" className={change} onClick={() => { onReset(); setEditing(false); }}>{reset}</button>}
      </div>
    </form>}
  </div>;
}

function EmailSetup({ websiteId, formId, email, sync }: {
  websiteId: string; formId: string; email: string; sync?: () => Promise<boolean>;
}) {
  const available = Boolean(sync);
  const [state, setState] = useState<"checking" | "unverified" | "pending" | "verified">(available ? "checking" : "unverified");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!available) return;
    let active = true;
    void import("@/auth/formsDelivery")
      .then(({ verifyEnquiryAddress }) => verifyEnquiryAddress({ action: "status", websiteId, formId, expectedEmail: email }))
      .then(result => {
        if (!active) return;
        setState(result.code === "ok" && result.state === "verified" ? "verified"
          : result.code === "ok" && result.state === "pending" ? "pending" : "unverified");
      })
      .catch(() => { if (active) setState("unverified"); });
    return () => { active = false; };
  }, [available, websiteId, formId, email]);

  const perform = async (action: "begin" | "confirm") => {
    if (busy || !sync) return;
    setBusy(true);
    setMessage("");
    setFailed(false);
    const fail = (reason: string) => { setFailed(true); setMessage(reason); };
    try {
      if (!await sync()) { fail("Save your website before verifying this address."); return; }
      const { verifyEnquiryAddress } = await import("@/auth/formsDelivery");
      const result = await verifyEnquiryAddress({ action, websiteId, formId, expectedEmail: email, code: action === "confirm" ? code : undefined });
      if (result.code !== "ok") {
        fail(result.code === "rate_limited" ? "Too many attempts. Try again later."
          : result.code === "invalid" ? "The code is incorrect or expired."
          : result.code === "recipient_changed" ? "The saved email changed. Reopen this section and try again."
          : "Email verification is unavailable right now.");
        return;
      }
      setState(result.state === "verified" ? "verified" : result.state === "pending" ? "pending" : "unverified");
      if (action === "begin" && result.state === "pending") setMessage("Check the recipient’s inbox for an 8-digit code.");
    } catch {
      fail("Email verification is unavailable right now.");
    } finally {
      setBusy(false);
    }
  };
  return <div className="mt-1">
    <div className="flex flex-wrap items-center justify-between gap-x-2">
      <span className={small} role="status">{state === "verified" ? "Verified" : state === "checking" ? "Checking verification…"
        : state === "pending" ? "Code pending" : "Not verified"}</span>
      {available && state !== "checking" && state !== "verified" && <button type="button" className={change + " disabled:opacity-50"}
        disabled={busy} onClick={() => void perform("begin")}>{state === "pending" ? "Resend code" : "Verify email"}</button>}
    </div>
    {available && state === "pending" && <form className="mt-1 flex flex-wrap items-end gap-2" onSubmit={event => { event.preventDefault(); void perform("confirm"); }}>
      <Primitives_FormField label="Verification code">
        <Primitives_FormField.Input value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ""))}
          autoComplete="one-time-code" inputMode="numeric" maxLength={8}/>
      </Primitives_FormField>
      <Primitives_Button type="submit" size="small" disabled={busy || !/^\d{8}$/.test(code)}>Confirm code</Primitives_Button>
    </form>}
    {message && <p className={small} role={failed ? "alert" : "status"}>{message}</p>}
  </div>;
}

export function V3EnquiryDeliveryControls({ doc, pageId, section, commit, prepareVerification }: {
  doc: WebsiteDocumentV3; pageId: string; section: SectionInstanceV3; commit: V3Commit; prepareVerification?: () => Promise<boolean>;
}) {
  const methodId = useId();
  const form = identifyEnquiryForm(pageId, "", section);
  if (!form) return null;
  const destination = resolveEnquiryDelivery(doc, section);
  const update = (patch: Partial<EnquiryDelivery>) => commit(current => {
    const currentSection = current.pages.find(p => p.id === pageId)?.sections.find(s => s.id === section.id);
    return currentSection ? setEnquiryDelivery(current, pageId, section.id, { ...currentSection.enquiryDelivery, ...patch }) : current;
  });
  return <SchemaFieldGroup title="Enquiry delivery" appearance="editor">
    <div className="space-y-3">
      <div>
        <label htmlFor={methodId} className="mb-1 block text-web-small font-medium text-text-primary">Delivery method</label>
        <select className={selector} id={methodId} value={destination.method} onChange={e => update({ method: e.target.value as EnquiryDeliveryMethod })}>
          <option value="email">Email</option><option value="whatsapp">WhatsApp</option><option value="both">Both</option>
        </select>
      </div>
      {destination.method !== "whatsapp" && <div>
        <DestinationControl key={`email:${destination.emailSource}:${destination.email}`} channel="email" source={destination.emailSource} value={destination.email}
          onSave={email => update({ email })} onReset={() => update({ email: undefined })}/>
        {destination.email && <EmailSetup key={`${doc.websiteId}:${form.id}:${destination.email}:${Boolean(prepareVerification)}`}
          websiteId={doc.websiteId} formId={form.id} email={destination.email} sync={prepareVerification}/>}
      </div>}
      {destination.method !== "email" && <DestinationControl key={`wa:${destination.whatsappSource}:${destination.whatsapp}`}
        channel="whatsapp" source={destination.whatsappSource} value={destination.whatsapp}
        onSave={whatsapp => update({ whatsapp })} onReset={() => update({ whatsapp: undefined })}
        onSetBusiness={whatsapp => commit(current => updateBrand(current, { whatsapp }))}/>}
    </div>
  </SchemaFieldGroup>;
}
