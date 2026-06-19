const icons = ["文", "答", "流", "工"];

export default function StatCards({ stats }) {
  return (
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {stats.map((item, index) => (
        <article
          key={item.label}
          className="soft-panel float-up rounded-[28px] px-5 py-5"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500">{item.label}</p>
              <p className="mt-3 text-3xl font-black text-slate-950">{item.value}</p>
            </div>
            <div className="rounded-2xl bg-slate-950 px-3 py-2 text-xl text-white shadow-lg shadow-slate-900/10">
              {icons[index]}
            </div>
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-600">{item.description}</p>
        </article>
      ))}
    </section>
  );
}
