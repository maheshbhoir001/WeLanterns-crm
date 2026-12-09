# WhatsApp Connect Readiness Review

Review date: 2026-12-10
Branch reviewed: `feat/whatsapp-connect-mvp`
Live project inspected read-only: `nofwutspdczbwllzrdcn`
No production data, permissions, schema, credentials, or deployments were changed.

## Current implemented scope

The branch contains:
- One authenticated GET route at `app/api/whatsapp/route.ts`.
- The route calls `auth.getUser()`, then reads the user's profile and allows only `super_admin` or `group_admin`.
- It returns the first workspace plus up to 50 conversations and 20 cases.
- A migration that creates 12 additive `wa_*` tables, enables RLS on all 12, creates admin-only authenticated policies, grants authenticated CRUD privileges, and seeds one workspace in `not_configured` status.
- A UI page and an MVP blueprint.

This is a useful internal foundation, but it is not yet an operational WhatsApp integration.

## Confirmed missing implementation

1. No Meta webhook GET challenge / POST receiver is present in the reviewed branch.
2. No Meta `X-Hub-Signature-256` verification is implemented in the reviewed API route.
3. No outbound message endpoint/provider adapter is present.
4. No idempotent webhook processing worker or event-to-message normalization pipeline is present.
5. No Supabase Storage bucket exists in the live project catalog at review time; the migration creates document metadata only, not a private bucket or storage policies.
6. No Supabase Edge Functions are deployed.
7. No live WhatsApp credentials or verified Meta connection are established by this code. The workspace seed correctly remains `not_configured`.

## Database hardening gaps to close before external onboarding

### A. Workspace-consistent foreign keys

The schema stores `workspace_id` on many records, but several relationships are enforced only by a single-column foreign key. Examples include message-to-conversation, conversation-to-contact, consent-to-contact, case-to-contact, and document-to-case/contact. A record could therefore reference a parent row belonging to a different workspace if a future server-side path accidentally mixes IDs.

Before multi-tenant onboarding:
- Add composite unique keys and composite foreign keys using `(workspace_id, id)` for tenant-owned parent/child relationships.
- Add tests proving mismatched-workspace inserts and updates fail.
- Review delete behavior for audit, consent, document and message retention; avoid cascading away evidence that must be retained.

### B. Consent and outbound enforcement

The schema has a consent event ledger and conversation service-window field, but a ledger table alone does not enforce consent. Before any send endpoint:
- Require an active purpose-specific consent decision where policy requires it.
- Enforce service-window and approved-template rules server-side.
- Make VIP, manual-only, do-not-automate, human takeover and opt-out checks mandatory.
- Record the policy decision and provider message ID.
- Deny by default when consent, template approval, service-window or contact classification is unknown.

### C. Privileges

The live project has broad `anon` table grants on the WhatsApp tables, including `TRUNCATE`; RLS does not protect against TRUNCATE. `authenticated` also has excessive table-level privileges on public tables. Keep this as a priority grant-hardening item, but test the exact privilege migration against every existing route and policy before production execution.

### D. Storage

Do not add document upload UI that stores sensitive financial or identity documents until a private bucket, strict object policies, file-size/type limits, signed URL access, malware/scanning workflow, audit, retention and deletion behavior are designed and tested.

## Recommended build sequence

1. Fix and test privilege grants and default privileges in an isolated database.
2. Add composite workspace foreign keys and cross-workspace negative tests.
3. Implement signed Meta webhook challenge/signature verification and idempotent event ingestion.
4. Add a server-only provider adapter and an outbound policy gate; keep sending disabled until tests pass.
5. Create a private storage bucket and storage policies only when the document workflow is ready.
6. Run lint, unit, integration, build and role-based end-to-end checks.
7. Validate with Meta's test number or a separate dedicated test number.
8. Only after all gates pass, request explicit approval before connecting a production number or enabling outbound sends.

## Current release decision

**Do not merge or activate WhatsApp Connect as a live messaging service yet.** Keep the PR draft. The current implementation is suitable for continued development of the internal disconnected workspace, not for customer messaging or document intake.
