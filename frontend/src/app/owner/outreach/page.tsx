"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Pause, Play, Send } from "lucide-react";
import { OutreachStats, ownerOutreach } from "@/lib/api";
import OwnerPageHeader from "@/components/owner/OwnerPageHeader";
import ConfirmModal from "@/components/owner/ConfirmModal";
import OutreachLeads from "@/components/owner/outreach/OutreachLeads";
import OutreachSequence from "@/components/owner/outreach/OutreachSequence";

type Tab = "schools" | "sequence";

export default function OwnerOutreachPage() {
  const [tab, setTab] = useState<Tab>("schools");
  const [stats, setStats] = useState<OutreachStats | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const [confirmSend, setConfirmSend] = useState(false);
  const [listKey, setListKey] = useState(0);

  const loadStats = useCallback(async () => {
    const res = await ownerOutreach.stats();
    if (res.ok) setStats(res.data);
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const togglePause = async () => {
    if (!stats) return;
    setBusy("pause");
    const res = await ownerOutreach.saveSettings({ enabled: !stats.enabled });
    setBusy("");
    setMessage(res.ok ? (res.data.enabled ? "Sending is on. The daily batch goes out at 10:00 IST, Monday to Saturday." : "Sending is paused. Nothing goes out until you turn it back on.") : res.error);
    loadStats();
  };

  const sendNow = async () => {
    setConfirmSend(false);
    setBusy("send");
    const res = await ownerOutreach.sendBatch();
    setBusy("");
    setMessage(res.ok ? `Sending ${res.data.queued} emails, one every ${res.data.seconds_between_sends}s. Refresh in a few minutes to see them.` : res.error);
    loadStats();
    setListKey((k) => k + 1);
  };

  const n = (key: string) => stats?.by_status[key] || 0;
  const cards = stats
    ? [
        { label: "Not contacted", value: n("new") },
        { label: "Sent today", value: `${stats.sent_today}/${stats.daily_limit}` },
        { label: "Reply rate", value: `${stats.reply_rate}%` },
        { label: "Replied or interested", value: n("replied") + n("interested") },
        { label: "Calls due today", value: stats.calls_due },
        { label: "Won", value: n("won") },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <OwnerPageHeader eyebrow="Sales" title="School Outreach" count={stats?.total}>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl">
            Every weekday at 10:00 IST the biggest schools get a short intro email, and a follow-up if they don&apos;t reply.
            Replies land in the shop Gmail: mark them here and call or WhatsApp.
          </p>
        </OwnerPageHeader>
        {stats && (
          <div className="flex gap-2 text-xs">
            <button type="button" onClick={togglePause} disabled={!!busy} className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border font-semibold cursor-pointer disabled:opacity-50 ${stats.enabled ? "border-[#DFE6EE] bg-white hover:bg-[#EDF1F6]" : "border-orange-300 bg-orange-50 text-orange-800"}`}>
              {busy === "pause" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : stats.enabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {stats.enabled ? "Pause sending" : "Paused: turn on"}
            </button>
            <button type="button" onClick={() => setConfirmSend(true)} disabled={!!busy || !stats.enabled || stats.remaining_today === 0} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#121418] hover:bg-[#2A2F37] text-white font-semibold cursor-pointer disabled:opacity-40">
              {busy === "send" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Send today&apos;s {stats.remaining_today} now
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {stats
          ? cards.map((c) => (
              <div key={c.label} className="surface-card rounded-lg px-4 py-3">
                <p className="text-[11px] text-slate-500">{c.label}</p>
                <p className="text-xl font-bold text-[#121418] tabular-nums mt-0.5">{c.value}</p>
              </div>
            ))
          : Array.from({ length: 6 }).map((_, i) => <div key={i} className="surface-card rounded-lg h-[68px] skeleton" />)}
      </div>

      {message && (
        <div role="status" className="flex items-start justify-between gap-3 text-xs font-medium text-[#121418] bg-[#EDF1F6] border border-[#DFE6EE] rounded-lg px-3 py-2">
          <span>{message}</span>
          <button type="button" onClick={() => setMessage("")} className="text-slate-500 cursor-pointer" aria-label="Dismiss">✕</button>
        </div>
      )}

      <div role="tablist" aria-label="Outreach sections" className="flex gap-1 border-b border-[#DFE6EE]">
        {([["schools", "Schools"], ["sequence", "Email sequence"]] as [Tab, string][]).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`px-4 py-2 text-sm font-semibold -mb-px border-b-2 cursor-pointer ${tab === key ? "border-[#121418] text-[#121418]" : "border-transparent text-slate-500 hover:text-[#121418]"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "schools" ? (
        <OutreachLeads key={listKey} onChanged={loadStats} notify={setMessage} />
      ) : (
        <OutreachSequence onChanged={loadStats} notify={setMessage} />
      )}

      <ConfirmModal
        isOpen={confirmSend}
        title={`Email ${stats?.remaining_today ?? 0} schools now?`}
        message="Due follow-ups go first, then the biggest schools not contacted yet. This uses today's limit and cannot be undone."
        confirmLabel="Send now"
        isDestructive={false}
        onConfirm={sendNow}
        onClose={() => setConfirmSend(false)}
      />
    </div>
  );
}
