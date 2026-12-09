# WeLanterns CRM — Prospecting Hub and Commercial Readiness Plan

Status: implementation specification; no production changes authorised by this file.
Target stack: existing Next.js 16, React 19, Supabase PostgreSQL/Auth/RLS, Vercel, GitHub.
Cost constraint: use the existing stack and free/local tooling wherever practical. Do not create paid services, Supabase branches, or Vercel sandboxes without checking cost.

## Product objective

Build two distinct operating environments inside the same CRM:

1. **Prospecting Hub** — a controlled business-prospect database for research, compliant sourcing, import staging, assignment, calling activity, campaign tracking, suppression, and qualified conversion.
2. **Core CRM** — the system of record for genuine leads, clients, sales, invoices, collections, expenses, follow-ups, tasks, and reporting.

A phone number imported into Prospecting Hub is not automatically a lead or a client. Conversion is an explicit, audited action and must be idempotent.

## Existing production baseline observed 2026-12-09

- Supabase project ref: `nofwutspdczbwllzrdcn`; PostgreSQL 17; project status healthy.
- Public schema: 27 tables, all with RLS enabled.
- At audit time: 134 leads, 2 clients, 2 sales transactions; 132 leads had no client link.
- Existing roles in application code: `super_admin`, `group_admin`, `employee`.
- Existing navigation and role checks assume those three roles. Do not add new profile role values until every server/client type, UI guard, and RLS policy is migrated together.
- Existing repository default branch has no `supabase/` migration directory. Live Supabase migration history contains seven entries through 2026-12-09, including a WhatsApp foundation migration not found in the repository. This is migration-history drift; reconcile before generating or applying new migrations.
- Existing repository includes unit and integration tests, but no build/test execution was performed during the remote read-only audit.

## Important RLS correction

An earlier preliminary interpretation described the two `leads` guard policies as permissive. Direct inspection of `pg_policies` shows both `leads_client_owner_guard` and `leads_employee_vertical_guard` are **RESTRICTIVE** policies for authenticated users. They combine with the existing permissive owner/admin policies as additional AND constraints. Do not change them based on the preliminary interpretation.

The Supabase advisor's multiple-permissive-policy findings concern `clients`, `crm_followups`, and `crm_tasks`, not `leads`. Review these with role-based tests before changing policy composition.

## Prospecting Hub data model

Implement as separate tables; do not put cold prospect imports into `public.leads`.

- `prospect_companies`: company/legal/trading name, website, industry, geography, employee/revenue bands where lawfully sourced, source reference, research status, duplicate key, created/updated audit fields.
- `prospect_contacts`: company FK, contact name, designation, business contact channel, normalized phone/email, verification status, source reference, created/updated audit fields. Allow multiple contacts per company.
- `prospect_import_batches`: uploader, filename/source, import timestamp, counts, validation status, approval status, rollback metadata.
- `prospect_sources`: source type, source URL/document reference, collection date, purpose, lawful-use review status, reviewer and evidence.
- `prospect_contact_permissions`: contact FK, channel, purpose, status, captured source/evidence, captured by/at, expiry and revocation. Permission is per contact + channel + purpose; a verified number is not consent.
- `prospect_user_access`: user FK and Prospecting Hub capability (`researcher`, `caller`, `acquisition_manager`). Keep current Core CRM roles unchanged.
- `prospect_campaigns`: campaign purpose, product/vertical, approved script/material version, start/end dates, status, owner.
- `prospect_assignments`: company/contact, assignee, assigner, assignment date, status and reassignment history.
- `prospect_call_activities`: contact, caller, campaign, call timestamp, disposition, callback date, notes, next action and audit fields.
- `prospect_suppressions`: normalized contact identifier, channel, scope, reason, source and date. Suppression must be checked before any outbound action.
- `prospect_conversions`: source company/contact, target Core CRM lead/client, conversion actor/time, approval and idempotency key.

All tables require explicit grants, RLS, indexes for FKs and frequent filters, constraints, and auditability. Prefer private schemas for internal helper functions. Avoid SECURITY DEFINER unless a reviewed, justified need exists.

## Access model

- Super Admin / Group Admin: full administrative access to both environments.
- Researcher: manage assigned research records and source evidence; no Core CRM access by default.
- Caller: see only assigned, call-eligible contacts and log call outcomes; no bulk export, finance, client, or Core CRM access by default.
- Acquisition Manager: manage assignments/campaigns and approve qualified conversions; no finance access unless separately granted.
- Core CRM employee permissions remain governed by existing vertical/ownership rules.
- Enforce every boundary in PostgreSQL RLS. UI hiding is not security.
- Keep the existing `profiles.role` values unchanged in the first release. Use a separate capability mapping table for Prospecting Hub.

## Import and duplicate-control workflow

