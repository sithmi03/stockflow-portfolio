export const input = "w-full rounded-xl border border-slate-300 bg-[#141728] px-3 py-2 text-sm text-slate-100 focus:outline-2 focus:outline-indigo-400";
export const button = "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 px-4 py-2 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400";
export const panel = "rounded-2xl border border-slate-200 bg-white/5 p-5";

export const Title = ({ children }: { children: React.ReactNode }) => (
  <h1 className="text-2xl font-semibold tracking-tight">{children}</h1>
);

export function Badge({ value }: { value: string }) {
  const tone = /^(Active|In stock|Paid|Received)$/.test(value) ? "bg-emerald-400/15 text-emerald-300"
    : /^(Pending|Low stock)$/.test(value) ? "bg-amber-400/15 text-amber-300"
    : /^(Out of stock|Cancelled)$/.test(value) ? "bg-rose-400/15 text-rose-300" : "bg-white/10 text-slate-300";
  return <span className={`whitespace-nowrap rounded px-2 py-1 text-xs font-medium ${tone}`}>{value}</span>;
}

export function Chart({ data }: { data: { month: string; sales: number; expenses: number }[] }) {
  const max = Math.max(...data.flatMap((d) => [d.sales, d.expenses]));
  return (
    <figure className={panel}>
      <figcaption className="mb-4 flex flex-wrap justify-between gap-2 text-sm">
        <strong>Sales and expenses (Rs thousands)</strong>
        <span className="text-slate-400"><b className="text-indigo-400">■</b> Sales <b className="ml-2 text-amber-500">■</b> Expenses</span>
      </figcaption>
      <div className="flex h-56 items-end gap-3">
        {data.map((d) => (
          <div key={d.month} className="flex h-full flex-1 flex-col items-center gap-2 text-xs text-slate-400">
            <div className="flex w-full flex-1 items-end justify-center gap-1">
              <div title={`Sales ${d.sales}`} className="w-1/3 rounded-t bg-indigo-400" style={{ height: `${(d.sales / max) * 100}%` }} />
              <div title={`Expenses ${d.expenses}`} className="w-1/3 rounded-t bg-amber-400" style={{ height: `${(d.expenses / max) * 100}%` }} />
            </div>
            {d.month}
          </div>
        ))}
      </div>
    </figure>
  );
}
