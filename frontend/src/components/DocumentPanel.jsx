import { useRef } from "react";

import StatusBadge from "./StatusBadge";
import { formatDateTime, mapDocumentStatus } from "../utils/format";

export default function DocumentPanel({
  documents,
  uploadState,
  onUpload,
  sampleQuestions,
  onQuestionClick,
  apiConnected,
}) {
  const fileInputRef = useRef(null);

  return (
    <section className="space-y-5">
      <div className="glass-card rounded-[28px] p-5">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-950">企业制度知识库</h2>
          <p className="mt-1 text-sm text-slate-500">
            统一管理制度文档、解析状态与切片入库结果。
          </p>
        </div>

        <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50/80 p-4">
          <p className="text-sm font-semibold text-slate-700">上传制度文档</p>
          <p className="mt-1 text-xs leading-6 text-slate-500">
            支持 PDF、DOCX、TXT、MD。当前优先对接真实上传接口，未连接时自动展示演示数据。
          </p>

          <div className="mt-4 space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md"
              className="block w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 file:mr-4 file:rounded-xl file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-semibold"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  onUpload(file);
                }
              }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-2xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-slate-800"
              >
                选择文件
              </button>
              <span className="text-xs text-slate-500">
                {uploadState.loading
                  ? "正在上传，请稍候..."
                  : uploadState.message || "选择文件后会自动上传并刷新列表"}
              </span>
            </div>
            {!apiConnected ? (
              <div className="rounded-2xl bg-amber-50 px-4 py-3 text-xs font-medium leading-6 text-amber-700">
                后端服务暂未连接，当前展示演示数据。上传动作会以演示模式更新本地列表。
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-700">已上传文档</h3>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
              共 {documents.length} 份
            </span>
          </div>
          <div className="space-y-3">
            {documents.length > 0 ? (
              documents.map((document) => (
                <article
                  key={document.id}
                  className="rounded-3xl border border-slate-200/80 bg-white/90 px-4 py-4 transition hover:-translate-y-0.5 hover:border-sky-200"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {document.filename}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>格式：{document.file_type?.toUpperCase?.() || "DOC"}</span>
                        <span>切片：{document.chunkCount ?? "--"} 段</span>
                        <span>
                          更新时间：{formatDateTime(document.updatedAt || document.created_at)}
                        </span>
                      </div>
                    </div>
                    <StatusBadge type="document" value={document.status} />
                  </div>
                  <p className="mt-3 text-xs text-slate-500">
                    当前状态：{mapDocumentStatus(document.status)}，可用于 RAG 检索问答与流程规则引用。
                  </p>
                </article>
              ))
            ) : (
              <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                暂无制度文档。你可以先上传文件，或直接使用下方示例问题开始演示。
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="glass-card rounded-[28px] p-5">
        <div className="mb-4">
          <h3 className="text-lg font-bold text-slate-950">快捷提问</h3>
          <p className="mt-1 text-sm text-slate-500">
            一键填入高频问题，快速触发问答、任务创建和状态查询。
          </p>
        </div>
        <div className="space-y-3">
          {sampleQuestions.map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => onQuestionClick(question)}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:border-sky-200 hover:bg-sky-50/60"
            >
              {question}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
