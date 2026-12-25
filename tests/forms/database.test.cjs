const assert=require("node:assert/strict");
const test=require("node:test");
const {randomUUID}=require("node:crypto");
const {makeFixture,visitorOrigin,formId}=require("./localFixture.cjs");
const handlers=require(process.env.FORMS_HANDLER);
const {PGlite}=require(process.env.PGLITE_PACKAGE);
const newFields={name:"Test Sender",email:"sender@example.test",message:"A real-size sample enquiry"};

test("delivery migration: owner-only verification, inherited overrides, protected and ephemeral queue",async()=>{
 const f=await makeFixture({PGlite,handlers});
 try {
  const a=await f.tenant(),b=await f.tenant();
  for(const role of ["anon","authenticated"]){
   await f.db.exec("set role "+role);
   await assert.rejects(f.db.query("select * from fastwebs_forms.outbox"),/permission denied/i);
   await assert.rejects(f.db.query("select public.fw_forms_claim()"),/permission denied/i);
   await assert.rejects(f.db.query("select public.fw_forms_recipient(null,'x','x')"),/permission denied/i);
   await f.db.exec("reset role");
  }
  assert.equal((await f.manage(b,"status",{websiteId:a.site})).status,404);
  assert.equal((await f.manage(a,"status")).body.state,"unverified");
  assert.equal((await f.manage(a,"begin",{recipient:"untrusted@example.test"})).status,400);
  assert.equal((await f.submit(a)).status,503);
  const v=await f.verify(a);
  assert.equal(v.result.body.state,"verified");
  assert.equal(f.messages[0].to,"studio@example.test");
  assert.equal((await f.manage(a,"begin")).body.state,"verified");
  assert.equal(f.messages.length,1);
  assert.equal((await f.submit(a,{}, {requestOrigin:"https://wrong.example"})).status,503);
  assert.equal((await f.submit(a,{formId:"page-home:fake"})).status,503);
  assert.equal((await f.submit(a,{recipient:"evil@example.test"})).status,400);
  assert.equal((await f.submit(a,{fields:{...newFields,email:"x@example.test\r\nBcc:evil@example.test"}})).status,400);
  assert.equal((await f.submit(a,{consent:false})).status,400);
  assert.equal((await f.submit(a,{website:"honeypot"})).status,400);
  assert.equal((await f.submit(a,{fields:{...newFields,message:"X".repeat(17000)}})).status,413);
  assert.equal((await f.submit(a,{}, {opts:{submissions:false}})).status,503);
  assert.equal((await f.submit(a,{}, {opts:{email:undefined}})).status,503);
  const reqId=randomUUID();
  assert.equal((await f.submit(a,{requestId:reqId,fields:newFields})).body.code,"ok");
  assert.equal((await f.submit(a,{requestId:reqId,fields:newFields})).body.code,"ok");
  let jobs=()=>f.db.query("select * from fastwebs_forms.outbox order by created_at,id");
  assert.equal((await jobs()).rows.length,1);
  const lease=await f.backend.rpc("fw_forms_claim");
  assert.ok(lease.lease); assert.equal(await f.backend.rpc("fw_forms_claim"),null);
  assert.equal(await f.backend.rpc("fw_forms_finish",{p_id:lease.id,p_lease:randomUUID(),p_state:"failed"}),false);
  await f.db.exec("update fastwebs_forms.outbox set lease_until=now()-interval '1 minute'");
  await f.work();
  let job=(await jobs()).rows[0];
  assert.equal(job.state,"accepted");
  assert.equal(job.payload,null,"accepted payload is stripped");
  assert.equal(f.messages[1].to,"studio@example.test");
  assert.equal(f.messages[1].replyTo,"sender@example.test");

  assert.equal((await f.submit(a,{fields:{...newFields,email:"retry@example.test"}})).status,200);
  await f.work();
  assert.ok((await jobs()).rows.some(x=>x.state==="retrying"&&x.payload));
  await f.db.exec("update fastwebs_forms.outbox set next_at=now()");
  await f.work();
  assert.ok(!(await jobs()).rows.some(x=>x.state==="retrying"));
  assert.equal(f.messages.filter(x=>x.replyTo==="retry@example.test").length,1);

  assert.equal((await f.submit(a,{fields:{...newFields,email:"fail@example.test"}})).status,200);
  await f.work();
  assert.ok((await jobs()).rows.some(x=>x.state==="failed"&&x.payload===null));
  for(let i=0;i<3;i++)assert.equal((await f.submit(a,{fields:newFields})).status,200);
  assert.equal((await f.submit(a,{fields:newFields})).status,429);
  await f.db.query("update public.websites set document=jsonb_set(document,'{brand,email}',to_jsonb($2::text)) where id=$1",[a.site,"changed@example.test"]);
  assert.equal((await f.manage(a,"status")).body.state,"unverified");
  assert.equal((await f.verify(a)).result.body.state,"verified");
  assert.equal(f.messages.findLast(x=>x.key.startsWith("fastwebs-verification/")).to,"changed@example.test");
  await f.db.query("update public.websites set document=jsonb_set(document,'{pages,0,sections,0,enquiryDelivery}',$2) where id=$1",
    [a.site,JSON.stringify({email:"custom@example.test",method:"both"})]);
  assert.equal((await f.manage(a,"status")).body.state,"unverified");
  assert.equal((await f.verify(a)).result.body.state,"verified");
  assert.equal(f.messages.findLast(x=>x.key.startsWith("fastwebs-verification/")).to,"custom@example.test");
  // The current draft is not allowed to retarget an already published contract.
  await f.db.query("update fastwebs_forms.publications set forms=jsonb_set(forms,array[$2,'method'],'\"whatsapp\"') where website_id=$1",[a.site,formId]);
  assert.equal((await f.submit(a,{fields:{...newFields,email:"fresh@example.test"}})).status,503);
  await f.work();
  assert.ok((await jobs()).rows.some(x=>x.state==="cancelled"&&x.payload===null));
  await f.db.exec("update fastwebs_forms.outbox set created_at=now()-interval '25 hours'");
  await f.work({action:"purge"});
  assert.equal((await jobs()).rows.length,0);
 }finally{await f.db.close();}
});

