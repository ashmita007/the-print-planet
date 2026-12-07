"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, ExternalLink, Loader2, Mail, MapPin, Phone, Search, Star, Trash2, Upload, X } from "lucide-react";
import { OutreachLead, OutreachQuery, ownerOutreach } from "@/lib/api";
import Pagination from "@/components/owner/Pagination";
import ConfirmModal from "@/components/owner/ConfirmModal";
import { OUTREACH_STATUSES, StatusBadge, formatDate, whatsappNumber } from "./shared";

const ORDERINGS = [
  { value: "reviews", label: "Biggest first (reviews)" },
  { value: "followup", label: "Follow-up date" },
  { value: "recent", label: "Last emailed" },
  { value: "updated", label: "Recently updated" },
  { value: "name", label: "Name A-Z" },
];

interface Props {
  /** Called after anything that changes counts, so the header stats refresh. */
  onChanged: () => void;
  notify: (msg: string) => void;
}

export default function OutreachLeads({ onChanged, notify }: Props) {
  const [query, setQuery] = useState<OutreachQuery>({ ordering: "reviews", page: 1, page_size: 25 });
  const [searchInput, setSearchInput] = useState("");
  const [rows, setRows] = useState<OutreachLead[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [bulkStatus, setBulkStatus] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);

  const update = (patch: Partial<OutreachQuery>) => setQuery((q) => ({ ...q, page: 1, ...patch }));

  // Search as you type, after a short pause.
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery((q) => (q.search === (searchInput.trim() || undefined) ? q : { ...q, page: 1, search: searchInput.trim() || undefined }));
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let live = true; // ignore answers that arrive after a newer filter or page was chosen
    setLoading(true);
    ownerOutreach.list(query).then((res) => {
      if (!live) return;
      if (res.ok) {
        const lastPage = Math.max(1, Math.ceil(res.data.count / (query.page_size || 25)));
        if (res.data.results.length === 0 && (query.page || 1) > lastPage) {
          setQuery((q) => ({ ...q, page: lastPage })); // e.g. the whole last page was deleted
          return;
        }
        setRows(res.data.results);
        setCount(res.data.count);
        setError("");
      } else if ((query.page || 1) > 1 && /invalid page/i.test(res.error)) {
        setQuery((q) => ({ ...q, page: Math.max(1, (q.page || 1) - 1) }));
        return;
      } else {
        setError(res.error);
      }
      setSelected(new Set());
      setLoading(false);
    });
    return () => {
      live = false;
    };
  }, [query, reloadTick]);

  const refresh = () => {
    setReloadTick((t) => t + 1);
    onChanged();
  };

  const toggle = (id: number) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.id));

  const runBulk = async (action: "status" | "delete") => {
    setBusy(action);
    const res = await ownerOutreach.bulk([...selected], action, action === "status" ? bulkStatus : undefined);
    setBusy("");
    setConfirmDelete(false);
    if (!res.ok) return notify(res.error);
    notify(action === "delete" ? `Deleted ${res.data.deleted} schools.` : `Updated ${res.data.updated} schools.`);
    setBulkStatus("");
    refresh();
  };

  const importFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy("import");
    const res = await ownerOutreach.importCsv(file);
    setBusy("");
    notify(res.ok ? `Imported ${res.data.created} new schools (${res.data.skipped} skipped: no email or already added).` : res.error);
    refresh();
  };

  const exportCsv = async () => {
    setBusy("export");
    const err = await ownerOutreach.exportCsv(query);
    setBusy("");
    if (err) notify(err);
  };

  const inputCls = "bg-[#EDF1F6] border border-[#DFE6EE] rounded-lg px-2.5 py-2 text-xs outline-none focus:bg-white focus:border-[#121418]";

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="surface-card rounded-lg p-3 flex flex-col lg:flex-row gap-2 lg:items-center text-xs">
        <div className="relative flex-1 min-w-0">
          <label htmlFor="outreach-search" className="sr-only">Search schools</label>
          <input
            id="outreach-search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, email, phone, area or notes"
            className={`${inputCls} w-full pl-8`}
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
        </div>
        <label className="sr-only" htmlFor="outreach-status">Status</label>
        <select id="outreach-status" value={query.status || ""} onChange={(e) => update({ status: e.target.value || undefined })} className={`${inputCls} cursor-pointer`}>
          <option value="">All statuses</option>
          {OUTREACH_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <label className="sr-only" htmlFor="outreach-order">Sort</label>
        <select id="outreach-order" value={query.ordering} onChange={(e) => update({ ordering: e.target.value })} className={`${inputCls} cursor-pointer`}>
          {ORDERINGS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <label className="inline-flex items-center gap-1.5 px-2 font-semibold text-[#353C45] cursor-pointer whitespace-nowrap">
          <input type="checkbox" checked={!!query.due} onChange={(e) => update({ due: e.target.checked || undefined })} />
          Calls due today
        </label>
        <div className="flex gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DFE6EE] bg-white font-semibold cursor-pointer hover:bg-[#EDF1F6] whitespace-nowrap">
            {busy === "import" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            Import CSV
            <input type="file" accept=".csv" className="sr-only" onChange={importFile} disabled={!!busy} />
          </label>
          <button type="button" onClick={exportCsv} disabled={!!busy} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DFE6EE] bg-white font-semibold cursor-pointer hover:bg-[#EDF1F6] disabled:opacity-50 whitespace-nowrap">
            {busy === "export" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            Export
          </button>
        </div>
      </div>

      {/* Bulk actions */}
      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs bg-[#121418] text-white rounded-lg px-3 py-2">
          <span className="font-semibold">{selected.size} selected</span>
          <select value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)} className="bg-white/10 border border-white/20 rounded-md px-2 py-1 outline-none cursor-pointer" aria-label="New status for selected">
            <option value="" className="text-black">Set status...</option>
            {OUTREACH_STATUSES.map((s) => <option key={s.value} value={s.value} className="text-black">{s.label}</option>)}
          </select>
          <button type="button" disabled={!bulkStatus || !!busy} onClick={() => runBulk("status")} className="px-3 py-1 rounded-md bg-white text-[#121418] font-semibold disabled:opacity-40 cursor-pointer">Apply</button>
          <button type="button" disabled={!!busy} onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-red-600 font-semibold cursor-pointer"><Trash2 className="w-3.5 h-3.5" />Delete</button>
          <button type="button" onClick={() => setSelected(new Set())} className="ml-auto p-1 cursor-pointer" aria-label="Clear selection"><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Table */}
      <div className="surface-card rounded-lg overflow-hidden">
        {error && <p role="alert" className="px-4 py-3 text-xs text-red-700 bg-red-50 border-b border-red-100">{error}</p>}
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F6F8FB] text-left text-[11px] text-slate-500 uppercase tracking-wide">
              <tr>
                <th className="px-3 py-2.5 w-8">
                  <input
                    type="checkbox"
                    aria-label="Select all on this page"
                    checked={allOnPage}
                    onChange={() => setSelected(allOnPage ? new Set() : new Set(rows.map((r) => r.id)))}
                  />
                </th>
                <th className="px-3 py-2.5">School</th>
                <th className="px-3 py-2.5">Contact</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Emails</th>
                <th className="px-3 py-2.5">Last emailed</th>
                <th className="px-3 py-2.5">Follow up</th>
                <th className="px-3 py-2.5 text-right">Reviews</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFE6EE]">
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}><td colSpan={8} className="px-3 py-3"><div className="h-4 skeleton" /></td></tr>
                ))
              ) : rows.length ? (
                rows.map((r) => {
                  const overdue = r.next_followup && r.next_followup <= new Date().toISOString().slice(0, 10);
                  return (
                    <tr key={r.id} className={`hover:bg-[#F6F8FB] ${selected.has(r.id) ? "bg-[#121418]/5" : ""}`}>
                      <td className="px-3 py-2.5">
                        <input type="checkbox" aria-label={`Select ${r.name}`} checked={selected.has(r.id)} onChange={() => toggle(r.id)} />
                      </td>
                      <td className="px-3 py-2.5 max-w-[280px]">
                        <button type="button" onClick={() => setOpenId(r.id)} className="text-left font-semibold text-[#121418] hover:underline cursor-pointer line-clamp-1">{r.name}</button>
                        <p className="text-slate-500 line-clamp-1">{r.address}</p>
                      </td>
                      <td className="px-3 py-2.5 max-w-[220px]">
                        <p className="truncate">{r.email}</p>
                        <p className="text-slate-500">{r.phone}</p>
                      </td>
                      <td className="px-3 py-2.5"><StatusBadge status={r.status} /></td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{r.emails_sent}/2</td>
                      <td className="px-3 py-2.5 whitespace-nowrap">{formatDate(r.last_sent_at)}</td>
                      <td className={`px-3 py-2.5 whitespace-nowrap ${overdue ? "font-semibold text-orange-700" : ""}`}>{formatDate(r.next_followup)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{r.review_count}</td>
                    </tr>
                  );
                })
              ) : (
                <tr><td colSpan={8} className="px-3 py-10 text-center text-sm text-slate-500">No schools match these filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={query.page || 1}
          pageSize={query.page_size || 25}
          count={count}
          noun="schools"
          onPage={(page) => setQuery((q) => ({ ...q, page }))}
          onPageSize={(page_size) => update({ page_size })}
        />
      </div>

      <ConfirmModal
        isOpen={confirmDelete}
        title={`Delete ${selected.size} schools?`}
        message="They are removed from outreach and their email history is deleted. This cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => runBulk("delete")}
        onClose={() => setConfirmDelete(false)}
      />

      {openId !== null && (
        <LeadDrawer id={openId} onClose={() => setOpenId(null)} onSaved={() => { refresh(); notify("Saved."); }} />
      )}
    </div>
  );
}

