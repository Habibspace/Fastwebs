# Fastwebs: enquiry delivery in Build Mode

## Review this version

Select **Build → Contact → Content** on AXIOMA. Look for **Enquiry delivery** above the existing form fields. Choose Email, WhatsApp, or Both. Email inherits Business information → Email; WhatsApp inherits only the explicitly recorded Business WhatsApp number. A regular telephone number is never substituted. A missing WhatsApp number can be added once from the inspector or in Business information. Use **Change recipient** / **Change number** for a form-specific override, or **Use business email** / **Use business WhatsApp** to restore inheritance.

This replaces the unapproved separate Forms & Enquiries settings and inbox proposal. There is no standalone page, inbox, Dashboard navigation, or visitor/email management bundle. Ordinary contact links, newsletter forms, and sample requests remain separate. AXIOMA's scenic enquiry, other Enquiry Cards, and Editorial Enquiry all share this behavior. Existing layout, visual fields, Pitch Mode, and editor operations remain in place.

Overrides are optional fields on the existing V3 section, not duplicated defaults. The normal owner document retains them through history, save/reopen and duplication. Switching between supported forms preserves them; switching to a non-form removes them. Operational choices and private destinations are stripped from shareable frozen snapshots and hosted previews. Ordinary public brand email and website design are preserved. Draft canvases and public draft links never get the published delivery capability and do not send or open WhatsApp.

## Delivery behavior

- Email and WhatsApp are separate actions when both are available. Email uses a shared server endpoint with an explicit publishing capability. When WhatsApp is available, the shared form builds a validated [click-to-chat link](https://faq.whatsapp.com/591339899867293) using an international number and a bounded, encoded message. The visitor reviews and sends it in WhatsApp. No WhatsApp Business API, automation service, or paid dependency is added.
- The email service never trusts a visitor-supplied recipient. The owner-only verification endpoint reads the effective address from the saved website and form; the editor saves pending edits before looking up or verifying it. Verification occurs inline with an emailed, expiring, single-use 8-digit code, scoped to the website and address. The server uses a keyed digest for the code and applies attempt and send-rate limits; there is no separate verification page. The business's recipient does not need a Fastwebs account.
- A future trusted publisher must resolve the saved settings into a verified, origin-bound publishing contract. Draft edits do not silently retarget an existing deployment. Endpoints remain fail-closed by default and no existing route injects a production capability.

## Simpler backend

The prepared migration adds three private tables: verified recipients, trusted publication bindings, and a short-lived notification outbox. There is no inbox table or list/read CRM endpoint. Browser roles receive no table access or service RPC execution rights; management verifies Supabase Auth and site ownership, and RLS is enabled. Publication key, exact origin and form ID are checked together. Strict request validation, bounded bodies, explicit email consent, a honeypot, and atomically enforced per-site and per-sender ceilings limit abuse. This is not a confidential medical or privileged intake system.

The worker leases jobs, keeps a stable per-job provider idempotency key, retries transient failures, and removes the message payload once the provider accepts it or the job terminally fails/cancels. Queue records are purged after 24 hours once maintenance is scheduled. No visitor details, verification codes, or provider responses are written to application logs. Provider acceptance is not a claim of recipient delivery. Already in-flight messages cannot be recalled.

## Activation remains a separate approval

1. Review and apply the new migration only in an approved staging Supabase environment first. Nothing from either Forms review has been applied to production.
2. Verify a sender domain and configure a server-side transactional provider such as [Resend](https://resend.com/docs/api-reference/emails/send-email), protected worker scheduling, and the retention purge. The verification code, abuse hashes, and worker authentication require distinct server-side secrets. Never ship credentials in Vite.
3. Verify a real end-to-end email and abuse limits in staging before enabling anything in production. The management, email, submission and worker flags default off. Setup and test delivery remain unverified against a live provider.
4. Connect only a future authorized publication flow to the private binding table and the public form capability. Do not use draft, catalogue or snapshot URLs for sending. There is no new hosting/publishing implementation in this patch.

## Verification

Actual AXIOMA Build Mode in Chromium: inherited email, all three methods, explicit business WhatsApp and no-phone fallback, per-form override and reset, undo/redo, autosave and reopen. The 390px AXIOMA draft form retained its layout and produced zero email or WhatsApp requests. The real candidate migration passed isolated PostgreSQL tests of role privileges/tenant separation, trusted saved-address resolution, code throttling, publish controls, rate limits, deduplication, retries, cancellation, and payload purge.

TypeScript, lint, production build, and the Supabase Edge type check passed. Engine suite: 440/457, with the same 17 baseline failures. Two isolated PostgreSQL integration tests passed. There is no inbox bundle. The verification request adapter is separately lazy-loaded; the visitor renderer grew by approximately 1.9 kB gzipped. No new runtime dependencies were added.

Base release: `22eded164342dbcbefe17ea44cd6c2d7bf37fd8d`. Nothing committed, pushed or deployed. No production migration or real message delivery.
