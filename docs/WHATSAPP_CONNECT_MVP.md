# WeLanterns WhatsApp Connect — MVP Implementation Blueprint

**Status:** Foundation specification  
**Target:** Internal WeLanterns Capital CRM first; commercial multi-tenant product later  
**Implementation branch:** feat/whatsapp-connect-mvp  
**Principle:** Protect existing customer relationships. No primary-number migration or outbound campaign without explicit approval.

## 1. Product decision

Build WhatsApp capabilities inside the existing WeLanterns CRM, not as a separate disconnected application.

The first release is an internal customer communication and service workspace. The architecture must keep provider-specific WhatsApp code behind an adapter so a future multi-business product can support direct Meta Cloud API and approved BSPs without rewriting CRM workflows.

## 2. Immediate launch scope

### P0 — Required for the first usable release
1. WhatsApp connection status and setup checklist (never display "connected" until credentials and webhook verification succeed).
2. Shared conversation inbox with inbound/outbound direction, timestamps, delivery status and search.
3. Contact profile linked to existing CRM client/lead records where a verified phone-number match exists.
4. Contact protection labels: VIP, Existing Client, Prospect, Do Not Automate, Marketing Opt-in, Service-only.
5. Automation policy engine: default manual; VIP and Do Not Automate always bypass bot replies; explicit human takeover pauses automation.
6. Customer-request/case creation from a conversation, linked to existing CRM leads/clients and assigned owner.
7. Basic service menu in English, Hindi and Marathi, with natural-language fallback and human handoff.
8. Message-template registry with category, approval status, language, variables and cost category.
9. Consent ledger recording purpose, source, timestamp, wording/version, status and withdrawal.
10. Usage/cost ledger and safety limits; outbound marketing disabled by default.
11. Audit log for staff actions, contact classification, document access and outbound sends.
12. Mobile-responsive interface with accessible contrast and keyboard navigation.

### P1 — Customer-value workflows
- EMI and loan repayment calculator (transparent formula and assumptions).
- Bank complaint drafting assistant and escalation checklist.
- Loan-statement explanation: extracted facts, calculations, missing data and lender-confirmation flags.
- Insurance-policy explanation: coverage, exclusions, waiting periods and claims checklist; never promise claim acceptance.
- Secure document intake with explicit purpose consent, access controls and retention/deletion policy.
- Request status updates and customer feedback.

### P2 — After internal validation
- ITR document checklist and CA referral workflow.
- Appointment booking and reminders.
- CRM-triggered, consented utility notifications.
- External business onboarding, tenant billing and self-serve configuration.
- Additional languages and country-specific compliance packs.

## 3. Relationship-protection rules

- Keep the existing WhatsApp Business App number untouched during initial development and testing.
- Start with Meta's test number or a separate dedicated API number.
- Evaluate Coexistence only after confirming account eligibility, supported provider/onboarding path, chat-history scope and feature limitations.
- Never import or message all address-book contacts simply because their numbers are saved.
- VIP contacts: no bot greeting, no auto-menu, no campaign, no AI response unless a human explicitly enables a specific workflow.
- Existing clients: manual by default; automation only after the customer requests a service.
- Human takeover is immediate and persistent until the assigned agent resumes automation.
- Ignore/record outbound app messages as outbound events; never treat them as fresh inbound requests.
- Use webhook event IDs/message IDs for idempotency and deduplication.

## 4. Competitive product lessons

| Provider | Strength to learn from | Trade-off for our first release |
|---|---|---|
| Meta Cloud API | Official infrastructure, direct control, no mandatory BSP inbox subscription | We must build inbox, workflows, monitoring and support |
| AiSensy | Accessible SMB onboarding, campaigns and no-code automation | Free tier feature limits; not our core architecture |
| WATI | Shared inbox, routing, team collaboration and automation | Recurring software subscription |
| Interakt | Commerce/CRM workflows and customer engagement | Paid platform plans and provider dependence |
| Gallabox | No-code flows, lead routing and automation | Recurring subscription and usage charges |
| Gupshup | Enterprise API and high-volume messaging | More infrastructure-oriented; commercial terms to verify |
| Twilio | Developer APIs and global communications | Additional per-message platform fee can apply |
| 360dialog | Developer-first WhatsApp access and Coexistence documentation | Per-number subscription/provider terms |
| respond.io | Omnichannel inbox, workflow automation and AI agents | Higher-cost support-team platform |

**Decision:** Use Meta Cloud API directly for the owned internal build. Use provider free trials only as a short validation fallback; do not make the product dependent on a provider's proprietary chatbot builder.

## 5. Technical architecture

- Frontend: existing Next.js 16 CRM app.
- Auth and database: existing Supabase project; use existing authenticated server/client patterns.
- API boundary: Next.js Route Handlers for webhook verification, inbound webhook processing and outbound send requests.
- Provider adapter: a WhatsAppProvider interface with a Meta Cloud API implementation first.
- Webhook processing: verify Meta signature, validate payload, persist raw event metadata safely, deduplicate, normalize message/status events, enqueue processing, return quickly.
- Message sender: enforce recipient consent, WhatsApp 24-hour customer-service window, approved template requirements, contact automation policy and rate/cost caps before sending.
- Files: private Supabase Storage bucket, signed URLs, strict RLS and retention controls. Never expose public document URLs.
- AI: optional provider-neutral service; no AI API dependency for MVP. Deterministic calculators and human review first.
- Multi-tenancy: include workspace_id on new records from the beginning; enforce workspace isolation in database policies before any external client is onboarded.

