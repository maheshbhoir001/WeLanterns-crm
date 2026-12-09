# Application Security Review — Repository Read-Only Pass

Review date: 2026-12-10
Branch reviewed: `feature/prospecting-hub-foundation`
Scope: source inspection only. No tests were executed and no application or database code was changed by this review.

## Confirmed positive controls

- `lib/supabase/auth.ts` is server-only and calls Supabase `auth.getUser()` before resolving the signed-in profile role.
- Application roles are allow-listed as `super_admin`, `group_admin`, and `employee`; unknown or missing roles return no application role.
- A profile lookup error fails closed by throwing rather than granting a fallback role.
- `app/dashboard/layout.tsx` performs server-side access checks before rendering dashboard children.
- The revenue page blocks employees; the users page allows only Super Admin and Group Admin.
- The exports route independently checks the authenticated user and role, validates date filters, returns `private, no-store`, and restricts financial worksheets to finance admins. Employee exports apply assignment checks in addition to database RLS.
- Supabase server and browser clients shown in the reviewed files use the publishable key; no service-role key was observed in those inspected files.
- Unit tests exist for role and assigned-record helper behaviour.

## Items requiring follow-up before release

1. **Database RLS remains authoritative.** UI checks and export filtering are defense-in-depth, not substitutes for RLS. Validate every table policy with role-specific integration tests.
2. **Export scope and volume.** The export endpoint reads multiple datasets and has a 100,000-row ceiling per table. Run authorization and performance tests with realistic synthetic data. Confirm that employee and admin exports match documented business rules.
3. **Role lookup operational behaviour.** Profile lookup errors fail closed, which is correct for security, but the user experience for temporary database errors should be tested so failures are clear and do not expose diagnostics.
4. **WhatsApp route source.** The reviewed branch tree did not include the WhatsApp route file referenced in earlier PR notes. Reconcile the exact source branch and confirm all webhook/worker routes independently authenticate and use server-only credentials.
5. **Migration reconciliation.** Live Supabase records seven migrations. The default branch and the inspected feature branches contain no SQL migration files except the WhatsApp foundation SQL on its feature branch. Six live migration SQL sources remain unavailable in the repository.
6. **Automated test evidence.** The repository defines unit, integration, lint and build scripts. No fresh execution of those scripts was available during this remote source review. A successful Vercel preview deployment is not equivalent to a full test suite or a production smoke test.
7. **Production recovery.** A restorable production backup and tested recovery procedure remain unverified.

## Release decision

Do not merge or promote database/security changes to production until the migration baseline is reconciled, the backup/recovery path is verified, and role-based integration tests pass. No production database settings, grants, RLS policies, records, or Auth settings were changed as part of this review.
