"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ExternalLink, Loader2, Mail, MapPin, Phone, Save, Search, Send, Star, Upload } from "lucide-react";
import {
  OutreachLead,
  ownerGetOutreach,
  ownerGetOutreachStats,
  ownerImportOutreach,
  ownerSendOutreachBatch,
  ownerUpdateOutreach,
} from "@/lib/api";
import OwnerPageHeader from "@/components/owner/OwnerPageHeader";

const STATUSES: { value: string; label: string; tone: string }[] = [
  { value: "new", label: "Not contacted", tone: "bg-slate-100 text-slate-700" },
  { value: "sent", label: "Email sent", tone: "bg-blue-100 text-blue-700" },
  { value: "replied", label: "Replied", tone: "bg-orange-100 text-orange-800" },
  { value: "interested", label: "Interested", tone: "bg-amber-100 text-amber-800" },
  { value: "quoted", label: "Quoted", tone: "bg-violet-100 text-violet-700" },
  { value: "won", label: "Won", tone: "bg-green-100 text-[#217A4B]" },
  { value: "not_interested", label: "Not interested", tone: "bg-slate-100 text-slate-500" },
  { value: "failed", label: "Send failed", tone: "bg-red-100 text-red-700" },
  { value: "unsubscribed", label: "Unsubscribed", tone: "bg-slate-100 text-slate-400" },
];
const statusMeta = (value: string) => STATUSES.find((s) => s.value === value) ?? STATUSES[0];