## 6. Proposed data model

Create additive migrations only; do not alter existing CRM tables destructively.

- wa_workspaces: workspace, provider, WABA/phone identifiers, status, settings (no plaintext access tokens).
- wa_contacts: normalized WhatsApp ID/phone, linked client_id/lead_id, contact category, automation mode.
- wa_consent_events: contact, purpose, source, notice version, granted/withdrawn timestamp and evidence.
- wa_conversations: contact, channel, assigned user, state, last message, human takeover flag.
- wa_messages: provider message ID, conversation, direction, type, text/media metadata, template/category, delivery state, timestamps.
- wa_webhook_events: provider event ID/hash, received timestamp, processing status and safe error metadata.
- wa_templates: template name, language, category, approval status and variable schema.
- wa_cases: linked conversation/client/lead, service type, case status, owner, priority and resolution metadata.
- wa_documents: private storage path, purpose, consent event, retention date, processing status and access audit metadata.
- wa_automation_rules: trigger, conditions, action, enabled state, priority and workspace.
- wa_usage_ledger: message category, recipient country, provider cost, currency, billing reference and workspace.
- wa_audit_log: actor, action, target and timestamp.

Use UUIDs, UTC timestamps, phone normalization to E.164, indexes for workspace/contact/message lookup, unique provider message/event IDs and RLS policies for every tenant-scoped table.

## 7. Core message rules

1. A customer-initiated message starts/continues the service conversation window according to Meta's current policy.
2. Within the open service window, use interactive list/reply buttons and ordinary service replies where supported.
3. Outside the service window, only send an approved template for an allowed purpose and with the required consent.
4. Never classify a marketing message as utility to avoid fees or policy checks.
5. Never send campaigns to scraped, purchased or merely saved contacts.
6. Provide a clear human-support route and respect opt-outs immediately.
7. Record provider message IDs and delivery/read/failure statuses.
8. Rate-limit retries and never retry a non-idempotent send blindly.

## 8. First three customer journeys

### A. Loan statement help
Consent → secure upload → extraction → key facts and calculations → uncertainty flags → human review option → case summary → deletion/retention handling.

### B. Bank complaint drafting
Select issue → collect minimum necessary facts → generate editable complaint draft → show official bank/grievance escalation route → customer confirms submission → record reference and follow-up date.

### C. EMI calculator
Collect principal, annual interest rate, remaining tenure and repayment frequency → calculate EMI and total interest → show assumptions and formula → offer human assistance. No bank credentials required.

## 9. UI design system

Use existing WeLanterns brand foundations:
- Deep navy: #09172F (primary shell)
- Royal navy: #102653 (navigation and primary actions)
- Champagne gold: #D5A63B (small highlights, active states, premium accents)
- Off-white: #F5F7FB (main workspace background)
- White: #FFFFFF (cards and content surfaces)
- Slate: #64748B (secondary text)
- Success: restrained green; warning: amber; error: red.

UI rules:
- Simple labels, plain Indian English, Marathi/Hindi language choices.
- Minimum 14px body text; 13px only for secondary metadata.
- Gold is an accent, not a large background.
- Clear status chips: New, Open, Waiting, Assigned, Resolved, Failed.
- One obvious primary action per screen.
- Mobile-first inbox; desktop three-pane layout (conversation list, chat, customer profile).
- Accessible focus states and WCAG AA contrast.

Navigation proposal:
CRM Dashboard → WhatsApp → Inbox | Contacts | Cases | Automations | Templates | Analytics | Settings.

## 10. Security, privacy and compliance gates

- Secrets only in server-side environment variables or a proper secret manager; never commit tokens or expose them to browser bundles.
- Verify Meta webhook signatures and HTTPS.
- RLS on all tenant-scoped tables; test cross-tenant denial.
- Least-privilege roles and audit logs.
- Private storage and expiring signed URLs.
- Consent by purpose; separate service and marketing consent.
- Clear privacy notice, purpose limitation, retention schedule, deletion and withdrawal process.
- Mask sensitive financial identifiers in inbox previews and logs.
- No OTP/PIN/password/card CVV collection.
- AI must distinguish extracted source facts from calculations and assumptions; uncertain/high-impact outputs require human review.
- No regulated investment recommendation or insurance solicitation without the required authorisation and review.

## 11. Go-live gates

Do not connect the primary WhatsApp number or launch outbound messaging until all are true:
- Meta Business Portfolio/WABA ownership and permissions confirmed.
- Number eligibility and Coexistence/registration impact documented.
- Webhook challenge and signature verification pass.
- Inbound, outbound, status and duplicate-event tests pass.
- VIP/manual bypass test passes.
- Opt-out and consent tests pass.
- Template approval and 24-hour-window enforcement pass.
- Usage/cost limits and alerting pass.
- RLS and private-file access tests pass.
- Rollback and incident owner documented.

## 12. Today's execution checklist

1. Confirm this branch is the development target; do not merge to main yet.
2. Add WhatsApp navigation and a clearly labelled disconnected/setup state.
3. Build inbox/contact/case UI shell with no fake live data.
4. Add database migration only after inspecting current Supabase schema and existing RLS conventions.
5. Implement webhook verification and normalized event persistence.
6. Connect Meta test number; run end-to-end tests.
7. Only after approval, evaluate the dedicated production number or Coexistence.

**Non-negotiable:** "₹0 software subscription" is the target, not "zero operating cost". Meta message charges, hosting limits, storage and any AI processing must be disclosed and monitored. No production activation, primary-number migration, bulk import or outbound campaign without explicit approval.
