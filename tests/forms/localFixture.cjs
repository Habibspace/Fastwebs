/* Local PostgreSQL + mail fixture. Not imported by Fastwebs or its Edge Functions. */
const fs=require("node:fs");
const { randomUUID }=require("node:crypto");
const path=require("node:path");
const root=path.resolve(__dirname,"../..");
const migration=path.join(root,"supabase/migrations/20261225030000_forms_enquiries.sql");
const commands={
 fw_forms_recipient:["p_owner","p_site","p_form"],
 fw_forms_challenge:["p_owner","p_site","p_form","p_address","p_digest","p_bucket"],
 fw_forms_confirm:["p_owner","p_site","p_form","p_address","p_digest"],
 fw_forms_submit:["p_key","p_origin","p_form","p_request","p_sender","p_data"],fw_forms_claim:[],
 fw_forms_finish:["p_id","p_lease","p_state"],fw_forms_purge:[],
};
const origin="https://forms-review.example";
const visitorOrigin="https://visitor-review.example";
const formId="page-home:architecture-contact";
const workerSecret="fixture-only-worker-secret-not-a-real-key";
async function makeFixture({PGlite,handlers}){
 const db = new PGlite();
 await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin;
 create table public.websites(id text primary key,owner_id uuid not null,document jsonb not null default '{}');`);
 await db.exec(fs.readFileSync(migration,"utf8"));
 let messages=[];
 const lookup=new Map();
 const backend={
   async owner(token){ return lookup.get(token)?.owner??null; },
   async rpc(method,args={}){
     const keys=commands[method]; if(!keys)throw new Error("Unsupported fixture command");
     const params=keys.map(k=>k==="p_input"||k==="p_data"?JSON.stringify(args[k]??{}):args[k]??null);
     return (await db.query(`select public.${method}(${params.map((_,i)=>'$'+(i+1)).join(',')}) as result`,params)).rows[0]?.result??null;
   },
 };
 const options={
   management:true,submissions:true,worker:true,appOrigin:origin,workerSecret,
   pepper:"fixture-only-hmac-secret-not-a-real-key",
   backend,email:{
     async send(input){
       if(!messages.some(v=>v.key===input.key))messages.push(input);
       if(input.replyTo==="fail@example.test")return {ok:false,retry:false};
       if(input.replyTo==="retry@example.test"&&!lookup.has(input.key)){lookup.set(input.key,{transient:true});return {ok:false,retry:true};}
       return {ok:true,id:"fd37b4b6-41b3-44d9-b9cf-4c46d8630f06"};
     },
   },
 };
 async function tenant(){
   const owner=randomUUID(),token=randomUUID(),site="site_"+randomUUID().replaceAll("-",""),pub=randomUUID();
   const document={brand:{email:"studio@example.test"},pages:[{id:"page-home",sections:[{id:"architecture-contact",type:"core.contact",variant:"enquiry-card"}]}]};
   lookup.set(token,{owner});
   await db.query("insert into public.websites (id,owner_id,document) values($1,$2,$3)",[site,owner,JSON.stringify(document)]);
   await db.query("insert into fastwebs_forms.publications (website_id,public_key,origin,active,default_email,forms) values($1,$2,$3,true,'studio@example.test',$4)",
    [site,pub,visitorOrigin,JSON.stringify({[formId]:{kind:"enquiry",title:"Project enquiry",phone:true,subject:true}})]);
   return {owner,token,site,pub};
 }
 async function request(mode,input, {token,requestOrigin,opts}={}){
   const response=await handlers.handleFormsRequest(mode,new Request(`https://forms-review.example/${mode}`,{method:"POST",headers:{
     "Content-Type":"application/json", ...(token?{Authorization:"Bearer "+token}:{}),
     Origin:requestOrigin??(mode==="submissions"?visitorOrigin:origin),
   },body:JSON.stringify(input)}),{...options,...opts});
   return {status:response.status,body:await response.json(),headers:response.headers};
 }
 const manage=(t,action,patch={},opts={})=>request("management",{websiteId:t.site,formId,action,...patch},{token:t.token,...opts});
 const verify=async(t)=>{
   const sent=await manage(t,"begin");
   if(sent.body.state==="verified")return {result:sent};
   const entry=messages.findLast(m=>m.key.startsWith("fastwebs-verification/"));
   if(!entry||sent.body.state!=="pending")throw new Error("Fixture verification email missing: "+sent.body.code);
   const code=entry.text.match(/code is (\d{8})\b/)[1];
   const result=await manage(t,"confirm",{code});
   return {code,result};
 };
 const submit=(t,patch={},opts={})=>request("submissions",{key:t.pub,formId,requestId:randomUUID(),website:"",consent:true,
   fields:{name:"Test Sender",email:"sender@example.test",phone:"+1 415 555 0111",subject:"A studio commission",message:"I’d like to talk about a new studio project."},...patch},opts);
 const work=(patch={})=>request("worker",{action:"process",...patch},{token:workerSecret});
 return {db,backend,options,tenant,request,manage,verify,submit,work,formId,messages};
}
module.exports={makeFixture,origin,visitorOrigin,formId};
