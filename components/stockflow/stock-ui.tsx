"use client";

import { useActionState, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Plus, Search, Package, CircleAlert, Boxes } from "lucide-react";
import { recordStock } from "@/lib/stockflow/stock-actions";
import { Title, Badge, button, input, panel } from "./ui";
import Link from "next/link";

export type StockProduct = { id: string; sku: string; name: string; category: string; stockQuantity: number; reorderLevel: number };
type Movement = { id: string; date: string; product: string; sku: string; type: "STOCK_IN" | "STOCK_OUT"; quantity: number; reason: string; user: string };

function StockForm({ products, selected, onClose }: { products: StockProduct[]; selected?: string; onClose: () => void }) {
  const [state, action, pending] = useActionState(recordStock, { message: "", success: false });
  const [productId, setProductId] = useState(selected ?? "");
  const [type, setType] = useState("STOCK_IN");
  const current = products.find((p) => p.id === productId);
  return (
    <form action={action} className={`${panel} space-y-4`}>
      <div className="flex items-center justify-between"><h2 className="text-lg font-semibold text-slate-100">Record stock movement</h2><button type="button" onClick={onClose} className="text-sm text-slate-400 hover:text-slate-100">Close</button></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <label className="space-y-1 text-sm font-medium">Product<select required className={input} name="productId" value={productId} onChange={(e) => setProductId(e.target.value)}><option value="">Select product</option>{products.map((p) => <option value={p.id} key={p.id}>{p.name} · {p.sku}</option>)}</select></label>
        <label className="space-y-1 text-sm font-medium">Movement type<select required className={input} name="type" value={type} onChange={(e) => setType(e.target.value)}><option value="STOCK_IN">Stock in</option><option value="STOCK_OUT">Stock out</option></select></label>
        <label className="space-y-1 text-sm font-medium">Quantity<input required type="number" min={1} max={type === "STOCK_OUT" && current ? current.stockQuantity : 2147483647} step="1" name="quantity" className={input} /></label>
        <label className="space-y-1 text-sm font-medium">Reason<input required minLength={2} maxLength={250} name="reason" placeholder="e.g. Opening inventory" className={input} /></label>
      </div>
      {current && <p className="text-sm text-slate-400">Available stock: <strong className="text-slate-100">{current.stockQuantity.toLocaleString()} units</strong></p>}
      {state.message && <p role="status" className={`rounded-lg p-3 text-sm ${state.success ? "bg-emerald-400/15 text-emerald-300" : "bg-rose-400/15 text-rose-300"}`}>{state.message}</p>}
      <button disabled={pending || !products.length} className={`${button} disabled:opacity-50`}>{pending ? "Recording…" : "Record movement"}</button>
    </form>
  );
}
const statusOf = (p: StockProduct) => p.stockQuantity === 0 ? "Out of stock" : p.stockQuantity <= p.reorderLevel ? "Low stock" : "In stock";

