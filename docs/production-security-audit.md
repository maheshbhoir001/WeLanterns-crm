# Production security audit — permission hardening

Date: 2026-12-10
Scope: read-only inspection of the active WeLanterns Group-CRM Supabase project.

## Current confirmed state

- Project is ACTIVE_HEALTHY (PostgreSQL 17.11).
- All 27 public tables inspected have RLS enabled.
- None of the 27 tables has FORCE ROW LEVEL SECURITY enabled. This is not automatically a defect: table owners and service roles have different semantics, and forcing RLS without testing could break trusted server workflows.
- Seven migrations are recorded in Supabase, ending with `20261209164454_whatsapp_connect_foundation`.
- The application currently recognizes only `super_admin`, `group_admin`, and `employee`. Do not add new profile role values without coordinated code, database constraint, and policy changes.
- Existing restrictive lead guards are confirmed as RESTRICTIVE. Preserve them.

## High-priority privilege findings

The live `information_schema.role_table_grants` inspection found:

1. The `anon` role has table-level privileges on all 12 WhatsApp tables, including `TRUNCATE`, `DELETE`, `INSERT`, `SELECT`, and `UPDATE`. Current RLS policies on those tables are administrator-only and target `authenticated`, but table-level `TRUNCATE` is not row-filtered by RLS. This is an unnecessarily broad and potentially destructive grant.
2. The `authenticated` role has `TRUNCATE` on 19 public tables, including core CRM and WhatsApp tables. Ordinary signed-in users should not receive table-wide destructive privileges.
3. `authenticated` also has `REFERENCES` and `TRIGGER` on multiple application tables. These should be removed unless a documented application workflow specifically requires them.
4. Supabase security checks report leaked-password protection disabled.
5. Six SECURITY DEFINER functions are callable by authenticated users: `can_update_profile`, `current_user_role`, `get_my_crm_activity`, `get_my_lead_activity`, `is_group_admin`, and `is_super_admin`. Their definitions use an empty search_path; two activity functions also set row_security=off. Do not blanket-revoke these: they may be called by RLS policies or the application. Review exact function bodies, grants, and call sites, then narrow exposure while preserving required policy execution.
6. The `leads` table's restrictive vertical and client-owner guards are present and must remain intact.

## Required remediation (staged, not yet applied)

### A. Immediate grant hardening migration — after backup/recovery verification

- Revoke all table privileges from `anon` on the 12 `wa_*` tables. Public webhook ingress must use a server-side route with signature verification and a server-only secret; it must not write through the anon database role.
- Revoke `TRUNCATE`, `REFERENCES`, and `TRIGGER` from `authenticated` on application tables unless a reviewed dependency proves a narrower grant is needed.
- Keep the minimum DML grants needed by the current application; let RLS policies govern row-level access.
- Check default privileges so future tables do not silently inherit broad grants.
- Re-run grants, RLS, and policy checks after migration. Verify the app, WhatsApp admin API, webhooks, and background workers with least-privilege roles.

### B. Authentication

- Enable Supabase leaked-password protection after confirming the setting's effect on existing sign-in and password-reset flows.
- Confirm MFA policy and recovery procedures for privileged administrators.
- Keep server-side role checks fail-closed. Never expose service-role keys to browser code.

### C. SECURITY DEFINER review

- Inspect every function body and dependency graph.
- Ensure every function has a fixed safe search_path (currently empty path is used) and fully qualified object references.
- Revoke direct RPC execution where not required, but preserve any execution needed by policies and trusted server operations.
- Add regression tests for role escalation, profile updates, and activity visibility.

### D. Migration and recovery integrity

- The live database has seven migration records, but the main repository did not contain a `supabase/` migration folder during this audit. Reconcile the source of truth before the next schema migration.
- Recover and commit the exact SQL for the WhatsApp foundation and earlier migrations; do not reconstruct history from names alone.
- Verify a current backup and perform a restore test into a non-production environment before applying DDL or broad permission changes.
- Do not create paid staging infrastructure without confirming cost first.

## Validation gates

- Verify anon cannot read, insert, update, delete, or truncate protected WhatsApp tables.
- Verify authenticated staff cannot truncate any application table.
- Verify admin workflows, employee owner/vertical isolation, WhatsApp admin reads, and server-side webhook writes still work.
- Run lint, unit tests, integration tests, production build, and targeted RLS/privilege tests.
- No production migration or deployment until backup/recovery and migration reconciliation are complete.

## Change status

This document records read-only findings and the remediation plan. No production grants, policies, functions, Auth settings, records, or deployments were changed as part of this audit.
