import { shortText } from "../utils/format";

export default function SourceCard({ source }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-800">{source.document}</p>
        <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
          相似度 {Number(source.score || 0).toFixed(2)}
        </span>
      </div>
      <p className="mt-3 text-xs font-medium text-slate-400">chunk_id #{source.chunk_id}</p>
      <p className="mt-2 text-sm leading-6 text-slate-600">{shortText(source.content, 150)}</p>
    </div>
  );
}
