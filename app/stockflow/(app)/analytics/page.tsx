import { Suspense } from "react";
import Link from "next/link";
import { Boxes, Package, ShoppingCart, ArrowDownLeft, ArrowUpRight, CircleAlert, BarChart3 } from "lucide-react";
import prisma from "@/lib/prisma";
import { requireViewer } from "@/lib/stockflow/authorization";
import { inventorySummary, stockPeriod, stockStatus } from "@/lib/stockflow/inventory-analytics";
import { Badge,Title,panel } from "@/components/stockflow/ui";
const fmt=(n:number)=>n.toLocaleString("en-LK");
const pct=(n:number,max:number)=>max>0?Math.max(0,Math.min(100,n/max*100)):0;
const date=new Intl.DateTimeFormat("en-LK",{dateStyle:"medium",timeZone:"Asia/Colombo"});
async function Content({searchParams}:{searchParams:Promise<{days?:string|string[]}>}){
  const user=await requireViewer();
  const params=await searchParams;
  const days=params.days==="7"?7:params.days==="90"?90:30;
  const period=stockPeriod(Date.now(),days);
  const [products,sales,movements]=await Promise.all([
    prisma.product.findMany({select:{id:true,name:true,sku:true,stockQuantity:true,reorderLevel:true,isActive:true,category:{select:{name:true}},supplier:{select:{name:true}}}}),
    prisma.saleItem.groupBy({by:["productId"],where:{sale:{createdAt:{gte:period.start,lt:period.end}}},_sum:{quantity:true}}),
    prisma.stockMovement.groupBy({by:["type"],where:{createdAt:{gte:period.start,lt:period.end}},_sum:{quantity:true}}),
  ]);
  const data=inventorySummary(products.map(p=>({...p,category:p.category.name,supplier:p.supplier?.name??"No supplier assigned"})),sales.map(s=>({productId:s.productId,quantity:s._sum.quantity??0})),movements.map(m=>({type:m.type,quantity:m._sum.quantity??0})));
  const metrics=[
    {label:"Active products",value:data.activeCount,note:"Current inventory",Icon:Package,tone:"text-indigo-300"},
    {label:"Stock on hand",value:data.totalUnits,note:"Current units available",Icon:Boxes,tone:"text-teal-300"},
    {label:"Units sold",value:data.unitsSold,note:`Completed sales · ${days} days`,Icon:ShoppingCart,tone:"text-purple-300"},
    {label:"Stock alerts",value:data.alerts.length,note:`${data.outCount} out of stock · ${data.lowCount} low stock`,Icon:CircleAlert,tone:"text-amber-300"},
  ];
  const maxMovement=Math.max(data.inbound,data.outbound);
  const maxSold=data.bestSellers[0]?.quantity??0;
  const statuses=[{label:"Healthy",value:data.healthyCount,color:"bg-emerald-400"},{label:"Low stock",value:data.lowCount,color:"bg-amber-400"},{label:"Out of stock",value:data.outCount,color:"bg-rose-400"}];
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3"><div><Title>Inventory analytics</Title><p className="mt-1 text-sm text-slate-400">Identify demand, stock health and products that may need attention.</p></div><div className="flex rounded-xl border border-white/10 bg-white/5 p-1">{[7,30,90].map(n=><Link key={n} href={`/stockflow/analytics?days=${n}`} aria-current={days===n?"page":undefined} className={`rounded-lg px-3 py-1.5 text-sm ${days===n?"bg-indigo-500/25 text-white":"text-slate-400 hover:bg-white/10"}`}>{n} days</Link>)}</div></div>
    <p className="text-xs text-slate-400">{date.format(period.start)} – {date.format(new Date(period.end.getTime()-1))} · Colombo calendar days · Stock snapshot is current</p>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(({label,value,note,Icon,tone})=><div key={label} className={panel}><div className="flex justify-between gap-2"><p className="text-sm text-slate-400">{label}</p><Icon className={tone} size={19}/></div><p className={`my-2 text-3xl font-semibold tabular-nums ${tone}`}>{fmt(value)}</p><p className="text-xs text-slate-400">{note}</p></div>)}</div>
    <div className="grid gap-4 xl:grid-cols-3">
      <section className={`${panel} xl:col-span-2`}><h2 className="font-semibold">Best sellers</h2><p className="mt-1 text-xs text-slate-400">Completed sales ranked by units sold in the selected period.</p>
        {data.bestSellers.length===0?<div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-white/10 p-8 text-sm text-slate-400 mt-4"><BarChart3 size={26}/>No products sold in this period.</div>:<div className="mt-5 space-y-4">{data.bestSellers.slice(0,8).map(({product,quantity},i)=><div key={product.id} className="grid items-center gap-2 sm:grid-cols-[minmax(150px,2fr)_minmax(80px,3fr)_70px]"><div className="min-w-0"><p className="truncate text-sm font-medium">{i+1}. {product.name}{!product.isActive?" (archived)":""}</p><p className="text-xs text-slate-400">{product.sku}</p></div><div className="h-3 rounded bg-white/10"><div className="h-3 rounded bg-gradient-to-r from-indigo-500 to-purple-400" style={{width:`${pct(quantity,maxSold)}%`}}/></div><span className="text-right text-sm tabular-nums">{fmt(quantity)} sold</span></div>)}</div>}
      </section>
      <section className={panel}><div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Stock health</h2><Link href="/stockflow/notifications" className="text-xs text-indigo-300 hover:underline">View alerts</Link></div><p className="mt-1 text-xs text-slate-400">Current active products</p><div className="mt-6 flex h-5 overflow-hidden rounded-full bg-white/10">{statuses.map(s=><div key={s.label} title={`${s.label}: ${s.value}`} className={s.color} style={{width:`${pct(s.value,data.activeCount)}%`}}/>)}</div><div className="mt-5 space-y-4">{statuses.map(s=><div key={s.label} className="flex items-center gap-3 text-sm"><span className={`h-3 w-3 rounded-full ${s.color}`}/><span className="flex-1 text-slate-300">{s.label}</span><strong className="tabular-nums">{fmt(s.value)}</strong></div>)}</div></section>
    </div>
    <div className="grid gap-4 xl:grid-cols-2">
      <section className={panel}><div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Stock movement</h2>{user.role!=="DEMO"&&<Link href="/stockflow/movements" className="inline-flex items-center gap-1 text-xs text-indigo-300 hover:underline">History<ArrowUpRight size={13}/></Link>}</div><p className="mt-1 text-xs text-slate-400">All recorded stock in/out movements · {days} days</p><div className="mt-5 space-y-6">{[{label:"Stock in",amount:data.inbound,Icon:ArrowDownLeft,tone:"text-teal-300",bar:"bg-teal-400"},{label:"Stock out",amount:data.outbound,Icon:ArrowUpRight,tone:"text-amber-300",bar:"bg-amber-400"}].map(({label,amount,Icon,tone,bar})=><div key={label}><div className="mb-2 flex items-center gap-2 text-sm"><Icon size={17} className={tone}/>{label}<span className={`ml-auto font-semibold tabular-nums ${tone}`}>{fmt(amount)} units</span></div><div className="h-3 rounded bg-white/10"><div className={`h-3 rounded ${bar}`} style={{width:`${pct(amount,maxMovement)}%`}}/></div></div>)}</div></section>
      <section className={panel}><h2 className="font-semibold">Inventory by category</h2><p className="mt-1 text-xs text-slate-400">Active product counts and available units now</p>{data.categories.length===0?<p className="mt-5 text-sm text-slate-400">No products yet.</p>:<div className="mt-4 max-h-72 space-y-4 overflow-y-auto">{data.categories.map(c=><div key={c.name}><div className="mb-1.5 flex items-center justify-between gap-2 text-sm"><span>{c.name}</span><span className="text-slate-300 tabular-nums">{fmt(c.units)} units</span></div><div className="h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-indigo-400" style={{width:`${pct(c.units,data.totalUnits)}%`}}/></div><p className="mt-1 text-xs text-slate-400">{c.products} products · {c.alerts} alerts</p></div>)}</div>}</section>
    </div>
    <section className={panel}><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold">Stock with no recorded sales</h2><p className="mt-1 text-xs text-slate-400">Active products with stock on hand and no completed sales in the last {days} days.</p></div><span className="rounded-full bg-amber-400/15 px-3 py-1 text-xs text-amber-300">{data.unsold.length} products</span></div>
      {data.unsold.length===0?<p className="py-4 text-sm text-slate-400">No unsold stocked products in this period.</p>:<div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-slate-400"><tr>{["Product","SKU","Category","Stock on hand","Status"].map(h=><th key={h} className="whitespace-nowrap py-2 pr-4 font-medium">{h}</th>)}</tr></thead><tbody className="divide-y divide-white/10">{data.unsold.slice(0,20).map(p=><tr key={p.id}><td className="py-3 pr-4">{p.name}</td><td className="py-3 pr-4">{p.sku}</td><td className="py-3 pr-4">{p.category}</td><td className="py-3 pr-4 tabular-nums">{fmt(p.stockQuantity)}</td><td className="py-3 pr-4"><Badge value={stockStatus(p)}/></td></tr>)}</tbody></table></div>}
      <p className="mt-3 text-xs text-slate-400">Up to 20 products shown, ranked by current stock. A product may be newly added; this report does not automatically classify it as obsolete or archive it.</p>
    </section>
  </>;
}
export default function Page({searchParams}:{searchParams:Promise<{days?:string|string[]}>}){return <Suspense fallback={<p className="text-sm text-slate-400">Loading inventory analytics…</p>}><Content searchParams={searchParams}/></Suspense>;}
