import { Suspense } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { Badge, Title, button, panel } from "@/components/stockflow/ui";
import prisma from "@/lib/prisma";
import { formatMoney } from "@/lib/stockflow/commerce-money";
import { requireViewer } from "@/lib/stockflow/authorization";

const dayMs = 86400000;
const colomboOffset = 330 * 60 * 1000;
const money = new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR" });
const date = new Intl.DateTimeFormat("en-LK", { dateStyle: "medium", timeZone: "Asia/Colombo" });
const dayLabel = new Intl.DateTimeFormat("en-LK", { weekday: "short", timeZone: "Asia/Colombo" });

async function Content() {
  const user = await requireViewer();
  const now = Date.now();
  // Sri Lanka currently uses UTC+05:30. Bucket by the start of the local calendar day.
  const start = Math.floor((now + colomboOffset) / dayMs) * dayMs - colomboOffset - 6 * dayMs;
  const [products, supplierCount, recent, weekMovements, sales] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true }, orderBy: { name: "asc" },
      select: { id: true, name: true, sku: true, costPrice: true, stockQuantity: true, reorderLevel: true, category: { select: { name: true } } },
    }),
    prisma.supplier.count({ where: { isActive: true } }),
    prisma.stockMovement.findMany({
      take: 5, orderBy: { createdAt: "desc" },
      select: { id: true, type: true, quantity: true, createdAt: true, product: { select: { name: true, sku: true } } },
    }),
    prisma.stockMovement.findMany({
      where: { createdAt: { gte: new Date(start), lte: new Date(now) } },
      select: { createdAt: true, quantity: true },
    }),
    prisma.sale.aggregate({ _sum: { total: true }, _count: { _all: true } }),
  ]);
  const totalUnits = products.reduce((sum, p) => sum + p.stockQuantity, 0);
  const stockValue = products.reduce((sum, p) => sum + Number(p.costPrice) * p.stockQuantity, 0);
  const alerts = products.filter(p => p.stockQuantity <= p.reorderLevel || p.stockQuantity === 0).sort((a, b) => a.stockQuantity - b.stockQuantity);
  const outOfStock = products.filter(p => p.stockQuantity === 0).length;
  const stats = [
    ["Active products", products.length.toLocaleString(), `${supplierCount} active suppliers`, "text-teal-300"],
    ["Stock value", money.format(stockValue), `${totalUnits.toLocaleString()} units on hand`, "text-indigo-300"],
    ["Sales revenue", formatMoney(sales._sum.total?.toFixed(2) ?? "0.00"), `${sales._count._all} completed sales`, "text-fuchsia-300"],
    ["Low / out of stock", alerts.length.toLocaleString(), `${outOfStock} out of stock`, "text-amber-300"],
  ];
  const daily = Array.from({ length: 7 }, (_, i) => ({ label: dayLabel.format(start + i * dayMs), units: 0 }));
  for (const m of weekMovements) {
    const i = Math.floor((m.createdAt.getTime() - start) / dayMs);
    if (i >= 0 && i < daily.length) daily[i].units += m.quantity;
  }
  const max = Math.max(1, ...daily.map(d => d.units));
  const points = daily.map((d, i) => ({ x: 8 + i / 6 * 624, y: 210 - d.units / max * 190 }));
  const line = points.map(p => `${p.x},${p.y}`).join(" L");
  const weekTotal = daily.reduce((sum, d) => sum + d.units, 0);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Title>Overview</Title>
        <Link href="/stockflow/inventory" className={button}>{user.role === "DEMO" ? "View inventory" : "Record stock movement"}</Link>
      </div>
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([label, value, note, tone]) => (
          <div key={label} className={`${panel} min-w-0`}>
            <dt className="text-sm text-slate-400">{label}</dt>
            <dd className="my-1 break-words text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{value}</dd>
            <dd className={`text-xs ${tone}`}>{note}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-4 xl:grid-cols-3">
        <section className={`${panel} xl:col-span-2`}>
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div><h2 className="font-semibold">Stock activity</h2><p className="mt-1 text-xs text-slate-400">Units moved in or out · last 7 days</p></div>
            <div className="text-right"><p className="text-2xl font-semibold tabular-nums text-indigo-200">{weekTotal.toLocaleString()}</p><p className="text-xs text-slate-400">Total units moved</p></div>
          </div>
          {weekTotal ? (
            <svg viewBox="0 0 640 220" preserveAspectRatio="none" className="h-56 w-full" role="img" aria-label={daily.map(d => `${d.label}: ${d.units} units moved`).join(", ")}>
              <defs><linearGradient id="stock-fill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#818cf8" stopOpacity=".45"/><stop offset="1" stopColor="#818cf8" stopOpacity="0"/></linearGradient></defs>
              {[20, 67.5, 115, 162.5, 210].map(y => <line key={y} x1="8" x2="632" y1={y} y2={y} stroke="white" strokeOpacity=".08" vectorEffect="non-scaling-stroke"/>)}
              <path d={`M${line} V210 H8 Z`} fill="url(#stock-fill)"/>
              <path d={`M${line}`} fill="none" stroke="#a5b4fc" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
              {points.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="4" fill="#a5b4fc"><title>{`${daily[i].label}: ${daily[i].units} units`}</title></circle>)}
            </svg>
          ) : <div className="grid h-56 place-items-center rounded-xl border border-dashed border-white/10 text-center text-sm text-slate-400">No stock movements in the last 7 days.</div>}
          <div className="mt-2 flex justify-between text-xs text-slate-400">{daily.map(d => <span key={d.label}>{d.label}</span>)}</div>
        </section>
        <section className={panel}>
          <div className="mb-4 flex items-center justify-between gap-2"><h2 className="font-semibold">Reorder soon</h2><Link href="/stockflow/inventory" className="text-xs text-indigo-300 hover:underline">View inventory</Link></div>
          {alerts.length === 0 ? <p className="text-sm text-slate-400">No products currently need reordering.</p> : alerts.slice(0, 5).map(p => (
            <div key={p.id} className="mb-5 text-sm">
              <div className="mb-2 flex justify-between gap-3"><span className="truncate">{p.name}</span><span className="shrink-0 text-slate-400">{p.stockQuantity} / {p.reorderLevel}</span></div>
              <div className="h-1.5 rounded bg-white/10"><div className="h-1.5 rounded bg-gradient-to-r from-pink-400 to-amber-300" style={{ width: `${p.reorderLevel > 0 ? Math.min(100, p.stockQuantity / p.reorderLevel * 100) : 0}%` }}/></div>
              {p.stockQuantity === 0 && <p className="mt-1 text-xs text-rose-300">Out of stock</p>}
            </div>
          ))}
        </section>
      </div>
      <section className={panel}>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Products</h2><Link href="/stockflow/products" className="text-sm text-indigo-300 hover:underline">View all</Link></div>
        {products.length === 0 ? <p className="py-5 text-sm text-slate-400">No products yet. Create a category, then add your first product.</p> : <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-slate-400"><tr>{["SKU", "Name", "Category", "Cost price", "On hand", "Status"].map(c => <th key={c} className="whitespace-nowrap py-2 pr-4 font-medium">{c}</th>)}</tr></thead>
            <tbody className="divide-y divide-white/10">{products.slice(0, 6).map(p => (
              <tr key={p.id}><td className="whitespace-nowrap py-3 pr-4">{p.sku}</td><td className="whitespace-nowrap py-3 pr-4">{p.name}</td><td className="whitespace-nowrap py-3 pr-4">{p.category.name}</td><td className="whitespace-nowrap py-3 pr-4">{money.format(Number(p.costPrice))}</td><td className="whitespace-nowrap py-3 pr-4 tabular-nums">{p.stockQuantity}</td><td className="py-3"><Badge value={p.stockQuantity === 0 ? "Out of stock" : p.stockQuantity <= p.reorderLevel ? "Low stock" : "In stock"}/></td></tr>
            ))}</tbody>
          </table>
        </div>}
      </section>
      <section className={panel}>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Recent stock movements</h2>{user.role !== "DEMO" && <Link href="/stockflow/movements" className="text-sm text-indigo-300 hover:underline">View history</Link>}</div>
        {recent.length === 0 ? <p className="py-3 text-sm text-slate-400">No stock movements yet.</p> : <ul className="divide-y divide-white/10">{recent.map(m => {
          const incoming = m.type === "STOCK_IN"; const Icon = incoming ? ArrowDownLeft : ArrowUpRight;
          return <li key={m.id} className="flex items-center gap-3 py-3"><span className={`rounded-lg p-2 ${incoming ? "bg-emerald-400/15 text-emerald-300" : "bg-amber-400/15 text-amber-300"}`}><Icon size={18}/></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{m.product.name}</p><p className="text-xs text-slate-400">{m.product.sku} · {date.format(m.createdAt)}</p></div><span className="font-semibold tabular-nums">{incoming ? "+" : "−"}{m.quantity}</span></li>;
        })}</ul>}
      </section>
    </>
  );
}

export default function Dashboard() {
  return <Suspense fallback={<p className="text-sm text-slate-400">Loading overview…</p>}><Content /></Suspense>;
}
