# SECURITY DEFINER Function Review

Review date: 2026-12-10
Source: read-only inspection of the live Supabase PostgreSQL catalog for project `nofwutspdczbwllzrdcn`.
No function privileges or definitions were changed.

## Findings

The live database contains ten SECURITY DEFINER functions in the public schema. Six are executable by the `authenticated` role and are exposed as RPCs:

| Function | Current purpose visible in definition | Current execution grant |
|---|---|---|
| `can_update_profile(uuid, text)` | Checks whether the current user may update a profile role, including self-role immutability and admin rules | authenticated |
| `current_user_role()` | Returns the signed-in user's role from `profiles` | authenticated |
| `get_my_crm_activity()` | Returns up to 2,000 activity rows for group admins or rows associated with the caller's assigned leads, clients, tasks and follow-ups | authenticated |
| `get_my_lead_activity()` | Filters the caller-scoped CRM activity RPC to lead activity | authenticated |
| `is_group_admin()` | Returns whether the caller is Super Admin or Group Admin | authenticated |
| `is_super_admin()` | Returns whether the caller is Super Admin | authenticated |

All six definitions inspected set an empty function search path. The two activity functions also set `row_security = off`. Their bodies explicitly use `auth.uid()` and scope returned activity to the caller or admin role. The application export route calls `get_my_crm_activity()` for employee activity exports. These functions are therefore not candidates for blanket EXECUTE revocation.

Four additional SECURITY DEFINER functions were visible but were not granted to `authenticated` in the inspected ACLs:

- `handle_new_user()` — inserts the default employee profile on Auth user creation.
- `log_crm_activity()` — writes audit rows from CRM table triggers.
- `log_business_vertical_activity()` — writes vertical-change audit rows from a trigger.
- `audit_business_expense_change()` — enforces admin-only expense creation/edit/void rules and writes expense audit rows.

The trigger-oriented functions had execution ACLs for the database owner/service role rather than the signed-in application role. Their use by triggers must be preserved.

## Security interpretation

- SECURITY DEFINER is not automatically a vulnerability. It elevates execution to the function owner, so each body and grant must be reviewed.
- Empty `search_path` is a positive hardening measure; object references are schema-qualified in the reviewed definitions.
- The activity RPCs deliberately bypass RLS internally with `row_security = off`, so their explicit identity and record-scoping predicates are security-critical. Do not alter these predicates without dedicated tests for admin, assigned employee, unassigned employee, and unauthenticated calls.
- The role helper functions are used by policy and trigger logic. Removing their authenticated execution grants without first replacing every dependent call would break authorization.
- The profile helper is relevant to profile update policy logic. Keep it until the policy is redesigned and tested as one coordinated change.

## Recommended next actions

1. Map every RPC caller, policy expression, trigger, and application call site for these functions.
2. Add database integration tests for the six authenticated RPCs, including cross-user and cross-vertical negative tests.
3. Confirm whether any function exposes unnecessary metadata or has an unintended public/anon EXECUTE grant.
4. Keep trigger-only functions unavailable to anon/authenticated direct RPC calls.
5. Only change a function's security mode or EXECUTE ACL in a migration after tests pass in a non-production database.

## Limitation

This review captures catalog definitions and ACLs at the time of inspection. It does not establish that every business scenario is correctly authorised, and no integration test was executed as part of this read-only review.
