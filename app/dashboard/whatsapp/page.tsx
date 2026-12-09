"use client";

import Link from "next/link";
import {
  Activity, ArrowUpRight, Bot, CheckCircle2, ClipboardList, FileText,
  Inbox, MessageCircle, PlugZap, ShieldCheck, Users, Workflow,
} from "lucide-react";

const modules = [
  { title: "Shared Inbox", description: "Bring customer conversations into one team workspace with assignment and human takeover.", icon: Inbox, status: "Foundation" },
  { title: "VIP Protection", description: "Keep VIP and existing-client conversations personal. Automation stays off by default.", icon: ShieldCheck, status: "P0 safeguard" },
  { title: "Customer Cases", description: "Turn a WhatsApp request into a CRM case with an owner, priority and resolution status.", icon: ClipboardList, status: "P0 workflow" },
  { title: "Service Journeys", description: "Start with EMI calculations, loan help and bank complaint drafting in English, Hindi and Marathi.", icon: Workflow, status: "P0 workflow" },
  { title: "Templates & Consent", description: "Manage approved templates, purpose-based consent, opt-outs and message categories.", icon: FileText, status: "P0 safeguard" },
  { title: "Automation Rules", description: "Set clear triggers, quiet hours, manual takeover and contact-level automation controls.", icon: Bot, status: "P1" },
  { title: "Contacts & Segments", description: "Link verified phone numbers to CRM clients and leads without mass-importing the address book.", icon: Users, status: "P0" },
  { title: "Usage & Analytics", description: "Track delivered messages, category costs, failed sends and completed customer requests.", icon: Activity, status: "P0" },
];

export default function WhatsAppWorkspacePage() {
  return (
    <main className="min-h-screen bg-[#F5F7FB] px-4 py-6 text-[#263445] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-[#A87A23]">WELANTERNS CAPITAL · CUSTOMER COMMUNICATION</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#09172F]">WhatsApp Connect</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">One place to assist customers, protect existing relationships and manage WhatsApp service requests from your CRM.</p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
            <span className="h-2 w-2 rounded-full bg-amber-500" /> Not connected · Setup required
          </span>
        </header>

        <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <article className="rounded-2xl border border-[#D5A63B]/40 bg-[#09172F] p-5 text-white shadow-sm sm:p-6">
            <div className="flex items-center gap-2 text-[#E8C66A]">
              <PlugZap size={18} />
              <span className="text-xs font-semibold uppercase tracking-[0.16em]">Connection centre</span>
            </div>
            <h2 className="mt-3 text-xl font-semibold">Start safely with a test number</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">Your existing WhatsApp Business number is not connected or changed by this workspace. First verify Meta access, webhook events and VIP safeguards using a test number or a separate API number.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href="https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/" target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#D5A63B] px-4 py-2 text-sm font-semibold text-[#09172F] hover:bg-[#E8C66A]">
                Meta developer guide <ArrowUpRight size={15} />
              </a>
              <a href="https://github.com/maheshbhoir001/WeLanterns-crm/blob/feat/whatsapp-connect-mvp/docs/WHATSAPP_CONNECT_MVP.md" target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/25 px-4 py-2 text-sm font-medium text-white hover:bg-white/10">
                Implementation blueprint <ArrowUpRight size={15} />
              </a>
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-[#09172F]">Go-live checklist</h2>
            <p className="mt-1 text-xs text-slate-500">Production activation remains locked until safeguards pass.</p>
            <ul className="mt-4 space-y-3 text-sm">
              {[
                "Meta Business and WABA access verified",
                "Test number and webhook verified",
                "VIP bypass and human takeover tested",
                "Consent, opt-out and template rules checked",
                "Message usage and cost limits configured",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-slate-600">
                  <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 rounded-full border border-slate-300" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </article>
        </section>

        <section className="grid gap-3 sm:grid-cols-3">
          {[
            { label: "API connection", value: "Not configured", note: "No live number attached", icon: PlugZap },
            { label: "Conversations", value: "No live data", note: "Inbox appears after webhook setup", icon: MessageCircle },
            { label: "Customer cases", value: "No live data", note: "Cases link to CRM records", icon: ClipboardList },
          ].map(({ label, value, note, icon: Icon }) => (
            <article key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{label}</span>
                <Icon size={17} className="text-[#A87A23]" />
              </div>
              <p className="mt-3 text-lg font-semibold text-[#09172F]">{value}</p>
              <p className="mt-1 text-xs text-slate-500">{note}</p>
            </article>
          ))}
        </section>

        <section>
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#09172F]">Workspace modules</h2>
              <p className="mt-1 text-sm text-slate-500">Designed around customer outcomes, not bulk messaging.</p>
            </div>
            <span className="hidden items-center gap-1 text-xs text-slate-500 sm:inline-flex"><CheckCircle2 size={14} /> Internal CRM workspace</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {modules.map(({ title, description, icon: Icon, status }) => (
              <article key={title} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#D5A63B]/70 hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#F7F1E3] text-[#8B671F]"><Icon size={18} /></span>
                  <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{status}</span>
                </div>
                <h3 className="mt-4 text-sm font-semibold text-[#102653]">{title}</h3>
                <p className="mt-2 text-xs leading-5 text-slate-500">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <footer className="rounded-xl border border-[#D5A63B]/30 bg-[#FBF8F0] p-4 text-xs leading-5 text-slate-600">
          <strong className="text-[#102653]">Safety first:</strong> No bulk import, outbound campaign, production-number migration or automated VIP reply is enabled. The current screen is a workspace foundation; live WhatsApp messaging requires Meta credentials, webhook verification, database policies and end-to-end testing.
        </footer>
      </div>
    </main>
  );
}
