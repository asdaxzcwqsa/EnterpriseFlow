import StatusBadge from "./StatusBadge";
import { formatDateTime } from "../utils/format";

export default function TaskBoard({ tasks, activeTaskId, onSelectTask, apiConnected }) {
  return (
    <section className="glass-card rounded-[32px] p-5">
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-950">流程任务看板</h2>
          <p className="mt-1 text-sm text-slate-500">
            追踪流程任务状态、当前步骤和下一步动作。
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
          {apiConnected ? "真实任务视图" : "演示任务视图"}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
        {tasks.length > 0 ? (
          tasks.map((task) => {
            const isActive = activeTaskId === task.id;
            return (
              <button
                key={task.id}
                type="button"
                onClick={() => onSelectTask(task)}
                className={`rounded-[28px] border px-4 py-4 text-left transition ${
                  isActive
                    ? "border-sky-300 bg-sky-50 shadow-lg shadow-sky-100"
                    : "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-sky-200"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                    任务 #{task.id}
                  </p>
                  <StatusBadge
                    type="task"
                    value={task.status}
                    pulse={isActive && task.status === "running"}
                  />
                </div>
                <p className="mt-3 text-base font-bold text-slate-900">{task.title}</p>
                <div className="mt-4 space-y-2 text-sm text-slate-600">
                  <p>发起人：企业员工示例</p>
                  <p>当前步骤：{task.currentStep?.title || "流程已归档"}</p>
                  <p>下一步：{task.nextStep?.title || "暂无"}</p>
                </div>
                <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                  <span>{task.flow_type}</span>
                  <span>{formatDateTime(task.created_at)}</span>
                </div>
              </button>
            );
          })
        ) : (
          <div className="rounded-[28px] border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500 lg:col-span-2 xl:col-span-4">
            当前没有流程任务。你可以在中间输入“帮我创建一个出差报销办理任务”来生成任务。
          </div>
        )}
      </div>
    </section>
  );
}
