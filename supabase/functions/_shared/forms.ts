// Framework-free server contract. Browser previews never call these endpoints.
export type Json = Record<string, unknown>;
export type Mail = { to: string; subject: string; text: string; replyTo?: string; key: string };
export type MailResult = { ok: true; id: string } | { ok: false; retry: boolean };
export type MailProvider = {
  send(message: Mail): Promise<MailResult>;
};
export type FormsBackend = {
  owner(token: string): Promise<string | null>;
  rpc(operation: string, args?: Json): Promise<unknown>;
};
export type FormServiceOptions = {
  management: boolean;
  submissions: boolean;
  worker: boolean;
  appOrigin: string;
  pepper: string;
  workerSecret: string;
  backend: FormsBackend;
  email?: MailProvider;
};

const component = "[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}";
const siteId = new RegExp(`^${component}$`);
const formId = new RegExp(`^${component}:${component}$`);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const controls = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/u;
const multilineControls = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u;
const address = /^[a-z0-9!#$%&'*+/=?^_`{|}~.-]+@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const bytes = new TextEncoder();
const statuses = ["new","replied","archived"];
const filters = ["all","unread",...statuses];
const text = (v: unknown) => typeof v === "string" ? v : "";
const object = (v: unknown): Json | undefined => v !== null && typeof v === "object" && !Array.isArray(v) ? v as Json : undefined;
const hex = (parts: ArrayBufferView | ArrayBuffer) => [...new Uint8Array(parts instanceof ArrayBuffer ? parts : parts.buffer, parts instanceof ArrayBuffer ? 0 : parts.byteOffset, parts.byteLength)].map(x=>x.toString(16).padStart(2,"0")).join("");
const digest = async (v:string) => hex(await crypto.subtle.digest("SHA-256",bytes.encode(v)));
async function bucket(pepper:string,value:string){
  const key=await crypto.subtle.importKey("raw",bytes.encode(pepper),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return hex(await crypto.subtle.sign("HMAC",key,bytes.encode(value)));
}
function validSecret(value:string){return value.length>=32 && value.length<=256 && !controls.test(value);}
function validEmail(v:unknown){
  if (typeof v!=="string" || v.length>254 || controls.test(v)) return "";
  const value=v.trim().toLowerCase();
  return address.test(value)&&!value.startsWith(".")&&!value.includes("..")&&!value.includes(".@")&&value.split("@")[0]!.length<=64 ? value : "";
}
function header(req:Request,name:string){return req.headers.get(name)??"";}
function respond(code:string,status=200,origin="",data:Json={}){
  const responseHeaders:Record<string,string>={
    "Cache-Control":"no-store","Content-Type":"application/json; charset=utf-8",
    "X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex, noarchive","Referrer-Policy":"no-referrer",
    "Vary":"Origin","Access-Control-Allow-Methods":"POST, OPTIONS",
    "Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type",
  };
  if(origin)responseHeaders["Access-Control-Allow-Origin"]=origin;
  if(status===429)responseHeaders["Retry-After"]="120";
  return new Response(status===204?null:JSON.stringify({...data,code}),{status,headers:responseHeaders});
}
class BadInput extends Error { constructor(readonly status:number){super("Invalid request");} }
async function bounded(req:Request,limit=16_384):Promise<Json>{
  if(!/^application\/json(?:\s*;|$)/i.test(header(req,"content-type")))throw new BadInput(415);
  const declared=header(req,"content-length");
  if(declared && (!/^\d+$/.test(declared)||Number(declared)>limit))throw new BadInput(413);
  const reader=req.body?.getReader();if(!reader)throw new BadInput(400);
  let content="", total=0;
  const decoder=new TextDecoder("utf-8",{fatal:true});
  try {
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      total+=value.byteLength;
      if(total>limit){void reader.cancel().catch(()=>{});throw new BadInput(413);}
      content+=decoder.decode(value,{stream:true});
    }
    content+=decoder.decode();
    const parsed=object(JSON.parse(content));
    if(!parsed)throw new BadInput(400);
    return parsed;
  }catch(e){if(e instanceof BadInput)throw e;throw new BadInput(400);}
  finally { reader.releaseLock(); }
}
export type VisitorEnquiry={name:string;email:string;phone:string;subject:string;message:string};
export function validateVisitorEnquiry(value:unknown):VisitorEnquiry|undefined{
  const a=object(value);
  if(!a || Object.keys(a).some(k=>!["name","email","phone","subject","message"].includes(k)))return;
  const check=(k:string,min:number,max:number,multiline=false)=>{
    if(a[k]===undefined && min===0)return "";
    if(typeof a[k]!=="string" || (multiline?multilineControls:controls).test(a[k] as string))return null;
    const val=(a[k] as string).trim();
    return val.length>=min&&val.length<=max ? val : null;
  };
  const name=check("name",1,120), email=validEmail(a.email), phone=check("phone",0,40),subject=check("subject",0,160),message=check("message",5,4000,true);
  if(!name||!email||phone===null||subject===null||!message||phone&&!/^[0-9+() .x-]+$/i.test(phone))return;
  return {name,email,phone,subject,message};
}
function httpsOrigin(v:string):string{
  try {const u=new URL(v);return u.protocol==="https:"&&u.origin===v&&v.length<256 ? u.origin : "";}catch{return "";}
}
const codeStatus=(code:string):number=>{
  if(code==="ok")return 200;
  if(code==="not_found")return 404;
  if(code==="rate_limited")return 429;
  if(code==="invalid")return 400;
  if(code==="recipient_changed")return 409;
  return 503;
};

export async function handleFormsRequest(mode:"management"|"submissions"|"worker", req:Request, cfg:FormServiceOptions):Promise<Response>{
  const {backend,email}=cfg;
  const origin=httpsOrigin(header(req,"Origin"));
  const allowOrigin=mode==="management"&&origin===cfg.appOrigin?origin:mode==="submissions"&&origin?origin:"";
  if(!cfg[mode])return respond("unavailable",503,allowOrigin);
  if(req.method==="OPTIONS")return allowOrigin?respond("ok",204,allowOrigin):respond("forbidden",403);
  if(req.method!=="POST")return respond("method",405,allowOrigin);
  if(mode!=="worker"&&!allowOrigin)return respond("forbidden",403);
  try{
    if(mode==="submissions"){
      if(!validSecret(cfg.pepper)||!email||!cfg.worker)return respond("unavailable",503,allowOrigin);
      const input=await bounded(req);
      if(Object.keys(input).some(k=>!["key","formId","requestId","fields","website","consent"].includes(k)) ||
         !uuid.test(text(input.key))||!uuid.test(text(input.requestId))||!formId.test(text(input.formId))||input.consent!==true)
        return respond("invalid",400,allowOrigin);
      if(input.website!==""&&input.website!==undefined)return respond("invalid",400,allowOrigin);
      const data=validateVisitorEnquiry(input.fields);
      if(!data)return respond("invalid",400,allowOrigin);
      const code=await backend.rpc("fw_forms_submit",{p_key:input.key,p_origin:origin,p_form:input.formId,p_request:input.requestId,
        p_sender:await bucket(cfg.pepper,"submission:"+data.email),p_data:data});
      return respond(code==="ok"?"ok":code==="rate_limited"?"rate_limited":code==="invalid"?"invalid":"unavailable",codeStatus(text(code)),allowOrigin);
    }
    if(mode==="worker"){
      const credential=header(req,"Authorization");
      if(!validSecret(cfg.workerSecret)||credential.length>270||await digest(credential)!==await digest("Bearer "+cfg.workerSecret))
        return respond("unauthorized",401);
      const input=await bounded(req,1024);
      if(input.action==="purge"){ await backend.rpc("fw_forms_purge"); return respond("ok"); }
      if(input.action!=="process")return respond("invalid",400);
      if(!email)return respond("unavailable",503);
      let handled=0;
      for(let i=0;i<5;i++){
        const job=object(await backend.rpc("fw_forms_claim"));
        if(!job)break;
        if(job.skip===true)continue;
        const id=text(job.id), lease=text(job.lease);
        const finish=(state:string)=>backend.rpc("fw_forms_finish",{p_id:id,p_lease:lease,p_state:state});
        const to=validEmail(job.recipient),replyTo=validEmail(job.email);
        if(!to||!replyTo){await finish("failed");continue;}
        const message="A new enquiry was submitted through Fastwebs.\n\n"+
          [`Form: ${text(job.formTitle)}`,`Name: ${text(job.name)}`,`Email: ${replyTo}`,
           text(job.phone)?`Phone: ${text(job.phone)}`:"",text(job.subject)?`Topic: ${text(job.subject)}`:"",
           "",text(job.message)].filter((x,i)=>Boolean(x)||i===5).join("\n");
        try{
          const sent=await email.send({to,replyTo,key:`fastwebs-enquiry/${id}`,subject:"New website enquiry",text:message});
          await finish(sent.ok?"accepted":sent.retry?"retrying":"failed");
        }catch{await finish("retrying");}
        handled++;
      }
      return respond("ok",200,"",{handled});
    }

    const input=await bounded(req,4096);
    if(Object.keys(input).some(k=>!["action","websiteId","formId","expectedEmail","code"].includes(k)))return respond("invalid",400,allowOrigin);
    const credential=header(req,"Authorization");
    if(!credential.startsWith("Bearer ")||credential.length>8192)return respond("unauthorized",401,allowOrigin);
    const owner=await backend.owner(credential.slice(7));
    if(!owner||!uuid.test(owner))return respond("unauthorized",401,allowOrigin);
    const site=text(input.websiteId),form=text(input.formId),action=text(input.action);
    if(!siteId.test(site)||!formId.test(form)||!["status","begin","confirm"].includes(action))return respond("invalid",400,allowOrigin);
    const ids={p_owner:owner,p_site:site,p_form:form};
    const saved=object(await backend.rpc("fw_forms_recipient",ids));
    if(!saved||saved.code!=="ok")return respond(text(saved?.code)||"unavailable",codeStatus(text(saved?.code)),allowOrigin);
    const to=validEmail(saved.email);
    if(!to)return respond("invalid",400,allowOrigin);
    // An editor may show a different address from the last saved document.
    // The expectation is only a guard; the destination always comes from the owner-scoped RPC.
    if(input.expectedEmail!==undefined){
      const expected=validEmail(input.expectedEmail);
      if(!expected)return respond("invalid",400,allowOrigin);
      if(expected!==to)return respond("recipient_changed",409,allowOrigin);
    }
    if(action==="status"||saved.state==="verified")return respond("ok",200,allowOrigin,{state:saved.state});
    if(!validSecret(cfg.pepper))return respond("unavailable",503,allowOrigin);
    const digestCode=(code:string)=>bucket(cfg.pepper,JSON.stringify(["delivery-code",site,to,code]));
    if(action==="begin"){
      if(!email)return respond("unavailable",503,allowOrigin);
      const sample=new Uint32Array(1); // Rejection sampling gives an unbiased eight-digit code.
      do {crypto.getRandomValues(sample);} while(sample[0]!>=4_200_000_000);
      const code=String(sample[0]!%100_000_000).padStart(8,"0");
      const p_digest=await digestCode(code);
      const result=await backend.rpc("fw_forms_challenge",{...ids,p_address:to,p_digest,p_bucket:await bucket(cfg.pepper,"verification:"+to)});
      if(result==="verified")return respond("ok",200,allowOrigin,{state:"verified"});
      if(result!=="pending")return respond(text(result)||"unavailable",codeStatus(text(result)),allowOrigin);
      const mail=await email.send({to,subject:"Verify your Fastwebs enquiry address",key:`fastwebs-verification/${p_digest}`,
        text:`Your Fastwebs verification code is ${code}. Enter it in the contact section’s Enquiry delivery settings within 15 minutes. If you didn’t request it, ignore this message.`});
      return mail.ok?respond("ok",200,allowOrigin,{state:"pending"}):respond("delivery_unavailable",503,allowOrigin);
    }
    const code=text(input.code);
    if(!/^\d{8}$/.test(code))return respond("invalid",400,allowOrigin);
    const result=await backend.rpc("fw_forms_confirm",{...ids,p_address:to,p_digest:await digestCode(code)});
    return result==="verified"?respond("ok",200,allowOrigin,{state:"verified"})
      :respond(text(result)||"invalid",codeStatus(text(result)),allowOrigin);
  }catch(error){
    // Never log exception payloads, tokens, provider errors, or visitor details.
    return error instanceof BadInput?respond("invalid",error.status,allowOrigin):respond("unavailable",503,allowOrigin);
  }
}

export function createResendProvider(apiKey:string, sender:string, request:typeof fetch=fetch):MailProvider{
  async function call(path:string, init:RequestInit) {
    return request("https://api.resend.com/emails"+path,{...init,redirect:"error",signal:AbortSignal.timeout(9000),
      headers:{"Authorization":`Bearer ${apiKey}`,"Content-Type":"application/json",...(init.headers||{})}});
  }
  return {
    async send(mail){
      const result=await call("",{method:"POST",headers:{"Idempotency-Key":mail.key},body:JSON.stringify({
        from:sender,to:[mail.to],subject:mail.subject,text:mail.text,...(mail.replyTo?{reply_to:mail.replyTo}:{})})});
      if(!result.ok)return {ok:false,retry:result.status===429||result.status===408||result.status>=500};
      const data=object(await result.json());
      return typeof data?.id==="string"&&uuid.test(data.id)?{ok:true,id:data.id}:{ok:false,retry:true};
    },

  };
}