1. Upload CSV/XLSX to a staging preview; do not write directly to production prospect tables.
2. Validate required fields, normalize phone/email/domain, validate formats, and report invalid rows.
3. Match company by normalized domain and legal/trading name; match contacts by normalized email/phone within company and global contact duplicate rules.
4. Show duplicates and merge/skip/keep decisions explicitly. Never silently overwrite a contact.
5. Require source, purpose, and compliance review before approving a batch.
6. Import only approved rows in a transaction, tag every row with batch ID, and retain a rollback path.
7. Record who imported, approved, changed, assigned, called, suppressed, or converted each record.

## Calling workflow

MVP is a manual click-to-call workspace using existing device dialler links and structured call logging. No auto-dialer, bulk messaging, purchased anonymous personal-number dumps, or scraping of personal contact data.

Required dispositions: no answer, interested, callback requested, not interested, wrong number, existing customer, do-not-contact, information requested. Every completed call requires a disposition. Do-not-contact creates a durable suppression record and blocks future campaigns.

## Conversion rules

A prospect becomes a Core CRM lead only after documented qualification/engagement and the required communication permission/purpose checks. Before conversion:
- check duplicate phone/email/company and existing leads/clients;
- check suppression and channel/purpose permissions;
- require an authorised approver;
- use an idempotency key to prevent duplicate leads;
- preserve the original prospect, source, batch, campaign, and call history;
- write a conversion audit event;
- do not copy unrelated research fields or unnecessary personal data.

## Compliance guardrails (India)

Design for TRAI TCCCPR/DND and registered telemarketer/sender requirements. The 140 series is for promotional calls; 1600-series use is limited to applicable service/transactional communication by regulated entities and is not a cold-marketing shortcut. Do not use personal 10-digit SIM numbers as a substitute for compliant commercial telemarketing.

Build DPDP-ready controls now: data minimisation, clear purpose, source/evidence, retention/deletion schedule, access/correction workflow, withdrawal handling, suppression, and audit logs. The DPDP Act/Rules have phased commencement; obtain legal/compliance review for the actual outreach model before campaigns go live. A public business listing does not automatically establish consent for personal marketing.

## Commercial demo edition

Create a separate demo workspace populated only with synthetic data. Do not copy production leads, clients, phone numbers, emails, WhatsApp conversations, financial records, or documents into a sales demo.

Demo walkthrough: import sample prospects → assign caller → log call → qualify → convert to sample lead → Client 360 → sale → invoice → collection → management report.

A future multi-customer SaaS edition requires tenant isolation, tenant-aware constraints, RLS tests for cross-tenant access, data export/deletion, audit controls, and a separate commercial security review. Do not claim multi-tenancy until implemented and independently tested.

## Delivery sequence and release gates

### Gate 0 — safety and reconciliation
- Confirm a restorable production backup and recovery procedure.
- Reconcile the seven live migration entries with version-controlled SQL; recover the missing WhatsApp migration source.
- Re-run exact RLS/policy and grants inventory.
- Test current Super Admin, Group Admin, and Employee paths against production-like data.
- Fix Auth leaked-password protection after checking user impact.
- Review anonymous grants on WhatsApp tables; remove only privileges proven unnecessary.
- Do not blindly revoke the six existing SECURITY DEFINER functions; inspect dependencies and test their callers.

### Gate 1 — Prospecting database
- Generate migration files using the installed Supabase CLI workflow after the baseline is reconciled.
- Add tables, constraints, grants, RLS, indexes, and audit events.
- Test caller isolation, researcher access, admin access, unauthenticated denial, and cross-user/cross-company denial.

### Gate 2 — Prospecting Hub UI
- Dashboard and pipeline metrics.
- Company directory and Company 360.
- Contact directory and contact permission panel.
- Import wizard with staging, duplicate review, approval and rollback.
- Campaigns, assignment queue, call workspace, disposition, callbacks and suppression.
- Search, filters, saved views and controlled export.

### Gate 3 — Core CRM bridge
- Qualification and approval.
- Idempotent prospect-to-lead conversion.
- Preserve current lead/client/revenue/invoice/collection workflows.
- Add regression tests for all existing screens and permissions.

### Gate 4 — commercial demo
- Synthetic dataset, demo role, isolated workspace and repeatable demo reset.
- Sales walkthrough and product documentation.
- No production customer data in the demo.

## Definition of done

- Existing CRM features pass lint, unit, integration and production build checks.
- RLS tests prove caller/researcher cannot read or mutate Core CRM data or another user's prospects.
- Anonymous access is denied where intended.
- Import preview, deduplication, approval and rollback are tested.
- Conversion is idempotent and fully auditable.
- Suppression blocks outbound eligibility.
- No secret/service-role key is shipped to the browser.
- No paid service or new billable environment is introduced without a cost check.
- No production migration is applied until backup/recovery and staging tests pass.
- No deployment is promoted to production until preview smoke tests pass and the release is explicitly approved.

## Current implementation status

This file is a build specification only. It does not claim that any database, repository application code, Auth setting, or deployment has been changed. Production changes must be separately recorded, tested, and verified.
