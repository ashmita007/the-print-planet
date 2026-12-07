export const OUTREACH_STATUSES: { value: string; label: string; tone: string }[] = [
  { value: "new", label: "Not contacted", tone: "bg-slate-100 text-slate-700" },
  { value: "sent", label: "Emailed", tone: "bg-blue-100 text-blue-700" },
  { value: "replied", label: "Replied", tone: "bg-orange-100 text-orange-800" },
  { value: "interested", label: "Interested", tone: "bg-amber-100 text-amber-800" },
  { value: "quoted", label: "Quoted", tone: "bg-violet-100 text-violet-700" },
  { value: "won", label: "Won", tone: "bg-green-100 text-[#217A4B]" },
  { value: "not_interested", label: "Not interested", tone: "bg-slate-100 text-slate-500" },
  { value: "failed", label: "Send failed", tone: "bg-red-100 text-red-700" },
  { value: "unsubscribed", label: "Unsubscribed", tone: "bg-slate-100 text-slate-400" },
];

const SENDING = { value: "sending", label: "Sending", tone: "bg-blue-50 text-blue-600" };

export function StatusBadge({ status }: { status: string }) {
  const meta = OUTREACH_STATUSES.find((s) => s.value === status) ?? (status === "sending" ? SENDING : OUTREACH_STATUSES[0]);
  return <span className={`inline-block whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.tone}`}>{meta.label}</span>;
}

export function formatDate(value: string | null | undefined, withTime = false): string {
  if (!value) return "-";
  const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return d.toLocaleString("en-IN", withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" });
}

/** 91XXXXXXXXXX for an Indian mobile, or "" (landlines cannot use WhatsApp). */
export function whatsappNumber(phone: string): string {
  if (/^0\d{2,4}[\s-]/.test(phone.trim())) return "";
  let digits = phone.replace(/\D/g, "").replace(/^0/, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  return digits.length === 10 && /^[6-9]/.test(digits) ? `91${digits}` : "";
}
