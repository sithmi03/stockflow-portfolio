import { Suspense } from "react";
import Link from "next/link";
import { Bell, CircleAlert, CircleCheck, Truck, ArrowUpRight } from "lucide-react";
import prisma from "@/lib/prisma";
import { requireViewer } from "@/lib/stockflow/authorization";
import { alertFilter } from "@/lib/stockflow/alert-query";
import { stockAlerts, stockStatus } from "@/lib/stockflow/inventory-analytics";
import { Badge,Title,panel,button } from "@/components/stockflow/ui";

async function Content(){
  const user=await requireViewer();
  const products=await prisma.product.findMany({where:alertFilter(),select:{id:true,name:true,sku:true,stockQuantity:true,reorderLevel:true,isActive:true,category:{select:{name:true}},supplier:{select:{name:true,isActive:true}}}});
  const alerts=stockAlerts(products.map(p=>({...p,category:p.category.name,supplier:p.supplier?(p.supplier.isActive?p.supplier.name:p.supplier.name+" (archived)"):"No supplier assigned"})));
  const out=alerts.filter(p=>p.stockQuantity<=0).length;
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3"><div><Title>Notifications</Title><p className="mt-1 text-sm text-slate-400">Live stock alerts that clear automatically when inventory is replenished.</p></div>{user.role==="ADMIN"?<Link href="/stockflow/purchase-orders" className={button}><Truck size={17}/>Purchase orders</Link>:<Link href="/stockflow/inventory" className={button}>View inventory</Link>}</div>
    <div className="grid gap-4 sm:grid-cols-3">
      {[
        {label:"Active alerts",amount:alerts.length,Icon:Bell,tone:"bg-indigo-500/20 text-indigo-300"},
        {label:"Out of stock",amount:out,Icon:CircleAlert,tone:"bg-rose-500/20 text-rose-300"},
        {label:"Low stock",amount:alerts.length-out,Icon:CircleAlert,tone:"bg-amber-400/15 text-amber-300"}
      ].map(({label,amount,Icon,tone})=><div key={label} className={panel}><div className="flex items-center justify-between gap-3"><p className="text-sm text-slate-400">{label}</p><div className={`rounded-xl p-2 ${tone}`}><Icon size={19}/></div></div><p className="mt-2 text-3xl font-semibold tabular-nums">{amount}</p></div>)}
    </div>
    <section className={panel}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold">Products needing attention</h2><p className="mt-1 text-xs text-slate-400">Active products whose current stock is at or below their reorder level.</p></div><Link href="/stockflow/inventory" className="inline-flex items-center gap-1 text-sm text-indigo-300 hover:underline">Inventory<ArrowUpRight size={15}/></Link></div>
      {alerts.length===0?<div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-white/10 py-10 text-center"><CircleCheck className="text-teal-300" size={36}/><p className="font-medium">No stock alerts</p><p className="text-sm text-slate-400">All active products are above their reorder thresholds, or no products have been added.</p></div>:<div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-slate-400"><tr>{["Product","Supplier","Status","Available","Reorder level","Stock gap"].map(h=><th key={h} className="whitespace-nowrap py-3 pr-4 font-medium">{h}</th>)}</tr></thead><tbody className="divide-y divide-white/10">{alerts.map(p=><tr key={p.id}><td className="py-3 pr-4"><div className="font-medium">{p.name}</div><div className="mt-1 text-xs text-slate-400">{p.sku} · {p.category}</div></td><td className="py-3 pr-4 text-slate-300">{p.supplier}</td><td className="whitespace-nowrap py-3 pr-4"><Badge value={stockStatus(p)}/></td><td className="py-3 pr-4 tabular-nums">{p.stockQuantity}</td><td className="py-3 pr-4 tabular-nums">{p.reorderLevel}</td><td className="py-3 pr-4 tabular-nums text-amber-300">{Math.max(0,p.reorderLevel-p.stockQuantity)}</td></tr>)}</tbody></table></div>}
      <p className="mt-4 text-xs text-slate-400">Stock gap is the number of units missing to reach the reorder level, not a purchasing forecast. At the threshold itself, the alert still remains active.</p>
    </section>
    <div className="rounded-xl border border-indigo-400/20 bg-indigo-400/10 p-4 text-sm text-indigo-200"><p className="font-medium">How alerts work</p><p className="mt-1">The notification badge refreshes on navigation, when the window gains focus, and approximately every 30 seconds while StockFlow is visible. These are current in-app alerts, not emails or saved read/unread messages.</p></div>
  </>;
}
export default function Page(){return <Suspense fallback={<p className="text-sm text-slate-400">Loading notifications…</p>}><Content/></Suspense>;}
