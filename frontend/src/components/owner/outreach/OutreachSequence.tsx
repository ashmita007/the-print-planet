"use client";

import { useEffect, useState } from "react";
import { Loader2, Save, Send } from "lucide-react";
import { OutreachSettings, ownerOutreach } from "@/lib/api";

interface Props {
  onChanged: () => void;
  notify: (msg: string) => void;
}

type Step = 1 | 2;

export default function OutreachSequence({ onChanged, notify }: Props) {
  const [saved, setSaved] = useState<OutreachSettings | null>(null);
  const [draft, setDraft] = useState<OutreachSettings | null>(null);
  const [step, setStep] = useState<Step>(1);
  const [preview, setPreview] = useState<{ to: string; subject: string; text: string } | null>(null);
  const [previewError, setPreviewError] = useState("");
  const [testTo, setTestTo] = useState("");
  const [busy, setBusy] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    ownerOutreach.getSettings().then((res) => {
      if (!res.ok) return setLoadError(res.error);
      setSaved(res.data);
      setDraft(res.data);
    });
  }, []);

  // Live preview of the unsaved draft, rendered by the backend exactly as it will be sent.
  useEffect(() => {
    if (!draft) return;
    const t = setTimeout(async () => {
      const { subject_1, body_1, subject_2, body_2 } = draft;
      const res = await ownerOutreach.preview(step, { subject_1, body_1, subject_2, body_2 });
      if (res.ok) {
        setPreview(res.data);
        setPreviewError("");
      } else {
        setPreviewError(res.error);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [draft, step]);

  if (loadError) return <p role="alert" className="surface-card rounded-lg p-4 text-sm text-red-700">{loadError}</p>;
  if (!draft || !saved) return <div className="surface-card rounded-lg p-6"><div className="h-40 skeleton" /></div>;

  const editable = (s: OutreachSettings) =>
    JSON.stringify([s.daily_limit, s.followup_days, s.send_followup, s.subject_1, s.body_1, s.subject_2, s.body_2]);
  const dirty = editable(draft) !== editable(saved);
  const set = <K extends keyof OutreachSettings>(key: K, value: OutreachSettings[K]) => setDraft({ ...draft, [key]: value });

  const save = async () => {
    setBusy("save");
    // "enabled" is owned by the Pause button in the page header, so this form never sends it.
    const { daily_limit, followup_days, send_followup, subject_1, body_1, subject_2, body_2 } = draft;
    const res = await ownerOutreach.saveSettings({ daily_limit, followup_days, send_followup, subject_1, body_1, subject_2, body_2 });
    setBusy("");
    if (!res.ok) return notify(res.error);
    setSaved(res.data);
    setDraft(res.data);
    notify("Sequence saved.");
    onChanged();
  };

  const testSend = async () => {
    if (dirty) return notify("Save your changes first; the test uses the saved emails.");
    setBusy("test");
    const res = await ownerOutreach.testSend(step, testTo.trim());
    setBusy("");
    notify(res.ok ? `Test of email ${step} sent to ${res.data.sent_to}. Check the inbox (and Spam).` : res.error);
  };

  const subjectKey = step === 1 ? "subject_1" : "subject_2";
  const bodyKey = step === 1 ? "body_1" : "body_2";
  const field = "w-full bg-[#EDF1F6] border border-[#DFE6EE] rounded-lg px-3 py-2 text-xs outline-none focus:bg-white focus:border-[#121418]";

  return (
    <div className="space-y-4">
      {/* Sending rules */}
      <div className="surface-card rounded-lg p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <label className="space-y-1">
          <span className="font-semibold text-[#353C45]">Emails per day (max 50)</span>
          <input type="number" min={1} max={50} value={draft.daily_limit} onChange={(e) => set("daily_limit", Number(e.target.value))} className={field} />
        </label>
        <label className="flex items-center gap-2 font-semibold text-[#121418] cursor-pointer">
          <input type="checkbox" checked={draft.send_followup} onChange={(e) => set("send_followup", e.target.checked)} />
          Send a follow-up if no reply
        </label>
        <label className="space-y-1">
          <span className="font-semibold text-[#353C45]">Follow-up after (days)</span>
          <input type="number" min={2} max={30} value={draft.followup_days} disabled={!draft.send_followup} onChange={(e) => set("followup_days", Number(e.target.value))} className={`${field} disabled:opacity-50`} />
        </label>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Editor */}
        <div className="surface-card rounded-lg p-4 space-y-3 text-xs">
          <div role="tablist" aria-label="Email in the sequence" className="flex gap-1 bg-[#EDF1F6] p-1 rounded-lg w-fit">
            {([1, 2] as Step[]).map((s) => (
              <button
                key={s}
                role="tab"
                type="button"
                aria-selected={step === s}
                onClick={() => setStep(s)}
                className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${step === s ? "bg-white shadow-sm text-[#121418]" : "text-slate-500"}`}
              >
                {s === 1 ? "Email 1: intro" : `Email 2: follow-up (day ${draft.followup_days})`}
              </button>
            ))}
          </div>
          <label className="block space-y-1">
            <span className="font-semibold text-[#353C45]">Subject</span>
            <input value={draft[subjectKey]} onChange={(e) => set(subjectKey, e.target.value)} maxLength={200} className={field} />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-[#353C45]">Body</span>
            <textarea rows={16} value={draft[bodyKey]} onChange={(e) => set(bodyKey, e.target.value)} className={`${field} font-mono leading-relaxed`} />
          </label>
          <p className="text-slate-500">
            Write <code className="bg-[#EDF1F6] px-1 rounded">{"{name}"}</code> where the school name goes. The unsubscribe line is added automatically.
            Keep it short, plain and ending in a question: replies matter more than clicks.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button type="button" onClick={save} disabled={!dirty || !!busy} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#121418] text-white font-semibold cursor-pointer disabled:opacity-40">
              {busy === "save" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}Save
            </button>
            {dirty && <button type="button" onClick={() => setDraft(saved)} className="px-3 py-2 font-semibold text-slate-500 cursor-pointer">Discard changes</button>}
          </div>
        </div>

        {/* Preview */}
        <div className="surface-card rounded-lg p-4 space-y-3 text-xs">
          <h3 className="font-semibold text-[#121418]">Preview for the biggest school</h3>
          {previewError ? (
            <p role="alert" className="text-red-700 bg-red-50 rounded-lg px-3 py-2">{previewError}</p>
          ) : preview ? (
            <div className="border border-[#DFE6EE] rounded-lg overflow-hidden">
              <div className="bg-[#F6F8FB] px-4 py-3 space-y-0.5 border-b border-[#DFE6EE]">
                <p><span className="text-slate-500">From:</span> The Print Planet &lt;enquiry@theprintplanet.co.in&gt;</p>
                <p><span className="text-slate-500">To:</span> {preview.to || "(no schools yet)"}</p>
                <p className="font-semibold text-sm text-[#121418]">{preview.subject}</p>
              </div>
              <pre className="px-4 py-4 whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-[#222]">{preview.text}</pre>
            </div>
          ) : (
            <div className="h-60 skeleton" />
          )}
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <label className="sr-only" htmlFor="test-to">Send the test to</label>
            <input id="test-to" type="email" value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="Your email (empty = shop inbox)" className={field} />
            <button type="button" onClick={testSend} disabled={!!busy} className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-[#DFE6EE] bg-white font-semibold cursor-pointer hover:bg-[#EDF1F6] disabled:opacity-50 whitespace-nowrap">
              {busy === "test" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}Send test of email {step}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
