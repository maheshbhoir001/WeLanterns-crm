# Security grant-hardening validation checklist

This checklist applies to `docs/security-grant-hardening-proposal.sql`. It is a test plan, not evidence that the proposal has been applied.

## Preconditions
- [ ] Confirm current production backup timestamp and retention.
- [ ] Complete a restore test to an isolated, non-production environment.
- [ ] Recover all seven exact SQL migrations and commit them to version control.
- [ ] Confirm the active migration owner and whether migrations run as `postgres` or `supabase_admin`.
- [ ] Confirm no application path depends on anonymous direct access to WhatsApp tables.
- [ ] Confirm no app path uses `TRUNCATE`, `REFERENCES`, or `TRIGGER` privileges as `authenticated`.

## Anonymous access tests
For each of the 12 `wa_*` tables, test with the anon role:
- SELECT denied
- INSERT denied
- UPDATE denied
- DELETE denied
- TRUNCATE denied

Also test sequence access and RPC execution separately. RLS is not a substitute for revoking TRUNCATE or sequence privileges.

## Authenticated role tests
- Verify no application table grants TRUNCATE, REFERENCES, or TRIGGER to authenticated.
- Verify ordinary CRUD operations still work only where existing RLS policies permit them.
- Verify a non-admin employee cannot read or mutate WhatsApp workspace records.
- Verify administrators can still use the WhatsApp workspace page and the authenticated admin read API.
- Verify existing CRM leads, clients, follow-ups, tasks, revenue, invoices, collections, and exports still work.
- Verify audit-log identity sequence inserts still work through the intended application path.

## Future-object defaults
- Inspect `pg_default_acl` for the actual migration owner.
- Create disposable test table/sequence objects in an isolated database using that owner.
- Verify anon receives no table or sequence privileges by default.
- Verify authenticated does not receive TRUNCATE, REFERENCES, or TRIGGER by default.
- Drop disposable test objects after validation.

## Release checks
- [ ] Lint passes.
- [ ] Unit tests pass.
- [ ] Integration tests pass.
- [ ] Production build passes.
- [ ] Targeted SQL/RLS tests pass.
- [ ] Preview deployment smoke test passes.
- [ ] Security advisor re-run shows expected reduction in findings.
- [ ] Recovery/rollback plan documented and tested.

## Current status
All checks remain pending. No database privileges, policies, data, Auth settings, or deployments have been changed by preparing this checklist.
