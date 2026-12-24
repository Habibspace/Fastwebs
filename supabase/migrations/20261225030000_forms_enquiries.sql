-- Prepared only. No publishing bindings, scheduling, provider credentials, or browser grants.
begin;
create schema if not exists fastwebs_forms;
revoke all on schema fastwebs_forms from public, anon, authenticated;

create table fastwebs_forms.recipients (
  website_id text not null references public.websites(id) on delete cascade,
  address text not null check(length(address) between 3 and 254),
  verified_at timestamptz,
  challenge_hash text,
  challenge_until timestamptz,
  attempts integer not null default 0,
  sent_at timestamptz,
  quota_bucket text,
  quota_start timestamptz,
  quota_count integer not null default 0,
  primary key (website_id,address)
);
create index forms_recipient_quota on fastwebs_forms.recipients(quota_bucket,quota_start);

-- Only a future trusted publisher may write these bindings from a validated website version.
create table fastwebs_forms.publications (
  website_id text primary key references public.websites(id) on delete cascade,
  public_key uuid unique not null default gen_random_uuid(),
  origin text not null check(origin~'^https://[A-Za-z0-9][A-Za-z0-9.-]+$'),
  active boolean not null default false,
  default_email text,
  forms jsonb not null default '{}' check(jsonb_typeof(forms)='object')
);

-- An outbox, not an enquiries inbox. Remove message text and reply address when delivery stops.
create table fastwebs_forms.outbox (
  id uuid primary key default gen_random_uuid(),
  website_id text not null references public.websites(id) on delete cascade,
  form_id text not null,
  request_id uuid not null,
  sender_bucket text not null check(sender_bucket~'^[a-f0-9]{64}$'),
  recipient text not null,
  payload jsonb,
  state text not null default 'queued' check(state in('queued','retrying','accepted','failed','cancelled')),
  attempts integer not null default 0,
  lease uuid,
  lease_until timestamptz,
  created_at timestamptz not null default now(),
  next_at timestamptz not null default now(),
  expires_at timestamptz not null default (now()+interval '12 hours'),
  unique(website_id,form_id,request_id),
  check((state in('queued','retrying'))=(payload is not null))
);
create index forms_outbox_due on fastwebs_forms.outbox(next_at) where state in('queued','retrying');
create index forms_submission_budget on fastwebs_forms.outbox(website_id,created_at desc);
create index forms_sender_budget on fastwebs_forms.outbox(website_id,sender_bucket,created_at desc);

alter table fastwebs_forms.recipients enable row level security;
alter table fastwebs_forms.publications enable row level security;
alter table fastwebs_forms.outbox enable row level security;
revoke all on all tables in schema fastwebs_forms from public, anon, authenticated;

create or replace function public.fw_forms_recipient(p_owner uuid,p_site text,p_form text)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare contact jsonb; resolved text; state text; cfg fastwebs_forms.recipients%rowtype;
begin
  if not exists(select 1 from public.websites where id=p_site and owner_id=p_owner) then return '{"code":"not_found"}'; end if;
  select s into contact from public.websites w
    cross join lateral jsonb_array_elements(w.document->'pages') p
    cross join lateral jsonb_array_elements(p->'sections') s
    where w.id=p_site and w.owner_id=p_owner and p->>'id'=split_part(p_form,':',1)
      and s->>'id'=split_part(p_form,':',2) and s->>'type'='core.contact'
      and s->>'variant' in ('editorial-enquiry','enquiry-card') limit 1;
  if not found or contact->'enquiryDelivery'->>'method'='whatsapp' then return '{"code":"unavailable"}'; end if;
  select lower(btrim(coalesce(contact->'enquiryDelivery'->>'email', w.document->'brand'->>'email','')))
    into resolved from public.websites w where w.id=p_site and w.owner_id=p_owner;
  if resolved is null or length(resolved)>254 or resolved !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then return '{"code":"invalid"}'; end if;
  select * into cfg from fastwebs_forms.recipients r where r.website_id=p_site and r.address=resolved;
  state:=case when cfg.verified_at is not null then 'verified'
    when cfg.challenge_until>now() and cfg.attempts<5 then 'pending' else 'unverified' end;
  return jsonb_build_object('code','ok','email',resolved,'state',state);
end;
$fn$;

