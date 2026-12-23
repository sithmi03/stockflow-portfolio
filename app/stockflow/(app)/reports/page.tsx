import { Suspense } from "react";
import Link from "next/link";
import { Wallet, TrendingUp, BarChart3, CircleDollarSign, ArrowUpRight } from "lucide-react";
import prisma from "@/lib/prisma";
import { requireReportViewer } from "@/lib/stockflow/authorization";
import { buildFinanceReport, currency, centsToDecimal, decimalToCents, expenseLabels, reportWindow } from "@/lib/stockflow/finance";
import FinanceExport from "@/components/stockflow/finance-export";
import {Title,panel} from "@/components/stockflow/ui";
const zero=BigInt(0);
const percent=(value:bigint,max:bigint)=>max>zero?Number(value*BigInt(10000)/max)/100:0;
async function Content({searchParams}:{searchParams:Promise<{months?:string|string[]}>}){
  const user=await requireReportViewer();
  const params=await searchParams;
  const months=params.months==="3"?3:params.months==="12"?12:6;
  const range=reportWindow(Date.now(),months);
  const [sales,expenses]=await Promise.all([
    prisma.sale.findMany({where:{createdAt:{gte:range.saleStart,lt:range.saleEnd}},select:{createdAt:true,total:true,items:{select:{unitCost:true,quantity:true}}}}),
    prisma.expense.findMany({where:{voidedAt:null,occurredOn:{gte:range.expenseStart,lt:range.expenseEnd}},select:{occurredOn:true,amount:true,category:true}}),
  ]);
  const {rows,total,categories}=buildFinanceReport(range.buckets,sales.map(s=>({createdAt:s.createdAt,total:s.total.toFixed(2),items:s.items.map(i=>({unitCost:i.unitCost.toFixed(2),quantity:i.quantity}))})),expenses.map(e=>({occurredOn:e.occurredOn,amount:e.amount.toFixed(2),category:e.category})));
  const metrics=[
    {label:"Sales revenue",amount:total.revenue,note:`${total.sales} completed sales`,tone:"text-indigo-300",Icon:Wallet},
    {label:"Gross profit",amount:total.gross,note:`Cost of goods: ${currency(total.cogs)}`,tone:"text-teal-300",Icon:TrendingUp},
    {label:"Operating expenses",amount:total.expenses,note:"Recorded expenses in period",tone:"text-amber-300",Icon:CircleDollarSign},
    {label:"Estimated operating profit",amount:total.net,note:"Gross profit less operating expenses",tone:decimalToCents(total.net)<zero?"text-rose-300":"text-emerald-300",Icon:BarChart3},
  ];
  const bars=rows.map(r=>({key:r.key,label:r.label,revenue:decimalToCents(r.revenue),costs:decimalToCents(r.cogs)+decimalToCents(r.expenses)}));
  const max=bars.reduce((m,b)=>b.revenue>m?(b.costs>b.revenue?b.costs:b.revenue):b.costs>m?b.costs:m,zero);
  const expenseTotal=decimalToCents(total.expenses);
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3"><div><Title>Reports</Title><p className="mt-1 text-sm text-slate-400">Financial performance from completed sales and recorded operating expenses.</p></div><div className="flex flex-wrap items-center gap-2"><div className="flex rounded-xl border border-white/10 bg-white/5 p-1">{[3,6,12].map(n=><Link key={n} href={`/stockflow/reports?months=${n}`} aria-current={months===n?"page":undefined} className={`rounded-lg px-3 py-1.5 text-sm ${months===n?"bg-indigo-500/25 text-white":"text-slate-400 hover:bg-white/10"}`}>{n} mo</Link>)}</div><FinanceExport rows={rows} total={total} period={String(months)}/></div></div>
    <p className="text-xs text-slate-400">{range.buckets[0].label} – {range.buckets[range.buckets.length-1].label} · LKR · Current month to date</p>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map(({label,amount,note,tone,Icon})=><section key={label} className={`${panel} min-w-0`}><div className="flex items-center justify-between gap-2"><p className="text-sm text-slate-400">{label}</p><Icon size={19} className={tone}/></div><p className={`my-2 break-words text-2xl font-semibold tracking-tight tabular-nums ${tone}`}>{currency(amount)}</p><p className="text-xs text-slate-400">{note}</p></section>)}
    </div>
    <div className="grid gap-4 xl:grid-cols-3">
      <section className={`${panel} xl:col-span-2`}>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-semibold">Monthly sales and costs</h2><p className="mt-1 text-xs text-slate-400">Revenue compared with product cost plus operating expenses</p></div><div className="flex flex-wrap gap-3 text-xs text-slate-300"><span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-indigo-400"/>Revenue</span><span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-amber-400"/>Total costs</span></div></div>
        {max===zero?<div className="grid h-52 place-items-center rounded-xl border border-dashed border-white/10 text-sm text-slate-400">No completed sales or expenses in this period.</div>:
        <div className="overflow-x-auto"><div className="min-w-[360px]"><div className="flex justify-between text-xs text-slate-400"><span>{currency(centsToDecimal(max))}</span><span>Monthly totals</span></div><div className="mt-3 flex h-48 items-end justify-around gap-2 border-b border-white/15">{bars.map(b=><div key={b.key} className="flex h-full flex-1 items-end justify-center gap-1"><div className="w-2/5 max-w-8 rounded-t bg-indigo-400" style={{height:`${percent(b.revenue,max)}%`}} title={`${b.label}: revenue ${currency(centsToDecimal(b.revenue))}`}/><div className="w-2/5 max-w-8 rounded-t bg-amber-400" style={{height:`${percent(b.costs,max)}%`}} title={`${b.label}: costs ${currency(centsToDecimal(b.costs))}`}/></div>)}</div><div className="mt-2 flex justify-around gap-2 text-center text-[10px] text-slate-400">{bars.map(b=><span key={b.key} className="flex-1">{b.label}</span>)}</div></div></div>}
      </section>
      <section className={panel}><div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Expenses by category</h2>{user.role!=="DEMO"&&<Link href="/stockflow/expenses" className="inline-flex items-center gap-1 text-xs text-indigo-300 hover:underline">View<ArrowUpRight size={14}/></Link>}</div>
        {categories.length===0?<p className="mt-4 text-sm text-slate-400">No operating expenses recorded for this period.</p>:<div className="mt-5 space-y-4">{categories.map(c=><div key={c.category}><div className="mb-1.5 flex justify-between gap-2 text-sm"><span>{expenseLabels[c.category]}</span><span className="text-slate-300 tabular-nums">{currency(c.amount)}</span></div><div className="h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-gradient-to-r from-indigo-500 to-purple-400" style={{width:`${percent(decimalToCents(c.amount),expenseTotal)}%`}}/></div></div>)}</div>}
      </section>
    </div>
    <section className={panel}><h2 className="mb-4 font-semibold">Monthly financial summary</h2><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-slate-400"><tr>{["Month","Revenue","Cost of goods","Gross profit","Expenses","Estimated operating profit"].map(h=><th key={h} className="whitespace-nowrap pb-3 pr-4 font-medium">{h}</th>)}</tr></thead><tbody className="divide-y divide-white/10">{[...rows,total].map(r=><tr key={r.key} className={r.key==="total"?"font-semibold text-white":""}><td className="whitespace-nowrap py-3 pr-4">{r.label}</td>{[r.revenue,r.cogs,r.gross,r.expenses,r.net].map((n,i)=><td key={i} className={`whitespace-nowrap py-3 pr-4 tabular-nums ${i===4?decimalToCents(n)<zero?"text-rose-300":"text-emerald-300":""}`}>{currency(n)}</td>)}</tr>)}</tbody></table></div><p className="mt-3 text-xs leading-relaxed text-slate-400">Gross profit = sales revenue − catalog unit-cost snapshots for sold items. Estimated operating profit = gross profit − non-voided operating expenses. Purchase order totals are not counted again as expenses. Taxes, payments, refunds, inventory valuation adjustments and other accounting entries are not included. This is an operational estimate, not a full accounting statement.</p></section>
  </>;
}
export default function Page({searchParams}:{searchParams:Promise<{months?:string|string[]}>}){return <Suspense fallback={<p className="text-sm text-slate-400">Loading reports…</p>}><Content searchParams={searchParams}/></Suspense>;}
