import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Boxes } from "lucide-react";
import prisma from "@/lib/prisma";
import { requireUser } from "@/lib/stockflow/authorization";
import { decimalString, formatMoney, priceCents } from "@/lib/stockflow/commerce-money";
import InvoicePrint from "@/components/stockflow/invoice-print";
const date=new Intl.DateTimeFormat("en-LK",{dateStyle:"long",timeStyle:"short",timeZone:"Asia/Colombo"});
async function Content({params}:{params:Promise<{id:string}>}){
  await requireUser();
  const {id}=await params;
  const sale=await prisma.sale.findUnique({where:{id},include:{createdBy:{select:{name:true}},items:{orderBy:{productName:"asc"}}}});
  if(!sale) notFound();
  return <>
    <style>{`@media print {
      @page { margin: 12mm; }
      body { background: white !important; }
      body * { visibility: hidden !important; }
      #stockflow-invoice, #stockflow-invoice * { visibility: visible !important; }
      #stockflow-invoice { position: absolute; inset: 0 auto auto 0; width: 100%; max-width: none; padding: 0 !important; margin: 0 !important; border: 0 !important; background: white !important; color: #0f172a !important; }
      #stockflow-invoice tr { break-inside: avoid; }
      #stockflow-invoice table { min-width: 0 !important; }
      #stockflow-invoice .invoice-table { overflow: visible !important; }
    }`}</style>
    <div className="flex flex-wrap items-center justify-between gap-3"><Link href="/stockflow/sales" className="inline-flex items-center gap-2 text-sm text-indigo-300 hover:underline"><ArrowLeft size={16}/>Back to sales</Link><InvoicePrint/></div>
    <article id="stockflow-invoice" className="mx-auto max-w-4xl rounded-2xl bg-white p-5 text-slate-900 [color-scheme:light] sm:p-10">
      <div className="flex flex-wrap items-start justify-between gap-6 border-b border-slate-200 pb-6">
        <div className="min-w-0 max-w-sm"><div className="flex items-center gap-2"><Boxes className="shrink-0 text-indigo-600" size={30}/><p className="break-words text-2xl font-bold">{sale.issuerName??"StockFlow"}</p></div>
          <div className="mt-2 space-y-1 break-words text-sm text-slate-600">{sale.issuerAddress&&<p className="whitespace-pre-line">{sale.issuerAddress}</p>}{sale.issuerEmail&&<p>{sale.issuerEmail}</p>}{sale.issuerPhone&&<p>{sale.issuerPhone}</p>}</div>
        </div>
        <div className="text-right"><h1 className="text-2xl font-semibold">Sales invoice</h1><p className="mt-1 text-sm font-mono">{sale.reference}</p><p className="mt-1 text-xs text-slate-500">{date.format(sale.createdAt)}</p></div>
      </div>
      <div className="grid grid-cols-2 gap-4 py-6 text-sm"><div><p className="text-xs font-semibold uppercase text-slate-500">Customer</p><p className="mt-1 font-medium">{sale.customerName}</p></div><div className="text-right"><p className="text-xs font-semibold uppercase text-slate-500">Recorded by</p><p className="mt-1 font-medium">{sale.createdBy.name}</p></div></div>
      <div className="invoice-table overflow-x-auto"><table className="w-full text-left text-sm">
        <thead className="border-y border-slate-200 text-slate-600"><tr>{["Product","Quantity","Unit price","Amount"].map(h=><th key={h} className="whitespace-nowrap py-3 pr-3 font-medium">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-200">{sale.items.map(i=><tr key={i.id}><td className="py-3 pr-3"><p className="font-medium">{i.productName}</p><p className="text-xs text-slate-500">{i.sku}</p></td><td className="py-3 pr-3 tabular-nums">{i.quantity}</td><td className="whitespace-nowrap py-3 pr-3 tabular-nums">{formatMoney(i.unitPrice.toFixed(2))}</td><td className="whitespace-nowrap py-3 tabular-nums">{formatMoney(decimalString((priceCents(i.unitPrice.toFixed(2))??BigInt(0))*BigInt(i.quantity)))}</td></tr>)}</tbody>
      </table></div>
      <div className="mt-4 flex justify-end border-t border-slate-200 pt-5"><div className="text-right"><p className="text-sm text-slate-600">Total</p><p className="mt-1 text-2xl font-bold tabular-nums">{formatMoney(sale.total.toFixed(2))}</p><p className="mt-2 text-xs text-slate-500">Completed sale</p></div></div>
      {sale.notes&&<p className="mt-5 text-sm text-slate-600">Notes: {sale.notes}</p>}
    </article>
  </>;
}
export default function Page({params}:{params:Promise<{id:string}>}){return <Suspense fallback={<p className="text-sm text-slate-400">Loading invoice…</p>}><Content params={params}/></Suspense>;}