create or replace function public.fw_forms_challenge(p_owner uuid,p_site text,p_form text,p_address text,p_digest text,p_bucket text)
returns text language plpgsql security definer set search_path='' as $fn$
declare resolved jsonb; cfg fastwebs_forms.recipients%rowtype;
begin
  if p_digest is null or p_digest !~ '^[a-f0-9]{64}$' or p_bucket is null or p_bucket !~ '^[a-f0-9]{64}$' then return 'invalid'; end if;
  -- Site lock plus a destination lock bound verification mail even across separate sites.
  perform pg_catalog.pg_advisory_xact_lock(7101,pg_catalog.hashtext(p_site));
  perform pg_catalog.pg_advisory_xact_lock(7102,pg_catalog.hashtext(p_bucket));
  resolved:=public.fw_forms_recipient(p_owner,p_site,p_form);
  if resolved->>'code'<>'ok' then return resolved->>'code'; end if;
  if resolved->>'email' is distinct from p_address then return 'unavailable'; end if;
  if resolved->>'state'='verified' then return 'verified'; end if;
  select * into cfg from fastwebs_forms.recipients r where r.website_id=p_site and r.address=p_address for update;
  if cfg.sent_at>now()-interval '2 minutes' then return 'rate_limited'; end if;
  if coalesce((select sum(quota_count) from fastwebs_forms.recipients r
    where r.website_id=p_site and r.quota_start>now()-interval '1 day'),0)>=12
    or coalesce((select sum(quota_count) from fastwebs_forms.recipients r
    where r.quota_bucket=p_bucket and r.quota_start>now()-interval '1 day'),0)>=5 then return 'rate_limited'; end if;
  insert into fastwebs_forms.recipients as r (website_id,address,challenge_hash,challenge_until,attempts,sent_at,quota_bucket,quota_start,quota_count)
    values (p_site,p_address,p_digest,now()+interval '15 minutes',0,now(),p_bucket,now(),1)
  on conflict(website_id,address) do update set challenge_hash=excluded.challenge_hash,challenge_until=excluded.challenge_until,
    attempts=0,sent_at=now(),quota_bucket=p_bucket,
    quota_count=case when r.quota_start>now()-interval '1 day' then r.quota_count+1 else 1 end,
    quota_start=case when r.quota_start>now()-interval '1 day' then r.quota_start else now() end;
  return 'pending';
end;
$fn$;

create or replace function public.fw_forms_confirm(p_owner uuid,p_site text,p_form text,p_address text,p_digest text)
returns text language plpgsql security definer set search_path='' as $fn$
declare resolved jsonb; cfg fastwebs_forms.recipients%rowtype;
begin
  if p_digest is null or p_digest !~ '^[a-f0-9]{64}$' then return 'invalid'; end if;
  resolved:=public.fw_forms_recipient(p_owner,p_site,p_form);
  if resolved->>'code'<>'ok' then return resolved->>'code'; end if;
  if resolved->>'email' is distinct from p_address then return 'unavailable'; end if;
  select * into cfg from fastwebs_forms.recipients r where r.website_id=p_site and r.address=p_address for update;
  if not found then return 'invalid'; end if;
  if cfg.verified_at is not null then return 'verified'; end if;
  if cfg.challenge_until is null or cfg.challenge_until<=now() then return 'invalid'; end if;
  if cfg.attempts>=5 then return 'rate_limited'; end if;
  if cfg.challenge_hash is distinct from p_digest then
    update fastwebs_forms.recipients set attempts=attempts+1 where website_id=p_site and address=p_address;
    return 'invalid';
  end if;
  update fastwebs_forms.recipients set verified_at=now(),challenge_hash=null,challenge_until=null
    where website_id=p_site and address=p_address;
  return 'verified';
end;
$fn$;

create or replace function public.fw_forms_submit(p_key uuid,p_origin text,p_form text,p_request uuid,p_sender text,p_data jsonb)
returns text language plpgsql security definer set search_path='' as $fn$
declare publication fastwebs_forms.publications%rowtype; form jsonb; destination_email text;
begin
  select * into publication from fastwebs_forms.publications w where w.public_key=p_key and w.active and w.origin=p_origin for update;
  if not found then return 'unavailable'; end if;
  form:=publication.forms->p_form;
  if form is null or (form->>'kind') is distinct from 'enquiry'
      or coalesce(form->>'method','email') not in('email','both') then return 'unavailable'; end if;
  destination_email:=lower(btrim(coalesce(form->>'email',publication.default_email,'')));
  if not exists(select 1 from fastwebs_forms.recipients r where r.website_id=publication.website_id and r.address=destination_email and r.verified_at is not null) then
    return 'unavailable';
  end if;
  if exists(select 1 from fastwebs_forms.outbox j where j.website_id=publication.website_id and j.form_id=p_form and j.request_id=p_request) then return 'ok'; end if;
  if (form->>'phoneRequired')='true' and nullif(p_data->>'phone','') is null then return 'invalid'; end if;
  if (select count(*) from fastwebs_forms.outbox j where j.website_id=publication.website_id and j.created_at>now()-interval '10 minutes')>=50
    or (select count(*) from fastwebs_forms.outbox j where j.website_id=publication.website_id and j.sender_bucket=p_sender and j.created_at>now()-interval '10 minutes')>=4
    then return 'rate_limited'; end if;
  insert into fastwebs_forms.outbox (website_id,form_id,request_id,sender_bucket,recipient,payload)
     values(publication.website_id,p_form,p_request,p_sender,destination_email,
       jsonb_build_object('name',p_data->>'name','email',p_data->>'email','message',p_data->>'message',
        'formTitle',left(coalesce(form->>'title','Enquiry'),140),
        'phone',case when (form->>'phone')='true' then p_data->>'phone' end,
        'subject',case when (form->>'subject')='true' then p_data->>'subject' end));
  return 'ok';
