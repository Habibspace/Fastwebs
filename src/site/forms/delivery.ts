// Owner-editable delivery settings. Missing overrides inherit business details.
import type { SectionInstanceV3, WebsiteDocumentV3 } from "../v3/types";

export type EnquiryDeliveryMethod = "email" | "whatsapp" | "both";
export type EnquiryDelivery = {method?:EnquiryDeliveryMethod; email?:string; whatsapp?:string};

export function supportsEnquiryDelivery(type:string,variant:string):boolean {
  return type==="core.contact"&&(variant==="editorial-enquiry"||variant==="enquiry-card");
}
export function normalizeEnquiryEmail(raw:unknown):string | undefined {
  if(typeof raw!=="string"||raw.length>254||/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/u.test(raw))return;
  const value=raw.trim().toLowerCase();
  const [local,domain,...other]=value.split("@");
  if(!local||!domain||other.length||local.length>64||local.startsWith(".")||local.endsWith(".")||local.includes(".."))return;
  return /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local)&&/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(domain)?value:undefined;
}
export function normalizeWhatsApp(raw:unknown):string | undefined {
  if(typeof raw!=="string"||raw.length>48||!/^[+0-9 ().-]+$/.test(raw))return;
  const value=raw.replace(/[ ().-]/g,"");
  return /^\+[1-9][0-9]{6,14}$/.test(value)?value:undefined;
}
export function parseEnquiryDelivery(raw:unknown):{ok:true;value?:EnquiryDelivery}|{ok:false}{
  if(raw===undefined)return {ok:true};
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return {ok:false};
  const o=raw as Record<string,unknown>;
  if(Object.keys(o).some(k=>k!=="method"&&k!=="email"&&k!=="whatsapp"))return {ok:false};
  const method=o.method;
  if(method!==undefined&&method!=="email"&&method!=="whatsapp"&&method!=="both")return {ok:false};
  const email=normalizeEnquiryEmail(o.email),whatsapp=normalizeWhatsApp(o.whatsapp);
  if(o.email!==undefined&&!email||o.whatsapp!==undefined&&!whatsapp)return {ok:false};
  if((method===undefined||method==="email")&&!email&&!whatsapp)return {ok:true};
  return {ok:true,value:{...(method&&method!=="email"?{method}:{}),...(email?{email}:{}),...(whatsapp?{whatsapp}:{})}};
}
export function normalizeEnquiryDelivery(type:string,variant:string,raw:unknown):EnquiryDelivery|undefined {
  if(!supportsEnquiryDelivery(type,variant))return;
  const value=parseEnquiryDelivery(raw);
  return value.ok?value.value:undefined;
}
export function resolveEnquiryDelivery(doc:WebsiteDocumentV3,section:SectionInstanceV3){
  const settings=normalizeEnquiryDelivery(section.type,section.variant,section.enquiryDelivery);
  return {
    method:settings?.method??"email",
    email:settings?.email??normalizeEnquiryEmail(doc.brand.email),
    emailSource:settings?.email?"custom" as const:"business" as const,
    whatsapp:settings?.whatsapp??normalizeWhatsApp(doc.brand.whatsapp),
    whatsappSource:settings?.whatsapp?"custom" as const:"business" as const,
  };
}
export function whatsAppEnquiryUrl(number:unknown,fields:{name:string;email:string;phone?:string;subject?:string;message:string}):string|undefined {
  const international=normalizeWhatsApp(number);
  if(!international)return;
  const line=(label:string,value:string|undefined,max:number)=>value?.trim()?label+": "+value.trim().slice(0,max):"";
  const message=["Hello, I have an enquiry.",line("Name",fields.name,120),line("Email",fields.email,254),
    line("Phone",fields.phone,40),line("Topic",fields.subject,160),fields.message.trim().slice(0,1100)]
    .filter(Boolean).join("\n").replace(/[\uD800-\uDFFF]/gu,"\uFFFD");
  return `https://wa.me/${international.slice(1)}?text=${encodeURIComponent(message)}`;
}

/** Keep delivery addresses out of shareable visitor snapshots, not out of owner saves. */
export function withoutPrivateEnquiryRouting(doc:WebsiteDocumentV3):WebsiteDocumentV3 {
  if(!doc.brand.whatsapp&&!doc.pages.some(p=>p.sections.some(s=>s.enquiryDelivery)))return doc;
  const brand={...doc.brand};delete brand.whatsapp;
  return {...doc,brand,pages:doc.pages.map(p=>({...p,sections:p.sections.map(s=>{
    if(!s.enquiryDelivery)return s;
    const share={...s};delete share.enquiryDelivery;return share;
  })}))};
}