function LeadDrawer({ id, onClose, onSaved }: { id: number; onClose: () => void; onSaved: () => void }) {
  // Parent re-renders pass a new onClose each time; keep the latest in a ref so the lead is fetched once.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  const [lead, setLead] = useState<OutreachLead | null>(null);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState({ status: "new", notes: "", next_followup: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    ownerOutreach.get(id).then((res) => {
      if (!live) return;
      if (!res.ok) return setError(res.error);
      setLead(res.data);
      setDraft({ status: res.data.status, notes: res.data.notes, next_followup: res.data.next_followup || "" });
    });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCloseRef.current();
    window.addEventListener("keydown", onKey);
    return () => {
      live = false;
      window.removeEventListener("keydown", onKey);
    };
  }, [id]);

  const save = async () => {
    setSaving(true);
    const res = await ownerOutreach.update(id, { ...draft, next_followup: draft.next_followup || null });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    onSaved();
    onClose();
  };

  const wa = lead ? whatsappNumber(lead.phone) : "";
  const waText = lead
    ? encodeURIComponent(`Hello ${lead.name} team, this is The Print Planet, Bengaluru. We emailed you about student ID cards for 2027-28. Can we send a sample card and a price for your student count?`)
    : "";
  const link = "inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DFE6EE] font-semibold hover:bg-[#EDF1F6]";
  const field = "w-full bg-[#EDF1F6] border border-[#DFE6EE] rounded-lg px-2.5 py-2 outline-none focus:bg-white focus:border-[#121418]";

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="School details">
      <button type="button" className="absolute inset-0 bg-black/40 cursor-default" onClick={onClose} aria-label="Close" />
      <aside className="relative w-full max-w-md h-full bg-white shadow-2xl overflow-y-auto p-5 text-xs space-y-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-base font-bold text-[#121418]">{lead?.name || "Loading..."}</h2>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-[#EDF1F6] cursor-pointer" aria-label="Close"><X className="w-4 h-4" /></button>
        </div>
        {error && <p role="alert" className="text-red-700 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
        {lead && (
          <>
            <div className="space-y-1.5 text-[#353C45]">
              <div className="flex items-center gap-2"><StatusBadge status={lead.status} /><span className="inline-flex items-center gap-0.5"><Star className="w-3 h-3" />{lead.rating ?? "-"} ({lead.review_count} reviews)</span></div>
              <p>{lead.email}{lead.phone && ` · ${lead.phone}`}</p>
              {lead.address && <p className="flex gap-1 text-slate-500"><MapPin className="w-3.5 h-3.5 shrink-0" />{lead.address}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {wa && <a href={`https://wa.me/${wa}?text=${waText}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1FA855] text-white font-semibold">WhatsApp</a>}
              {lead.phone && <a href={`tel:${lead.phone.replace(/\s/g, "")}`} className={link}><Phone className="w-3.5 h-3.5" />Call</a>}
              <a href={`mailto:${lead.email}`} className={link}><Mail className="w-3.5 h-3.5" />Email</a>
              {lead.website && <a href={lead.website} target="_blank" rel="noopener noreferrer" className={link}><ExternalLink className="w-3.5 h-3.5" />Website</a>}
              {lead.maps_url && <a href={lead.maps_url} target="_blank" rel="noopener noreferrer" className={link}><MapPin className="w-3.5 h-3.5" />Maps</a>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-[#353C45]">Status</span>
                <select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })} className={`${field} cursor-pointer`}>
                  {OUTREACH_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#353C45]">Follow up on</span>
                <input type="date" value={draft.next_followup} onChange={(e) => setDraft({ ...draft, next_followup: e.target.value })} className={field} />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="font-semibold text-[#353C45]">Notes: student count, contact person, what they asked</span>
              <textarea rows={4} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} className={field} />
            </label>
            <button type="button" onClick={save} disabled={saving} className="w-full inline-flex justify-center items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#121418] text-white font-semibold cursor-pointer disabled:opacity-50">
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}Save
            </button>
            <div>
              <h3 className="font-semibold text-[#121418] mb-2">Email history</h3>
              {lead.emails && lead.emails.length ? (
                <ul className="space-y-2">
                  {lead.emails.map((m) => (
                    <li key={m.id} className="border border-[#DFE6EE] rounded-lg px-3 py-2">
                      <p className="font-semibold">{m.step === 1 ? "Intro" : "Follow-up"} · {m.ok ? "Sent" : "Failed"} · {formatDate(m.sent_at, true)}</p>
                      <p className="text-slate-500">{m.subject}</p>
                      {m.error && <p className="text-red-600">{m.error}</p>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-slate-500">Not emailed yet.</p>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