end;
$fn$;

create or replace function public.fw_forms_claim()
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare job fastwebs_forms.outbox%rowtype;
begin
  select * into job from fastwebs_forms.outbox j
    where j.state in('queued','retrying') and j.next_at<=now() and (j.lease_until is null or j.lease_until<=now())
    order by j.next_at,j.id limit 1 for update skip locked;
  if not found then return null; end if;
  if not exists(select 1 from fastwebs_forms.publications p join fastwebs_forms.recipients r on r.website_id=p.website_id
    where p.website_id=job.website_id and p.active and r.address=job.recipient and r.verified_at is not null
      and p.forms->job.form_id->>'kind'='enquiry' and coalesce(p.forms->job.form_id->>'method','email') in('email','both')
      and lower(btrim(coalesce(p.forms->job.form_id->>'email',p.default_email,'')))=job.recipient) then
    update fastwebs_forms.outbox set state='cancelled',payload=null,lease=null,lease_until=null where id=job.id;
    return '{"skip":true}';
  end if;
  if job.attempts>=5 or job.expires_at<=now() then
    update fastwebs_forms.outbox set state='failed',payload=null,lease=null,lease_until=null where id=job.id;
    return '{"skip":true}';
  end if;
  update fastwebs_forms.outbox set lease=gen_random_uuid(),lease_until=now()+interval '2 minutes',attempts=attempts+1
    where id=job.id returning * into job;
  return jsonb_build_object('id',job.id,'lease',job.lease,'recipient',job.recipient)||job.payload;
end;
$fn$;

create or replace function public.fw_forms_finish(p_id uuid,p_lease uuid,p_state text)
returns boolean language plpgsql security definer set search_path='' as $fn$
begin
  if p_state is null or p_state not in('accepted','failed','retrying') then return false; end if;
  update fastwebs_forms.outbox j set state=p_state,lease=null,lease_until=null,
    next_at=now()+make_interval(mins=>least(30,greatest(1,j.attempts*j.attempts))),
    payload=case when p_state='retrying' then j.payload else null end
    where j.id=p_id and j.lease=p_lease and j.state in('queued','retrying');
  return found;
end;
$fn$;

create or replace function public.fw_forms_purge()
returns void language plpgsql security definer set search_path='' as $fn$
begin
  update fastwebs_forms.outbox set state='failed',payload=null,lease=null,lease_until=null where expires_at<=now()
    and state in('queued','retrying') and (lease_until is null or lease_until<=now());
  delete from fastwebs_forms.outbox where created_at<now()-interval '24 hours' and state not in('queued','retrying');
  update fastwebs_forms.recipients set challenge_hash=null,challenge_until=null where challenge_until<=now();
  delete from fastwebs_forms.recipients where verified_at is null and sent_at<now()-interval '2 days';
end;
$fn$;

revoke all on function public.fw_forms_recipient(uuid,text,text),public.fw_forms_challenge(uuid,text,text,text,text,text),
  public.fw_forms_confirm(uuid,text,text,text,text),public.fw_forms_submit(uuid,text,text,uuid,text,jsonb),
  public.fw_forms_claim(),public.fw_forms_finish(uuid,uuid,text),public.fw_forms_purge() from public,anon,authenticated;
grant execute on function public.fw_forms_recipient(uuid,text,text),public.fw_forms_challenge(uuid,text,text,text,text,text),
  public.fw_forms_confirm(uuid,text,text,text,text),public.fw_forms_submit(uuid,text,text,uuid,text,jsonb),
  public.fw_forms_claim(),public.fw_forms_finish(uuid,uuid,text),public.fw_forms_purge() to service_role;
commit;
