import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { normalizeWhatsApp, whatsAppEnquiryUrl } from "./delivery";
import type { PublishedEnquiryTransport } from "./published";

type State="idle"|"sending"|"success"|"failed"|"invalid"|"limited";
type Fields={name:string;email:string;phone?:string;subject?:string;message:string};

export function usePublishedEnquiry(runtime:PublishedEnquiryTransport|undefined, websiteId:string, formId:string,interactive:boolean) {
  const published=interactive&&runtime?.kind==="published"&&runtime.websiteId===websiteId;
  const email=published&&runtime?.email?.enabledFormIds.has(formId)?runtime.email:undefined;
  const whatsapp=published?normalizeWhatsApp(runtime?.whatsappByForm?.get(formId)):undefined;
  const active=Boolean(email);
  const [state,setState]=useState<State>("idle");
  const lock=useRef(false);
  const attempt=useRef<{key:string;id:string} | null>(null);
  async function submit(event:FormEvent<HTMLFormElement>,fields:Fields){
    if(!email||lock.current)return;
    const form=new FormData(event.currentTarget);
    if(form.get("enquiryConsent")!=="on"){setState("invalid");return;}
    lock.current=true;
    setState("sending");
    try{
      const key=JSON.stringify([email.publicationKey,formId,fields]);
      if(attempt.current?.key!==key)attempt.current={key,id:crypto.randomUUID()};
      const response=await fetch(email.endpoint,{method:"POST",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(12_000),
        headers:{"Content-Type":"application/json"},body:JSON.stringify({
          key:email.publicationKey,formId,requestId:attempt.current.id,fields,website:String(form.get("enquiryWebsite")||""),consent:true,
        })});
      const outcome=await response.json().catch(()=>null);
      if(response.ok&&outcome?.code==="ok")setState("success");
      else setState(response.status===429?"limited":response.status===400||response.status===413?"invalid":"failed");
    }catch{setState("failed");}finally{lock.current=false;}
  }
  function openWhatsApp(fields:Fields){
    const url=whatsAppEnquiryUrl(whatsapp,fields);
    if(url)window.open(url,"_blank","noopener,noreferrer");
  }
  return {active,whatsapp,published,state,submit,openWhatsApp};
}

const messages:Partial<Record<State,string>>={
  sending:"Sending your enquiry…",success:"Your enquiry was received. Thank you.",
  failed:"We couldn’t confirm your enquiry. Please try again or use the contact details on this page.",
  invalid:"Check the fields, keep your message between 5 and 4,000 characters, and confirm consent.",
  limited:"Too many enquiries were submitted recently. Please wait and try again.",
};

export function EnquiryConsent({state}:{state:State}){
  return <>
    <div hidden aria-hidden="true"><input name="enquiryWebsite" tabIndex={-1} autoComplete="off" /></div>
    <label className="flex items-start gap-2 py-2 text-sm">
      <input name="enquiryConsent" type="checkbox" required className="mt-1" />
      <span>I agree that the business may use these details to respond. Please do not include medical, legal, or other confidential information.</span>
    </label>
    {messages[state]&&<p className="text-sm" role={state==="failed"||state==="invalid"||state==="limited"?"alert":"status"}>{messages[state]}</p>}
  </>;
}

/** Form Enter defaults to Email when both are configured; a WA-only form always chooses WhatsApp. */
export function chooseWhatsApp(event:FormEvent<HTMLFormElement>, whatsapp:string|undefined, email:boolean):boolean {
  return Boolean(whatsapp&&(!email||(event.nativeEvent as SubmitEvent).submitter?.getAttribute("data-enquiry-channel")==="whatsapp"));
}