test("verification: bounded retries, ownership at every step and fail-closed HTTP gates",async()=>{
 const f=await makeFixture({PGlite,handlers});
 try{
   const a=await f.tenant(),b=await f.tenant();
   assert.equal((await f.manage(a,"begin",{}, {opts:{management:false}})).status,503);
   assert.equal((await f.manage(a,"begin",{}, {requestOrigin:visitorOrigin})).status,403);
   assert.equal((await f.request("worker",{action:"process"},{token:"wrong"})).status,401);
   for(const action of ["status","begin","confirm"]){
     const stale=await f.manage(a,action,{expectedEmail:"not-saved@example.test"});
     assert.equal(stale.status,409);
     assert.deepEqual(stale.body,{code:"recipient_changed"});
   }
   assert.equal(f.messages.length,0);
   assert.equal((await f.manage(a,"status",{expectedEmail:"not an email"})).status,400);
   assert.equal((await f.manage(a,"begin",{expectedEmail:"studio@example.test"})).body.state,"pending");
   assert.equal((await f.manage(a,"begin")).status,429);
   const actual=f.messages[0].text.match(/code is (\d{8})/)[1], wrong=actual==="00000000"?"11111111":"00000000";
   assert.equal((await f.manage(b,"confirm",{websiteId:a.site,code:actual})).status,404);
   for(let i=0;i<5;i++)assert.equal((await f.manage(a,"confirm",{code:wrong})).status,400);
   assert.equal((await f.manage(a,"confirm",{code:actual})).status,429);
   assert.equal((await f.manage(a,"status")).body.state,"unverified");
   assert.equal((await f.db.query("select count(*)::int as count from fastwebs_forms.outbox")).rows[0].count,0);
 }finally{await f.db.close();}
});

test("verification: expiry revokes an unused code and a successful code cannot verify a replacement address",async()=>{
 const f=await makeFixture({PGlite,handlers});
 try{
   const a=await f.tenant();
   assert.equal((await f.manage(a,"begin")).body.state,"pending");
   const expired=f.messages[0].text.match(/code is (\d{8})/)[1];
   await f.db.query("update fastwebs_forms.recipients set challenge_until=now()-interval '1 second',sent_at=now()-interval '3 minutes' where website_id=$1",[a.site]);
   assert.deepEqual((await f.manage(a,"status")).body,{code:"ok",state:"unverified"});
   assert.equal((await f.manage(a,"confirm",{code:expired})).status,400);
   const {code,result}=await f.verify(a);
   assert.deepEqual(result.body,{code:"ok",state:"verified"});
   const before=(await f.db.query("select verified_at,challenge_hash,challenge_until from fastwebs_forms.recipients where website_id=$1",[a.site])).rows[0];
   assert.ok(before.verified_at);
   assert.equal(before.challenge_hash,null);
   assert.equal(before.challenge_until,null);
   assert.equal((await f.manage(a,"confirm",{code})).body.state,"verified");
   assert.deepEqual((await f.db.query("select verified_at,challenge_hash,challenge_until from fastwebs_forms.recipients where website_id=$1",[a.site])).rows[0],before);
   assert.equal(f.messages.length,2);
   await f.db.query("update public.websites set document=jsonb_set(document,'{brand,email}','\"other@example.test\"') where id=$1",[a.site]);
   assert.equal((await f.manage(a,"confirm",{code,expectedEmail:"studio@example.test"})).status,409);
   assert.equal((await f.manage(a,"confirm",{code,expectedEmail:"other@example.test"})).status,400);
   assert.deepEqual((await f.manage(a,"status")).body,{code:"ok",state:"unverified"});
 }finally{await f.db.close();}
});

test("Resend adapter keeps From, Reply-To and idempotency separate and retries only transient rejection",async()=>{
 const calls=[];
 const statuses=[200,429,503,422];
 const provider=handlers.createResendProvider("fixture-not-a-key","Fastwebs <forms@mail.example.test>",async(url,request)=>{
   calls.push({url,request});
   const status=statuses.shift();
   return Response.json(status===200?{id:"fd37b4b6-41b3-44d9-b9cf-4c46d8630f06"}:{message:"fixture response"},{status});
 });
 const mail={to:"owner@example.test",replyTo:"visitor@example.test",subject:"New enquiry",text:"A sample enquiry.",key:"fastwebs-enquiry/test"};
 assert.equal((await provider.send(mail)).ok,true);
 assert.deepEqual(await provider.send(mail),{ok:false,retry:true});
 assert.deepEqual(await provider.send(mail),{ok:false,retry:true});
 assert.deepEqual(await provider.send(mail),{ok:false,retry:false});
 for(const {url,request} of calls){
   assert.equal(url,"https://api.resend.com/emails");
   assert.equal(request.redirect,"error");
   assert.equal(request.headers["Idempotency-Key"],mail.key);
   assert.deepEqual(JSON.parse(request.body),{
     from:"Fastwebs <forms@mail.example.test>",to:[mail.to],reply_to:mail.replyTo,subject:mail.subject,text:mail.text,
   });
 }
});
