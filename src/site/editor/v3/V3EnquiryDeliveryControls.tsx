import { useId, useState, type FormEvent } from "react";
import { Primitives_Button, Primitives_FormField } from "@/ui";
import { identifyEnquiryForm } from "../../forms/catalogue";
import { normalizeEnquiryEmail, normalizeWhatsApp, resolveEnquiryDelivery,
  type EnquiryDelivery, type EnquiryDeliveryMethod } from "../../forms/delivery";
import { setEnquiryDelivery, updateBrand } from "../../v3/operations";
import type { SectionInstanceV3, WebsiteDocumentV3 } from "../../v3/types";
import { SchemaFieldGroup } from "../../v3/studio/SchemaSectionControls";
import type { V3Commit } from "./useV3Document";

const small="text-xs leading-relaxed text-text-secondary";
const selector="w-full min-h-10 rounded-md border border-border-strong bg-surface-page px-2 py-1.5 text-web-small text-text-primary focus-visible:outline-2 focus-visible:outline-focus-ring";

function DestinationControl({channel,source,value,onSave,onReset,onSetBusiness}:{
  channel:"email"|"whatsapp";source:"business"|"custom";value?:string;
  onSave:(value:string)=>void;onReset:()=>void;onSetBusiness?:(value:string)=>void;
}){
  const [editing,setEditing]=useState<"custom"|"business"|null>(null);
  const [draft,setDraft]=useState("");
  const [error,setError]=useState("");
  const title=channel==="email"?"Email recipient":"WhatsApp number";
  const reset=channel==="email"?"Use business email":"Use business WhatsApp";
  const begin=(mode:"custom"|"business")=>{setDraft(mode==="custom"?value??"":"");setError("");setEditing(mode);};
  const save=(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    const normalized=channel==="email"?normalizeEnquiryEmail(draft):normalizeWhatsApp(draft);
    if(!normalized){setError(channel==="email"?"Enter a valid email address.":"Include the country code, starting with +.");return;}
    if(editing==="business")onSetBusiness?.(normalized);
    else onSave(normalized);
    setEditing(null);setError("");
  };
  return <div className="rounded-lg border border-border-subtle p-3">
    <div className="flex flex-wrap items-center justify-between gap-1.5">
      <span className="text-web-small font-medium text-text-primary">{title}</span>
      <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-[11px] text-text-secondary">{source==="business"?"Business details":"Custom for this form"}</span>
    </div>
    <p className="mt-1 break-all text-web-small text-text-primary">{value??(channel==="email"?"No business email set":"No business WhatsApp set")}</p>
    {!value&&source==="business"&&channel==="whatsapp"&&<p className={`mt-1 ${small}`}>A regular telephone number isn’t used for WhatsApp.</p>}
    {editing?<form className="mt-3 space-y-2" onSubmit={save} noValidate>
      <Primitives_FormField label={editing==="business"?"Business WhatsApp":channel==="email"?"Custom recipient email":"Custom WhatsApp number"} error={Boolean(error)} helpText={error||undefined}>
        <Primitives_FormField.Input autoFocus type={channel==="email"?"email":"tel"} value={draft} maxLength={channel==="email"?254:48}
          placeholder={channel==="email"?"enquiries@example.com":"+91 98765 43210"} onChange={e=>{setDraft(e.target.value);setError("");}}/>
      </Primitives_FormField>
      <div className="flex flex-wrap gap-2">
        <Primitives_Button type="submit" size="small">Save {editing==="business"?"business number":"recipient"}</Primitives_Button>
        <Primitives_Button type="button" size="small" variant="outline" onClick={()=>setEditing(null)}>Cancel</Primitives_Button>
      </div>
    </form>:<div className="mt-2 flex flex-wrap gap-2">
      {!value&&onSetBusiness&&<Primitives_Button size="small" variant="outline" onClick={()=>begin("business")}>Set business WhatsApp</Primitives_Button>}
      <Primitives_Button size="small" variant="outline" onClick={()=>begin("custom")}>{channel==="email"?"Change recipient":"Change number"}</Primitives_Button>
      {source==="custom"&&<Primitives_Button size="small" variant="outline" onClick={()=>{onReset();setEditing(null);}}>{reset}</Primitives_Button>}
    </div>}
  </div>;
}

