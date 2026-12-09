"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity, ArrowUpRight, Bot, CheckCircle2, ClipboardList, FileText,
  Inbox, MessageCircle, PlugZap, RefreshCw, ShieldCheck, Users, Workflow,
} from "lucide-react";

type Contact = {
  display_name: string | null;
  phone_e164: string;
  contact_category: string;
  automation_mode: string;
};

type Conversation = {
  id: string;
  status: string;
  priority: string;
  last_message_at: string | null;
  last_message_preview: string | null;
  human_takeover: boolean;
  wa_contacts: Contact | Contact[] | null;
};

type CaseItem = {
  id: string;
  title: string;
  service_type: string;
  status: string;
  priority: string;
  created_at: string;
};

type WorkspaceResponse = {
  workspace: {
    id: string;
    name: string;
    connection_status: string;
    display_phone_number: string | null;
  } | null;
  conversations: Conversation[];
  cases: CaseItem[];
};

const modules = [
  { title: "Shared Inbox", description: "See customer conversations, status and human takeover in one team workspace.", icon: Inbox, status: "Connected to CRM data" },
  { title: "VIP Protection", description: "VIP and do-not-automate labels remain visible; automation is disabled by default.", icon: ShieldCheck, status: "Safeguard" },
  { title: "Customer Cases", description: "Track loan help, bank complaints, EMI calculations and policy questions.", icon: ClipboardList, status: "CRM workflow" },
  { title: "Service Journeys", description: "Build simple customer journeys in English, Hindi and Marathi.", icon: Workflow, status: "Next build" },
  { title: "Templates & Consent", description: "Keep service and marketing consent separate; track template approval.", icon: FileText, status: "Safeguard" },
  { title: "Automation Rules", description: "Manual-first rules with human takeover and VIP bypass.", icon: Bot, status: "Disabled by default" },
  { title: "Contacts", description: "Link verified WhatsApp numbers to CRM clients or leads without bulk importing.", icon: Users, status: "CRM-ready" },
  { title: "Usage & Analytics", description: "Track message categories, provider charges and delivery outcomes.", icon: Activity, status: "Schema ready" },
];

