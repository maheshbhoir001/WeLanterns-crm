-- WeLanterns WhatsApp Connect foundation
-- Additive migration. Does not modify existing CRM tables or import contacts.
create extension if not exists pgcrypto;

create table if not exists public.wa_workspaces (
 id uuid primary key default gen_random_uuid(), name text not null unique,
 provider text not null default 'meta_cloud_api' check (provider in ('meta_cloud_api','bsp','none')),
 connection_status text not null default 'not_configured' check (connection_status in ('not_configured','pending','connected','disconnected','error')),
 waba_id text, phone_number_id text, display_phone_number text,
 settings jsonb not null default '{}'::jsonb, created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.wa_contacts (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.wa_workspaces(id) on delete cascade,
 wa_id text not null, phone_e164 text not null, display_name text,
 client_id uuid references public.clients(id) on delete set null, lead_id uuid references public.leads(id) on delete set null,
 contact_category text not null default 'prospect' check (contact_category in ('vip','existing_client','prospect','service_only','do_not_automate')),
 automation_mode text not null default 'manual' check (automation_mode in ('manual','service_only','approved_automation','disabled')),
 notes text, last_inbound_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique (workspace_id, wa_id), check (client_id is null or lead_id is null)
);

create table if not exists public.wa_consent_events (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.wa_workspaces(id) on delete cascade,
 contact_id uuid not null references public.wa_contacts(id) on delete cascade,
 purpose text not null check (purpose in ('service','utility','marketing','document_processing')),
 status text not null check (status in ('granted','withdrawn','denied')),
 source text not null, notice_version text not null, notice_text text, evidence jsonb not null default '{}'::jsonb,
 recorded_by uuid references auth.users(id) on delete set null, occurred_at timestamptz not null default now(),
 created_at timestamptz not null default now()
);

create table if not exists public.wa_conversations (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.wa_workspaces(id) on delete cascade,
 contact_id uuid not null references public.wa_contacts(id) on delete restrict, channel text not null default 'whatsapp',
 status text not null default 'open' check (status in ('new','open','waiting','assigned','resolved','closed')),
 assigned_to uuid references public.profiles(id) on delete set null,
 priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
 human_takeover boolean not null default false, automation_paused_at timestamptz,
 last_message_at timestamptz, last_message_preview text, service_window_expires_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique (workspace_id, id)
);

create table if not exists public.wa_messages (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.wa_workspaces(id) on delete cascade,
 conversation_id uuid not null references public.wa_conversations(id) on delete cascade, provider_message_id text,
 direction text not null check (direction in ('inbound','outbound')),
 message_type text not null default 'text' check (message_type in ('text','image','document','audio','video','sticker','location','interactive','template','unknown')),
 body text, media_metadata jsonb not null default '{}'::jsonb, template_name text,
 category text check (category is null or category in ('service','utility','marketing','authentication')),
 delivery_status text not null default 'received' check (delivery_status in ('received','queued','sent','delivered','read','failed')),
 error_code text, sent_by uuid references public.profiles(id) on delete set null, provider_timestamp timestamptz,
 created_at timestamptz not null default now(), unique (workspace_id, provider_message_id)
);

create table if not exists public.wa_webhook_events (
 id uuid primary key default gen_random_uuid(), workspace_id uuid references public.wa_workspaces(id) on delete set null,
 provider_event_id text not null unique, event_type text not null, payload_metadata jsonb not null default '{}'::jsonb,
 processing_status text not null default 'received' check (processing_status in ('received','processing','processed','failed','ignored')),
 safe_error text, received_at timestamptz not null default now(), processed_at timestamptz
);

create table if not exists public.wa_templates (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.wa_workspaces(id) on delete cascade,
 template_name text not null, language text not null check (language in ('en','hi','mr')),
 category text not null check (category in ('utility','marketing','authentication')),
 approval_status text not null default 'draft' check (approval_status in ('draft','submitted','approved','rejected','paused')),
 variable_schema jsonb not null default '[]'::jsonb, created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(), unique (workspace_id, template_name, language)
);

create table if not exists public.wa_cases (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.wa_workspaces(id) on delete cascade,
 conversation_id uuid references public.wa_conversations(id) on delete set null,
 contact_id uuid not null references public.wa_contacts(id) on delete restrict,
 client_id uuid references public.clients(id) on delete set null, lead_id uuid references public.leads(id) on delete set null,
 service_type text not null check (service_type in ('loan_statement_help','bank_complaint','emi_calculation','insurance_policy_help','other')),
 title text not null, description text,
 status text not null default 'new' check (status in ('new','open','waiting_customer','in_review','resolved','closed')),
 priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
 assigned_to uuid references public.profiles(id) on delete set null, resolution_notes text,
 created_by uuid references public.profiles(id) on delete set null, resolved_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check (client_id is null or lead_id is null)
);

create table if not exists public.wa_documents (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.wa_workspaces(id) on delete cascade,
 contact_id uuid not null references public.wa_contacts(id) on delete restrict,
 case_id uuid references public.wa_cases(id) on delete set null,
 consent_event_id uuid not null references public.wa_consent_events(id) on delete restrict,
 storage_path text not null, original_filename text, mime_type text,
 file_size_bytes bigint check (file_size_bytes is null or file_size_bytes >= 0), purpose text not null,
 processing_status text not null default 'received' check (processing_status in ('received','queued','processing','review_required','completed','rejected','deleted')),
 retention_until timestamptz, uploaded_at timestamptz not null default now(), deleted_at timestamptz,
 created_by uuid references public.profiles(id) on delete set null, unique (workspace_id, storage_path)
);

create table if not exists public.wa_automation_rules (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.wa_workspaces(id) on delete cascade,
 name text not null, trigger_type text not null, conditions jsonb not null default '{}'::jsonb,
 action_config jsonb not null default '{}'::jsonb, enabled boolean not null default false, priority integer not null default 100,
 created_by uuid references public.profiles(id) on delete set null, created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table if not exists public.wa_usage_ledger (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.wa_workspaces(id) on delete cascade,
 message_id uuid references public.wa_messages(id) on delete set null, provider_reference text,
 message_category text not null check (message_category in ('service','utility','marketing','authentication','unknown')),
 recipient_country text, quantity integer not null default 1 check (quantity > 0),
 amount numeric(14,4) not null default 0 check (amount >= 0), currency char(3) not null default 'INR',
 occurred_at timestamptz not null default now(), created_at timestamptz not null default now()
);

create table if not exists public.wa_audit_log (
 id bigint generated always as identity primary key, workspace_id uuid references public.wa_workspaces(id) on delete set null,
 actor_id uuid references public.profiles(id) on delete set null, action text not null, target_type text not null,
 target_id uuid, details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);

create index if not exists wa_contacts_workspace_phone_idx on public.wa_contacts(workspace_id, phone_e164);
create index if not exists wa_conversations_workspace_status_idx on public.wa_conversations(workspace_id, status, last_message_at desc);
create index if not exists wa_messages_conversation_created_idx on public.wa_messages(conversation_id, created_at desc);
create index if not exists wa_messages_workspace_provider_idx on public.wa_messages(workspace_id, provider_message_id);
create index if not exists wa_cases_workspace_status_idx on public.wa_cases(workspace_id, status, priority);
create index if not exists wa_consent_contact_purpose_idx on public.wa_consent_events(contact_id, purpose, occurred_at desc);
create index if not exists wa_webhook_events_status_idx on public.wa_webhook_events(processing_status, received_at);
create index if not exists wa_documents_retention_idx on public.wa_documents(retention_until) where deleted_at is null;
create index if not exists wa_usage_workspace_date_idx on public.wa_usage_ledger(workspace_id, occurred_at desc);
create index if not exists wa_audit_workspace_date_idx on public.wa_audit_log(workspace_id, created_at desc);

alter table public.wa_workspaces enable row level security;
alter table public.wa_contacts enable row level security;
alter table public.wa_consent_events enable row level security;
alter table public.wa_conversations enable row level security;
alter table public.wa_messages enable row level security;
alter table public.wa_webhook_events enable row level security;
alter table public.wa_templates enable row level security;
alter table public.wa_cases enable row level security;
alter table public.wa_documents enable row level security;
alter table public.wa_automation_rules enable row level security;
alter table public.wa_usage_ledger enable row level security;
alter table public.wa_audit_log enable row level security;

create policy wa_workspaces_admin_all on public.wa_workspaces for all to authenticated using ((select public.is_group_admin())) with check ((select public.is_group_admin()));
create policy wa_contacts_admin_all on public.wa_contacts for all to authenticated using ((select public.is_group_admin())) with check ((select public.is_group_admin()));
create policy wa_consent_events_admin_all on public.wa_consent_events for all to authenticated using ((select public.is_group_admin())) with check ((select public.is_group_admin()));
create policy wa_conversations_admin_all on public.wa_conversations for all to authenticated using ((select public.is_group_admin())) with check ((select public.is_group_admin()));
create policy wa_messages_admin_all on public.wa_messages for all to authenticated using ((select public.is_group_admin())) with check ((select public.is_group_admin()));
create policy wa_webhook_events_admin_all on public.wa_webhook_events for all to authenticated using ((select public.is_group_admin())) with check ((select public.is_group_admin()));
create policy wa_templates_admin_all on public.wa_templates for all to authenticated using ((select public.is_group_admin())) with check ((select public.is_group_admin()));
create policy wa_cases_admin_all on public.wa_cases for all to authenticated using ((select public.is_group_admin())) with check ((select public.is_group_admin()));
create policy wa_documents_admin_all on public.wa_documents for all to authenticated using ((select public.is_group_admin())) with check ((select public.is_group_admin()));
create policy wa_automation_rules_admin_all on public.wa_automation_rules for all to authenticated using ((select public.is_group_admin())) with check ((select public.is_group_admin()));
create policy wa_usage_ledger_admin_all on public.wa_usage_ledger for all to authenticated using ((select public.is_group_admin())) with check ((select public.is_group_admin()));
create policy wa_audit_log_admin_all on public.wa_audit_log for all to authenticated using ((select public.is_group_admin())) with check ((select public.is_group_admin()));

insert into public.wa_workspaces (name, provider, connection_status)
values ('WeLanterns Internal', 'meta_cloud_api', 'not_configured')
on conflict (name) do nothing;

grant select, insert, update, delete on
 public.wa_workspaces, public.wa_contacts, public.wa_consent_events, public.wa_conversations,
 public.wa_messages, public.wa_webhook_events, public.wa_templates, public.wa_cases,
 public.wa_documents, public.wa_automation_rules, public.wa_usage_ledger, public.wa_audit_log
to authenticated;
grant usage, select on sequence public.wa_audit_log_id_seq to authenticated;