export function InventoryView({ products, canRecord }: { products: StockProduct[]; canRecord: boolean }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const shown = products.filter((p) => [p.sku, p.name, p.category].join(" ").toLowerCase().includes(query.toLowerCase()) && (!status || statusOf(p) === status));
  const total = products.reduce((sum, p) => sum + p.stockQuantity, 0);
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><Title>Inventory</Title><p className="mt-1 text-sm text-slate-400">Track available stock and reorder levels.</p></div>
      {canRecord && <div className="flex flex-wrap gap-2"><Link href="/stockflow/movements" className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-slate-300">View history</Link><button disabled={!products.length} className={`${button} disabled:opacity-50`} onClick={() => setEditing("")}><Plus size={17}/>Record movement</button></div>}
    </div>
    <div className="grid gap-4 sm:grid-cols-3">
      {[{label:"Active products",value:products.length,Icon:Package},{label:"Stock on hand",value:total,Icon:Boxes},{label:"At or below reorder level",value:products.filter(p=>p.stockQuantity<=p.reorderLevel).length,Icon:CircleAlert}].map(({label,value,Icon})=><div key={label} className={panel}><div className="flex items-center justify-between text-slate-400 text-sm">{label}<Icon size={20} className="text-indigo-300"/></div><p className="mt-2 text-2xl font-semibold text-slate-100">{value.toLocaleString()}</p></div>)}
    </div>
    {canRecord && editing !== null && <StockForm key={editing} products={products} selected={editing} onClose={() => setEditing(null)} />}
    <div className="rounded-2xl border border-white/10 bg-white/5">
      <div className="flex flex-col gap-3 border-b border-white/10 p-4 sm:flex-row">
        <div className="relative flex-1"><Search size={17} className="absolute left-3 top-3 text-slate-400"/><input aria-label="Search inventory" className={`${input} pl-9`} placeholder="Search products…" value={query} onChange={(e)=>setQuery(e.target.value)}/></div>
        <select aria-label="Stock status" className={`${input} sm:w-48`} value={status} onChange={(e)=>setStatus(e.target.value)}><option value="">All statuses</option>{["In stock","Low stock","Out of stock"].map(s=><option key={s}>{s}</option>)}</select>
      </div>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm">
        <thead className="bg-white/5 text-slate-400"><tr>{["SKU","Product","Category","On hand","Reorder level","Status",...(canRecord?["Action"]:[])].map(h=><th key={h} className="whitespace-nowrap px-4 py-3 font-medium">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-white/10">{shown.map(p=><tr key={p.id} className="hover:bg-white/5">
          <td className="px-4 py-3 font-mono text-xs">{p.sku}</td><td className="px-4 py-3 font-medium">{p.name}</td><td className="px-4 py-3">{p.category}</td><td className="px-4 py-3 tabular-nums">{p.stockQuantity}</td><td className="px-4 py-3 tabular-nums">{p.reorderLevel}</td><td className="px-4 py-3"><Badge value={statusOf(p)}/></td>{canRecord&&<td className="px-4 py-3"><button onClick={()=>setEditing(p.id)} className="whitespace-nowrap font-medium text-indigo-300 hover:underline">Adjust stock</button></td>}
        </tr>)}</tbody>
      </table></div>
      <p className="border-t border-white/10 p-4 text-sm text-slate-400">{shown.length ? `${shown.length} products` : products.length ? "No matches." : "No active products yet. Create a product first."}</p>
    </div>
  </>;
}

export function MovementsView({ products, movements }: { products: StockProduct[]; movements: Movement[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [adding, setAdding] = useState(false);
  const shown = movements.filter(m=>[m.product,m.sku,m.reason,m.user].join(" ").toLowerCase().includes(query.toLowerCase())&&(!filter||m.type===filter));
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><Title>Stock movements</Title><p className="mt-1 text-sm text-slate-400">Read-only history of inventory changes. Latest 200 entries.</p></div>
      <button disabled={!products.length} onClick={()=>setAdding(!adding)} className={`${button} disabled:opacity-50`}><Plus size={17}/>Record movement</button>
    </div>
    {adding && <StockForm products={products} onClose={()=>setAdding(false)}/>}
    <div className="rounded-2xl border border-white/10 bg-white/5">
      <div className="flex flex-col gap-3 border-b border-white/10 p-4 sm:flex-row">
        <div className="relative flex-1"><Search size={17} className="absolute left-3 top-3 text-slate-400"/><input aria-label="Search movements" className={`${input} pl-9`} value={query} placeholder="Search history…" onChange={e=>setQuery(e.target.value)}/></div>
        <select aria-label="Movement type" className={`${input} sm:w-48`} value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All movements</option><option value="STOCK_IN">Stock in</option><option value="STOCK_OUT">Stock out</option></select>
      </div>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm">
        <thead className="bg-white/5 text-slate-400"><tr>{["Date and time","Product","Type","Quantity","Reason","Recorded by"].map(h=><th key={h} className="whitespace-nowrap px-4 py-3 font-medium">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-white/10">{shown.map(m=><tr key={m.id} className="hover:bg-white/5"><td className="whitespace-nowrap px-4 py-3 text-slate-400">{m.date}</td><td className="whitespace-nowrap px-4 py-3"><p className="font-medium">{m.product}</p><p className="text-xs text-slate-400">{m.sku}</p></td><td className="px-4 py-3"><span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${m.type==="STOCK_IN"?"bg-emerald-400/15 text-emerald-300":"bg-amber-400/15 text-amber-300"}`}>{m.type==="STOCK_IN"?<ArrowDownLeft size={14}/>:<ArrowUpRight size={14}/>} {m.type==="STOCK_IN"?"Stock in":"Stock out"}</span></td><td className="px-4 py-3 font-medium tabular-nums">{m.type==="STOCK_IN"?"+":"−"}{m.quantity}</td><td className="px-4 py-3">{m.reason}</td><td className="whitespace-nowrap px-4 py-3">{m.user}</td></tr>)}</tbody>
      </table></div>
      <p className="border-t border-white/10 p-4 text-sm text-slate-400">{shown.length ? `${shown.length} movements` : "No matching movements."}</p>
    </div>
  </>;
}
