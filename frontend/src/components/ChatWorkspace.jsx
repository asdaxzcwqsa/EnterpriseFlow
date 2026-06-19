import SourceCard from "./SourceCard";
import { formatDateTime } from "../utils/format";

export default function ChatWorkspace({
  messages,
  draft,
  onDraftChange,
  onSend,
  onClear,
  loading,
  apiConnected,
  chatError,
}) {
  return (
    <section className="glass-card flex min-h-[760px] flex-col rounded-[28px] p-5">
      <div className="mb-4">
        <h2 className="text-lg font-bold text-slate-950">智能制度问答</h2>
        <p className="mt-1 text-sm text-slate-500">
          基于 RAG 检索企业制度，回答内容附带来源依据。
        </p>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto pr-2">
        {messages.length > 0 ? (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={
                  message.role === "user"
                    ? "max-w-[88%] rounded-[24px] bg-slate-950 px-5 py-4 text-sm leading-7 text-white shadow-lg sm:max-w-[72%]"
                    : "max-w-[92%] rounded-[26px] border border-slate-200 bg-white px-5 py-4 text-sm text-slate-700 shadow-sm sm:max-w-[82%]"
                }
              >
                <div className="mb-2 flex items-center justify-between gap-4">
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    {message.role === "user" ? "用户输入" : "AI 回答"}
                  </span>
                  <span className="text-xs text-slate-400">{formatDateTime(message.createdAt)}</span>
                </div>
                <div className="whitespace-pre-wrap leading-7">{message.content}</div>

                {message.role === "assistant" && message.sources?.length ? (
                  <div className="mt-5 space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-700">
                        来源引用
                      </span>
                      <span className="text-xs text-slate-400">
                        仅展示与本次回答关联的制度片段
                      </span>
                    </div>
                    <div className="grid gap-3">
                      {message.sources.map((source) => (
                        <SourceCard
                          key={`${source.document}-${source.chunk_id}`}
                          source={source}
                        />
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-[28px] border border-dashed border-slate-200 bg-slate-50/80 p-10 text-center">
            <p className="text-lg font-semibold text-slate-700">欢迎来到企业 AI 流程工作台</p>
            <p className="mt-3 text-sm leading-7 text-slate-500">
              你可以提问制度问题，也可以直接输入“帮我创建一个出差报销办理任务”体验 Agent Tool Calling。
            </p>
          </div>
        )}

        {loading ? (
          <div className="flex justify-start">
            <div className="rounded-[24px] border border-sky-200 bg-white px-5 py-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex gap-2">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-sky-500 [animation-delay:-0.2s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-500 [animation-delay:-0.1s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-violet-500" />
                </div>
                <p className="text-sm text-slate-600">
                  Agent 正在读取制度、调用工具并生成回答...
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-5 rounded-[28px] border border-slate-200 bg-white/90 p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-800">输入制度问题或流程需求</p>
            <p className="mt-1 text-xs text-slate-500">
              {apiConnected
                ? "当前优先使用真实后端接口。"
                : "当前为演示模式，请求失败时也会自动返回 mock 结果。"}
            </p>
          </div>
          {chatError ? (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
              {chatError}
            </span>
          ) : null}
        </div>
        <textarea
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              onSend();
            }
          }}
          placeholder="请输入制度问题或流程办理需求，例如：帮我创建一个出差报销办理任务"
          className="min-h-[120px] w-full resize-none rounded-[22px] border border-slate-200 bg-slate-50 px-4 py-4 text-sm leading-7 text-slate-700 outline-none transition focus:border-sky-400 focus:bg-white"
        />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-400">Enter 发送，Shift + Enter 换行</p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClear}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
            >
              清空
            </button>
            <button
              type="button"
              onClick={onSend}
              className="rounded-2xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:-translate-y-0.5 hover:bg-slate-800"
            >
              发送问题
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
