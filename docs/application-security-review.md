# Application Security Review — Repository and Live Database Read-Only Pass

Review date: 2026-12-10
Branch reviewed: `feature/prospecting-hub-foundation`
Live Supabase project reviewed read-only: `nofwutspdczbwllzrdcn`
Scope: source and metadata inspection only. No tests were executed and no application or database code was changed by this review.

## Confirmed positive controls

- `lib/supabase/auth.ts` is server-only and calls Supabase `auth.getUser()` before resolving the signed-in profile role.
- Application roles are allow-listed as `super_admin`, `group_admin`, and `employee`; unknown or missing roles return no application role.
- A profile lookup error fails closed by throwing rather than granting a fallback role.
- `app/dashboard/layout.tsx` performs server-side access checks before rendering dashboard children.
- The revenue page blocks employees; the users page allows only Super Admin and Group Admin.
- The exports route independently checks the authenticated user and role, validates date filters, returns `private, no-store`, and restricts financial worksheets to finance admins. Employee exports apply assignment checks in addition to database RLS.
- Supabase server and browser clients shown in the reviewed files use the publishable key; no service-role key was observed in those inspected files.
- Unit tests exist for role and assigned-record helper behaviour.
- The six reviewed SECURITY DEFINER functions are owned by `postgres`, use an empty `search_path`, and schema-qualify referenced objects. All six have EXECUTE grants for authenticated users, which is consistent with their use in authenticated RLS policies; do not revoke these grants as a blanket fix.

## SECURITY DEFINER function review

Reviewed live definitions and EXECUTE grants for:
- `current_user_role()`: reads the caller's profile role using `auth.uid()`.
- `is_group_admin()` and `is_super_admin()`: derive admin status through `current_user_role()`.
- `can_update_profile(target_id, requested_role)`: allows a super admin; otherwise a user updating their own row must retain their current role, while a group admin must retain the target user's current role.
- `get_my_crm_activity()`: uses `row_security=off`, but explicitly requires a non-null `auth.uid()`; group admins can see all audit rows, while employee-visible rows are constrained to assigned/owned CRM entities and assigned verticals. Results are capped at 2,000 and ordered newest-first.
- `get_my_lead_activity()`: delegates to `get_my_crm_activity()` and filters to lead events.

The live `profiles_update_self_or_group_admin` policy is the only policy found that calls `can_update_profile`: its UPDATE check allows self or group-admin row scope, while the WITH CHECK function prevents self-service role escalation and prevents group admins from changing a target's role. Super-admin role changes remain explicitly allowed by the helper.

**Residual validation needed:** test these functions and the profile policy under actual `anon`, `authenticated` employee, group-admin, super-admin, and service-role contexts in a disposable database. Confirm audit activity cannot expose unrelated entities through future entity types, and verify no future policy bypasses the intended caller filters. The current definitions do not justify a blanket revoke or a blanket rewrite.

## Items requiring follow-up before release

1. **Database RLS remains authoritative.** UI checks and export filtering are defense-in-depth, not substitutes for RLS. Validate every table policy with role-specific integration tests.
2. **Export scope and volume.** The export endpoint reads multiple datasets and has a 100,000-row ceiling per table. Run authorization and performance tests with realistic synthetic data. Confirm that employee and admin exports match documented business rules.
3. **Role lookup operational behaviour.** Profile lookup errors fail closed, which is correct for security, but the user experience for temporary database errors should be tested so failures are clear and do not expose diagnostics.
4. **WhatsApp route source.** The WhatsApp feature branch contains an authenticated GET-only administrator read route; no webhook receiver, signature verification or outbound sender was found in that branch. See the separate WhatsApp readiness review.
5. **Migration reconciliation.** Live Supabase records seven migrations. The default branch and the inspected feature branches contain no SQL migration files except the WhatsApp foundation SQL on its feature branch. Six live migration SQL sources remain unavailable in the repository.
6. **Automated test evidence.** The repository defines unit, integration, lint and build scripts. No fresh execution of those scripts was available during this remote source review. A successful Vercel preview deployment is not equivalent to a full test suite or a production smoke test.
7. **Production recovery.** A restorable production backup and tested recovery procedure remain unverified.
8. **Privilege hardening.** Broad `anon` table grants on WhatsApp tables, including TRUNCATE, and excess authenticated table privileges remain a separate priority. RLS does not protect against TRUNCATE. Test the exact grant/default-privilege changes in isolation before production.

## Release decision

Do not merge or promote database/security changes to production until the migration baseline is reconciled, the backup/recovery path is verified, and role-based integration tests pass. No production database settings, grants, RLS policies, records, functions, or Auth settings were changed as part of this review.
