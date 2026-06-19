import StatusBadge from "./StatusBadge";
import { formatDateTime, mapTimelineStep, shortText } from "../utils/format";

export default function AgentTimeline({ logs, loading, apiConnected }) {
  return (
    <section className="glass-card flex min-h-[760px] flex-col rounded-[28px] p-5">
      <div className="mb-4">
        <h2 className="text-lg font-bold text-slate-950">Agent 执行链路</h2>
        <p className="mt-1 text-sm text-slate-500">
          展示意图识别、工具调用、工具结果和最终回答。
        </p>
      </div>

      {!apiConnected ? (
        <div className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-xs font-medium leading-6 text-amber-700">
          当前显示的是演示日志。后端恢复后，这里会自动切换成真实 Agent 执行轨迹。
        </div>
      ) : null}

      <div className="flex-1 overflow-y-auto pr-2">
        {logs.length > 0 ? (
          <div className="space-y-4">
            {logs.map((log, index) => {
              const isActive = loading && index === logs.length - 1;
              const dotColor =
                log.status === "failed"
                  ? "bg-rose-500"
                  : log.status === "success"
                    ? "bg-emerald-500"
                    : "bg-sky-500";

              return (
                <div key={log.id || `${log.step_name}-${index}`} className="relative pl-8">
                  <div className="absolute left-3 top-0 h-full w-px bg-slate-200" />
                  <div
                    className={`timeline-glow absolute left-0 top-1.5 h-6 w-6 rounded-full border-4 border-white ${dotColor} ${
                      isActive ? "pulse-ring" : ""
                    }`}
                  />
                  <div className="rounded-[24px] border border-slate-200 bg-white px-4 py-4 shadow-sm transition hover:border-sky-200">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {mapTimelineStep(log.step_name)}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {log.tool_name ? `工具：${log.tool_name}` : "系统阶段"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge type="log" value={log.status} pulse={isActive} />
                        <span className="text-xs text-slate-400">
                          {formatDateTime(log.created_at)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 grid gap-3">
                      <div className="rounded-2xl bg-slate-50 px-3 py-3">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                          输入
                        </p>
                        <p className="mt-2 text-sm leading-6 text-slate-600">
                          {shortText(log.input_json, 140)}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-slate-50 px-3 py-3">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                          输出
                        </p>
                        <p className="mt-2 text-sm leading-6 text-slate-600">
                          {shortText(log.output_json, 160)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                      <span>状态：{log.status}</span>
                      <span>
                        耗时：
                        {log.latency_ms !== null && log.latency_ms !== undefined
                          ? `${log.latency_ms} ms`
                          : "未记录"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-[28px] border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
            暂无执行日志。发送一条制度问答或流程指令后，这里会自动展示 Agent 执行过程。
          </div>
        )}
      </div>
    </section>
  );
}