function EmailSetup({websiteId,formId,sync}:{
  websiteId:string;formId:string;sync?:()=>Promise<boolean>;
}){
  const [state,setState]=useState<"initial"|"unverified"|"pending"|"verified">("initial");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [code,setCode]=useState("");
  const [failed,setFailed]=useState(false);
  const perform=async(action:"status"|"begin"|"confirm")=>{
    if(busy||!sync)return;
    setBusy(true);setMessage("");setFailed(false);
    try{
      if(!await sync()){setFailed(true);setMessage("Save your website before verifying this address.");return;}
      const {verifyEnquiryAddress}=await import("@/auth/formsDelivery");
      const result=await verifyEnquiryAddress({action,websiteId,formId,code:action==="confirm"?code:undefined});
      if(result.code!=="ok"){
        setFailed(true);
        setMessage(result.code==="rate_limited"?"Too many attempts. Wait before requesting a new code."
          : result.code==="invalid"?"The code is incorrect or expired."
          : "Email verification isn’t set up in this environment.");
        return;
      }
      const next=result.state==="verified"?"verified":result.state==="pending"?"pending":"unverified";
      setState(next);
      if(action==="begin"&&next==="pending")setMessage("Check the recipient’s inbox for an 8-digit code.");
    }catch{setFailed(true);setMessage("Email verification isn’t available right now.");}
    finally{setBusy(false);}
  };
  return <div className="space-y-2 rounded-lg bg-surface-subtle px-3 py-2.5">
    <p className={small}>{state==="verified"?"Recipient verified. Draft forms still won’t send.":state==="pending"?"Awaiting the recipient’s verification code.":"Email needs a verified recipient before it can send."}</p>
    {!sync&&<p className={small}>Live email setup is off in this review.</p>}
    {sync&&state!=="verified"&&<div className="flex flex-wrap gap-2">
      {state==="initial"?<Primitives_Button variant="outline" size="small" disabled={busy} onClick={()=>void perform("status")}>Check email setup</Primitives_Button>
        :<Primitives_Button variant="outline" size="small" disabled={busy} onClick={()=>void perform("begin")}>{state==="pending"?"Resend code":"Send verification code"}</Primitives_Button>}
    </div>}
    {state==="pending"&&sync&&<form className="flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();void perform("confirm");}}>
      <Primitives_FormField label="Verification code">
        <Primitives_FormField.Input value={code} onChange={e=>setCode(e.target.value)} autoComplete="one-time-code" inputMode="numeric" maxLength={8}/>
      </Primitives_FormField>
      <Primitives_Button type="submit" size="small" disabled={busy||!/^\d{8}$/.test(code)}>Confirm code</Primitives_Button>
    </form>}
    {message&&<p className={small} role={failed?"alert":"status"}>{message}</p>}
  </div>;
}

export function V3EnquiryDeliveryControls({doc,pageId,section,commit,prepareVerification}:{
  doc:WebsiteDocumentV3;pageId:string;section:SectionInstanceV3;commit:V3Commit;prepareVerification?:()=>Promise<boolean>;
}){
  const methodId=useId();
  const form=identifyEnquiryForm(pageId,"",section);
  if(!form)return null;
  const destination=resolveEnquiryDelivery(doc,section);
  const update=(patch:Partial<EnquiryDelivery>)=>commit(current=>{
    const currentSection=current.pages.find(p=>p.id===pageId)?.sections.find(s=>s.id===section.id);
    return currentSection?setEnquiryDelivery(current,pageId,section.id,{...currentSection.enquiryDelivery,...patch}):current;
  });
  const showEmail=destination.method!=="whatsapp",showWhatsApp=destination.method!=="email";
  return <SchemaFieldGroup title="Enquiry delivery" appearance="editor">
    <div className="space-y-3">
      <div>
        <label htmlFor={methodId} className="mb-1 block text-web-small font-medium text-text-primary">Delivery method</label>
        <select className={selector} id={methodId} value={destination.method} onChange={e=>update({method:e.target.value as EnquiryDeliveryMethod})}>
          <option value="email">Email</option><option value="whatsapp">WhatsApp</option><option value="both">Both</option>
        </select>
      </div>
      {showEmail&&<>
        <DestinationControl key={`email:${destination.emailSource}:${destination.email}`} channel="email" source={destination.emailSource} value={destination.email}
          onSave={email=>update({email})} onReset={()=>update({email:undefined})}/>
        {destination.email?<EmailSetup key={destination.email} websiteId={doc.websiteId} formId={form.id} sync={prepareVerification}/>
          :<p className={small}>Add an email in Business information or use a different recipient for this form.</p>}
      </>}
      {showWhatsApp&&<>
        <DestinationControl key={`wa:${destination.whatsappSource}:${destination.whatsapp}`} channel="whatsapp" source={destination.whatsappSource} value={destination.whatsapp}
          onSave={whatsapp=>update({whatsapp})} onReset={()=>update({whatsapp:undefined})}
          onSetBusiness={whatsapp=>commit(current=>updateBrand(current,{whatsapp}))}/>
        <p className={small}>{destination.whatsapp?"On a published site, visitors review and send the message in WhatsApp.":"Set an explicit WhatsApp number to enable this channel."}</p>
      </>}
      <p className={small}>Draft previews don’t send emails or open WhatsApp.</p>
    </div>
  </SchemaFieldGroup>;
}
