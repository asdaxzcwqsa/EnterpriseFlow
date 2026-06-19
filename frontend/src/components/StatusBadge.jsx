import { mapDocumentStatus, mapLogStatus, mapTaskStatus } from "../utils/format";

const styles = {
  success: "bg-emerald-100 text-emerald-700 ring-emerald-200",
  running: "bg-sky-100 text-sky-700 ring-sky-200",
  pending: "bg-amber-100 text-amber-700 ring-amber-200",
  failed: "bg-rose-100 text-rose-700 ring-rose-200",
  indexed: "bg-emerald-100 text-emerald-700 ring-emerald-200",
  parsed: "bg-emerald-100 text-emerald-700 ring-emerald-200",
  uploaded: "bg-slate-100 text-slate-700 ring-slate-200",
};

export default function StatusBadge({ type = "task", value, pulse = false }) {
  const label =
    type === "task"
      ? mapTaskStatus(value)
      : type === "document"
        ? mapDocumentStatus(value)
        : mapLogStatus(value);

  return (
    <span
      className={[
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ring-1",
        styles[value] || "bg-slate-100 text-slate-700 ring-slate-200",
        pulse ? "pulse-ring" : "",
      ].join(" ")}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
