export default function HeaderHero({
  apiConnected,
  demoMode,
  onAskClick,
  onTaskClick,
}) {
  return (
    <section className="hero-grid glass-card relative overflow-hidden rounded-[32px] px-6 py-8 sm:px-8 lg:px-10">
      <div className="absolute -left-16 top-0 h-40 w-40 rounded-full bg-sky-300/25 blur-3xl" />
      <div className="absolute right-0 top-6 h-44 w-44 rounded-full bg-violet-300/30 blur-3xl" />
      <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-white/80 bg-white/80 px-3 py-1 text-xs font-semibold text-slate-600">
              Enterprise AI Workspace
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                apiConnected ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
              }`}
            >
              {apiConnected ? "后端连接正常" : "后端未连接，当前为演示模式"}
            </span>
          </div>
          <h1 className="text-3xl font-black tracking-tight text-slate-950 sm:text-5xl">
            <span className="bg-gradient-to-r from-sky-600 via-cyan-500 to-violet-600 bg-clip-text text-transparent">
              EnterpriseFlow Copilot
            </span>
          </h1>
          <p className="mt-3 text-lg font-semibold text-slate-700">
            企业制度问答与流程办理平台
          </p>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
            基于企业制度知识库，完成可信问答、流程拆解、任务创建与执行追踪。
            当前工作台同时支持真实 API 对接与离线演示模式，确保演示现场稳定可控。
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onAskClick}
            className="rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 transition hover:-translate-y-0.5 hover:bg-slate-800"
          >
            开始制度问答
          </button>
          <button
            type="button"
            onClick={onTaskClick}
            className="rounded-2xl border border-slate-200 bg-white/80 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-sky-200 hover:bg-white"
          >
            查看流程任务
          </button>
        </div>
      </div>

      <div className="relative mt-8 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/70 bg-white/70 px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
            API 状态
          </p>
          <p className="mt-2 text-sm font-semibold text-slate-800">
            {apiConnected ? "已接入真实后端接口" : "实时接口不可用，已切换为演示模式"}
          </p>
        </div>
        <div className="rounded-2xl border border-white/70 bg-white/70 px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
            工作台定位
          </p>
          <p className="mt-2 text-sm font-semibold text-slate-800">
            制度问答、任务生成、执行追踪三位一体
          </p>
        </div>
        <div className="rounded-2xl border border-white/70 bg-white/70 px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
            当前模式
          </p>
          <p className="mt-2 text-sm font-semibold text-slate-800">
            {demoMode ? "演示兜底模式已开启" : "优先使用真实业务数据"}
          </p>
        </div>
      </div>
    </section>
  );
}