function statusLabel(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function WhatsAppWorkspacePage() {
  const [data, setData] = useState<WorkspaceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/whatsapp", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to load WhatsApp workspace.");
      setData(result as WorkspaceResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load WhatsApp workspace.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const workspace = data?.workspace;
  const connectionStatus = workspace?.connection_status ?? "not_configured";

  return (
    <main className="min-h-screen bg-[#F5F7FB] px-4 py-6 text-[#263445] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-[#A87A23]">WELANTERNS CAPITAL · CUSTOMER COMMUNICATION</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#09172F]">WhatsApp Connect</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Assist customers, protect existing relationships and manage service requests from your CRM.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
              <span className="h-2 w-2 rounded-full bg-amber-500" /> {statusLabel(connectionStatus)}
            </span>
            <button type="button" onClick={() => void loadWorkspace()} disabled={loading} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
          </div>
        </header>

        {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <article className="rounded-2xl border border-[#D5A63B]/40 bg-[#09172F] p-5 text-white shadow-sm sm:p-6">
            <div className="flex items-center gap-2 text-[#E8C66A]"><PlugZap size={18} /><span className="text-xs font-semibold uppercase tracking-[0.16em]">Connection centre</span></div>
            <h2 className="mt-3 text-xl font-semibold">Start safely with a test number</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">The current workspace is not connected to Meta. Your existing WhatsApp Business number remains untouched. We will verify Meta access, webhook events and VIP safeguards using a test number or a separate API number.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/" target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#D5A63B] px-4 py-2 text-sm font-semibold text-[#09172F] hover:bg-[#E8C66A]">Meta developer guide <ArrowUpRight size={15} /></a>
              <a href="https://github.com/maheshbhoir001/WeLanterns-crm/blob/feat/whatsapp-connect-mvp/docs/WHATSAPP_CONNECT_MVP.md" target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/25 px-4 py-2 text-sm font-medium text-white hover:bg-white/10">Implementation blueprint <ArrowUpRight size={15} /></a>
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-[#09172F]">Go-live checklist</h2>
            <p className="mt-1 text-xs text-slate-500">Production activation remains locked until safeguards pass.</p>
            <ul className="mt-4 space-y-3 text-sm">
              {["Meta Business and WABA access verified", "Test number and webhook verified", "VIP bypass and human takeover tested", "Consent, opt-out and template rules checked", "Message usage and cost limits configured"].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-slate-600"><span className="mt-0.5 inline-flex h-4 w-4 shrink-0 rounded-full border border-slate-300" /><span>{item}</span></li>
              ))}
            </ul>
          </article>
        </section>

        <section className="grid gap-3 sm:grid-cols-3">
          {[
            { label: "API connection", value: statusLabel(connectionStatus), note: workspace?.display_phone_number ?? "No live number attached", icon: PlugZap },
            { label: "Conversations", value: loading ? "Loading…" : String(data?.conversations.length ?? 0), note: "Saved WhatsApp conversations", icon: MessageCircle },
            { label: "Customer cases", value: loading ? "Loading…" : String(data?.cases.length ?? 0), note: "Open and historical requests", icon: ClipboardList },
          ].map(({ label, value, note, icon: Icon }) => (
            <article key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between"><span className="text-xs font-medium text-slate-500">{label}</span><Icon size={17} className="text-[#A87A23]" /></div>
              <p className="mt-3 text-lg font-semibold text-[#09172F]">{value}</p><p className="mt-1 text-xs text-slate-500">{note}</p>
            </article>
          ))}
        </section>

        <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between"><div><h2 className="text-lg font-semibold text-[#09172F]">Recent conversations</h2><p className="text-xs text-slate-500">CRM-linked inbox data only; no sample messages.</p></div><Inbox size={18} className="text-[#A87A23]" /></div>
            {loading ? <p className="py-8 text-center text-sm text-slate-500">Loading conversations…</p> : data?.conversations.length ? (
              <div className="divide-y divide-slate-100">{data.conversations.map((conversation) => {
                const contact = Array.isArray(conversation.wa_contacts) ? conversation.wa_contacts[0] : conversation.wa_contacts;
                return <div key={conversation.id} className="py-3">
                  <div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold text-[#102653]">{contact?.display_name || contact?.phone_e164 || "Unknown contact"}</p><p className="mt-1 text-xs text-slate-500">{conversation.last_message_preview || "No message preview"}</p></div><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">{statusLabel(conversation.status)}</span></div>
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-500"><span>{statusLabel(conversation.priority)} priority</span>{contact?.contact_category && <span>· {statusLabel(contact.contact_category)}</span>}{conversation.human_takeover && <span className="font-semibold text-amber-700">· Human takeover</span>}</div>
                </div>;
              })}</div>
            ) : <div className="rounded-lg bg-slate-50 px-4 py-8 text-center"><MessageCircle className="mx-auto text-slate-400" size={24} /><p className="mt-2 text-sm font-medium text-slate-700">No conversations yet</p><p className="mt-1 text-xs text-slate-500">Conversations will appear after the Meta test-number webhook is connected.</p></div>}
          </article>

          <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between"><div><h2 className="text-lg font-semibold text-[#09172F]">Customer cases</h2><p className="text-xs text-slate-500">Requests created from customer conversations.</p></div><ClipboardList size={18} className="text-[#A87A23]" /></div>
            {loading ? <p className="py-8 text-center text-sm text-slate-500">Loading cases…</p> : data?.cases.length ? <div className="space-y-3">{data.cases.map((item) => <div key={item.id} className="rounded-lg border border-slate-100 p-3"><p className="text-sm font-semibold text-[#102653]">{item.title}</p><p className="mt-1 text-xs text-slate-500">{statusLabel(item.service_type)} · {statusLabel(item.status)}</p></div>)}</div> : <div className="rounded-lg bg-slate-50 px-4 py-8 text-center"><ClipboardList className="mx-auto text-slate-400" size={24} /><p className="mt-2 text-sm font-medium text-slate-700">No customer cases yet</p><p className="mt-1 text-xs text-slate-500">Create and assign cases after conversations are available.</p></div>}
          </article>
        </section>

        <section>
          <div className="mb-3 flex items-end justify-between gap-3"><div><h2 className="text-lg font-semibold text-[#09172F]">Workspace modules</h2><p className="mt-1 text-sm text-slate-500">Designed around customer outcomes, not bulk messaging.</p></div><span className="hidden items-center gap-1 text-xs text-slate-500 sm:inline-flex"><CheckCircle2 size={14} /> {workspace?.name ?? "Workspace pending"}</span></div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{modules.map(({ title, description, icon: Icon, status }) => (
            <article key={title} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#D5A63B]/70 hover:shadow-md">
              <div className="flex items-center justify-between"><span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#F7F1E3] text-[#8B671F]"><Icon size={18} /></span><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{status}</span></div>
              <h3 className="mt-4 text-sm font-semibold text-[#102653]">{title}</h3><p className="mt-2 text-xs leading-5 text-slate-500">{description}</p>
            </article>
          ))}</div>
        </section>

        <footer className="rounded-xl border border-[#D5A63B]/30 bg-[#FBF8F0] p-4 text-xs leading-5 text-slate-600"><strong className="text-[#102653]">Safety first:</strong> No bulk import, outbound campaign, production-number migration or automated VIP reply is enabled. This workspace reads CRM WhatsApp tables only. Live messaging still requires Meta credentials, verified webhook processing and end-to-end tests.</footer>
      </div>
    </main>
  );
}