/** 91XXXXXXXXXX for an Indian mobile, or "" (landlines cannot use WhatsApp). */
function whatsappNumber(phone: string): string {
  if (/^0\d{2,4}[\s-]/.test(phone.trim())) return "";
  let digits = phone.replace(/\D/g, "").replace(/^0/, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  return digits.length === 10 && /^[6-9]/.test(digits) ? `91${digits}` : "";
}

export default function OwnerOutreachPage() {
  const [leads, setLeads] = useState<OutreachLead[]>([]);
  const [count, setCount] = useState(0);
  const [stats, setStats] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<OutreachLead | null>(null);
  const [draft, setDraft] = useState({ status: "new", notes: "", next_followup: "" });
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const [res, st] = await Promise.all([
      ownerGetOutreach({ status: filter || undefined, search: activeSearch || undefined, page }),
      ownerGetOutreachStats(),
    ]);
    setLeads(res.results || []);
    setCount(res.count || 0);
    setStats(st?.by_status || {});
    setLoading(false);
  }, [filter, activeSearch, page]);

  useEffect(() => {
    load();
  }, [load]);

  const open = (lead: OutreachLead) => {
    setActive(lead);
    setDraft({ status: lead.status, notes: lead.notes, next_followup: lead.next_followup || "" });
  };

  const save = async () => {
    if (!active) return;
    setBusy("save");
    const ok = await ownerUpdateOutreach(active.id, { ...draft, next_followup: draft.next_followup || null });
    setBusy("");
    setMessage(ok ? `Saved ${active.name}.` : "Could not save. Try again.");
    if (ok) load();
  };

  const importFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy("import");
    const res = await ownerImportOutreach(file);
    setBusy("");
    setMessage("error" in res ? res.error : `Imported ${res.created} new leads (${res.skipped} skipped: no email or already added).`);
    load();
  };

  const sendBatch = async () => {
    const waiting = stats.new || 0;
    const n = Math.min(50, waiting);
    if (!n) return setMessage("No leads waiting. Import a CSV first.");
    if (!window.confirm(`Email the ${n} biggest schools not contacted yet? This cannot be undone.`)) return;
    setBusy("send");
    const res = await ownerSendOutreachBatch(n);
    setBusy("");
    setMessage(
      "error" in res
        ? res.error
        : `Sending ${res.queued} emails, one every ${res.seconds_between_sends}s. Refresh in a few minutes to see results.`
    );
    load();
  };

  const wa = active ? whatsappNumber(active.phone) : "";
  const waText = active
    ? encodeURIComponent(`Hello ${active.name} team, this is The Print Planet, Bengaluru. We emailed you about student ID cards for 2027-28. Can we send free samples and a price for your student count?`)
    : "";

  return (
    <div className="space-y-6">
      <OwnerPageHeader eyebrow="Sales" title="School Outreach" count={Object.values(stats).reduce((a, b) => a + b, 0)}>
        <p className="text-sm text-slate-500 mt-1 max-w-2xl">
          Import schools from a Google Maps CSV, email the biggest ones first, then mark who replies and follow up on WhatsApp or a call.
          Replies land in the shop mailbox.
        </p>
      </OwnerPageHeader>

      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button
            key={s.value}
            type="button"
            onClick={() => { setFilter(filter === s.value ? "" : s.value); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${filter === s.value ? "border-[#121418] bg-[#121418] text-white" : "border-[#DFE6EE] bg-white text-[#353C45] hover:bg-[#EDF1F6]"}`}
          >
            {s.label} <span className="tabular-nums opacity-70">{stats[s.value] || 0}</span>
          </button>
        ))}
      </div>

      <div className="surface-card rounded-lg p-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between text-xs">
        <form onSubmit={(e) => { e.preventDefault(); setPage(1); setActiveSearch(search.trim()); }} className="relative w-full sm:w-80">
          <label htmlFor="outreach-search" className="sr-only">Search schools</label>
          <input
            id="outreach-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone, area"
            className="w-full bg-[#EDF1F6] border border-[#DFE6EE] rounded-lg pl-8 pr-3 py-2 text-xs outline-none focus:bg-white focus:border-[#121418]"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
        </form>
        <div className="flex gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DFE6EE] bg-white font-semibold cursor-pointer hover:bg-[#EDF1F6]">
            {busy === "import" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            Import CSV
            <input type="file" accept=".csv" className="sr-only" onChange={importFile} disabled={!!busy} />
          </label>
          <button
            type="button"
            onClick={sendBatch}
            disabled={!!busy}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#121418] hover:bg-[#2A2F37] text-white font-semibold cursor-pointer disabled:opacity-50"
          >
            {busy === "send" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            Email next {Math.min(50, stats.new || 0)}
          </button>
        </div>
      </div>

      {message && (
        <p role="status" className="text-xs font-medium text-[#121418] bg-[#EDF1F6] border border-[#DFE6EE] rounded-lg px-3 py-2">{message}</p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 surface-card rounded-lg overflow-hidden">
          <div className="divide-y divide-[#DFE6EE] max-h-[640px] overflow-y-auto">
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="p-4 space-y-2"><div className="h-4 w-40 skeleton" /><div className="h-3 w-56 skeleton" /></div>
              ))
            ) : leads.length ? (
              leads.map((lead) => {
                const meta = statusMeta(lead.status);
                return (
                  <button
                    key={lead.id}
                    type="button"
                    onClick={() => open(lead)}
                    className={`w-full text-left p-4 text-xs space-y-1 cursor-pointer ${active?.id === lead.id ? "bg-[#121418]/5 border-l-4 border-l-[#121418]" : "hover:bg-[#EDF1F6]"}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-bold text-[#121418] text-sm truncate">{lead.name}</span>
                      <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.tone}`}>{meta.label}</span>
                    </div>
                    <div className="text-[#353C45] flex flex-wrap gap-x-3 text-[11px]">
                      <span>{lead.email}</span>
                      {lead.phone && <span>{lead.phone}</span>}
                      <span className="inline-flex items-center gap-0.5"><Star className="w-3 h-3" />{lead.rating ?? "-"} ({lead.review_count})</span>
                      {lead.next_followup && <span className="font-semibold">Follow up {lead.next_followup}</span>}
                    </div>
                  </button>
                );
              })
            ) : (
              <p className="p-8 text-center text-sm text-slate-500">No schools here yet.</p>
            )}
          </div>
          {count > 50 && (
            <div className="flex justify-between items-center px-4 py-2 border-t border-[#DFE6EE] text-xs">
              <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className="font-semibold disabled:opacity-40 cursor-pointer">Previous</button>
              <span className="tabular-nums">Page {page} of {Math.ceil(count / 50)}</span>
              <button type="button" disabled={page * 50 >= count} onClick={() => setPage(page + 1)} className="font-semibold disabled:opacity-40 cursor-pointer">Next</button>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 surface-card rounded-lg p-5 text-xs space-y-4 lg:sticky lg:top-6">
          {active ? (
            <>
              <div>
                <h2 className="text-base font-bold text-[#121418]">{active.name}</h2>
                {active.address && <p className="text-slate-500 mt-1 flex gap-1"><MapPin className="w-3.5 h-3.5 shrink-0" />{active.address}</p>}
                {active.last_sent_at && <p className="text-slate-500 mt-1">Emailed {new Date(active.last_sent_at).toLocaleString("en-IN")}</p>}
                {active.last_error && <p className="text-red-600 mt-1">{active.last_error}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                {wa && (
                  <a href={`https://wa.me/${wa}?text=${waText}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1FA855] text-white font-semibold">WhatsApp</a>
                )}
                {active.phone && (
                  <a href={`tel:${active.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DFE6EE] font-semibold"><Phone className="w-3.5 h-3.5" />Call</a>
                )}
                <a href={`mailto:${active.email}`} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DFE6EE] font-semibold"><Mail className="w-3.5 h-3.5" />Email</a>
                {active.website && (
                  <a href={active.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DFE6EE] font-semibold"><ExternalLink className="w-3.5 h-3.5" />Website</a>
                )}
                {active.maps_url && (
                  <a href={active.maps_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DFE6EE] font-semibold"><MapPin className="w-3.5 h-3.5" />Maps</a>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold text-[#353C45]">Status</span>
                  <select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })} className="w-full bg-[#EDF1F6] border border-[#DFE6EE] rounded-lg px-2 py-1.5 outline-none">
                    {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-[#353C45]">Follow up on</span>
                  <input type="date" value={draft.next_followup} onChange={(e) => setDraft({ ...draft, next_followup: e.target.value })} className="w-full bg-[#EDF1F6] border border-[#DFE6EE] rounded-lg px-2 py-1.5 outline-none" />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-semibold text-[#353C45]">Notes (student count, contact person, what they asked)</span>
                <textarea rows={4} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} className="w-full bg-[#EDF1F6] border border-[#DFE6EE] rounded-lg px-2 py-1.5 outline-none" />
              </label>
              <button type="button" onClick={save} disabled={busy === "save"} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#121418] text-white font-semibold cursor-pointer disabled:opacity-50">
                {busy === "save" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}Save
              </button>
            </>
          ) : (
            <p className="text-slate-500 text-sm">Select a school to see contact buttons and log their reply.</p>
          )}
        </div>
      </div>
    </div>
  );
}
