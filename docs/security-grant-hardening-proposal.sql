-- PROPOSAL ONLY — NOT YET APPLIED TO ANY DATABASE.
-- Review against the production backup, migration baseline, and app dependencies first.
-- Scope: public application tables only. Does not change row-level policies or data.

begin;

-- 1) Anonymous clients must not have direct table access to WhatsApp records.
revoke all privileges on table
  public.wa_workspaces,
  public.wa_contacts,
  public.wa_consent_events,
  public.wa_conversations,
  public.wa_messages,
  public.wa_webhook_events,
  public.wa_templates,
  public.wa_cases,
  public.wa_documents,
  public.wa_automation_rules,
  public.wa_usage_ledger,
  public.wa_audit_log
from anon;

-- 2) Signed-in application users must never have table-wide destructive or
-- schema-modifying table privileges. Keep ordinary DML grants and RLS intact.
revoke truncate, references, trigger
on all tables in schema public
from authenticated;

-- 3) Prevent future public tables created by the normal migration owner from
-- inheriting broad anonymous privileges or dangerous authenticated privileges.
alter default privileges for role postgres in schema public
  revoke all on tables from anon;
alter default privileges for role postgres in schema public
  revoke truncate, references, trigger on tables from authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon;

-- Supabase-managed object owner defaults also currently include broad public
-- grants. Apply the same future-table guard for this owner where supported.
alter default privileges for role supabase_admin in schema public
  revoke all on tables from anon;
alter default privileges for role supabase_admin in schema public
  revoke truncate, references, trigger on tables from authenticated;
alter default privileges for role supabase_admin in schema public
  revoke all on sequences from anon;

commit;

-- Post-apply verification (run separately):
-- SELECT grantee, table_name, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE table_schema='public' AND grantee='anon'
--   AND table_name LIKE 'wa_%';
-- Expected: zero rows.
--
-- SELECT table_name, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE table_schema='public' AND grantee='authenticated'
--   AND privilege_type IN ('TRUNCATE','REFERENCES','TRIGGER');
-- Expected: zero rows for application tables.
--
-- Also verify future default ACLs with pg_default_acl. Test admin UI,
-- employee workflows, WhatsApp API, and sequence-backed audit inserts.
