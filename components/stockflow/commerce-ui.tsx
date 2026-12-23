"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Plus, Search, X, ChevronRight, Truck, CircleCheck, FileText, ShoppingCart } from "lucide-react";
import { Title, Badge, input, panel, button } from "./ui";
import { createPurchaseOrder, updatePurchaseOrder, completeSale } from "@/lib/stockflow/commerce-actions";
import { decimalString, formatMoney, priceCents, validQuantity, MAX_LINES, MAX_QUANTITY } from "@/lib/stockflow/commerce-money";

export type ProductOption = { id:string; name:string; sku:string; costPrice:string; sellingPrice:string; stockQuantity:number };
export type SupplierOption = { id:string; name:string };
export type OrderRecord = {
  id:string; reference:string; party:string; date:string; actor:string; status:"Pending"|"Received"|"Cancelled"|"Completed";
  total:string; notes:string; statusDetail?:string;
  items:{id:string; name:string; sku:string; quantity:number; unitPrice:string}[];
};
type Metric = { label:string; value:string; note?:string };
type State = {message:string;success:boolean};
type DraftLine = { key:number; productId:string; quantity:string; unitCost:string };
const initial:State={message:"",success:false};
const secondary="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50";
const blank=(key:number):DraftLine=>({key,productId:"",quantity:"1",unitCost:""});
function Feedback({state}:{state:State}) {
  return state.message ? <p role="status" className={`rounded-xl p-3 text-sm ${state.success?"bg-emerald-400/15 text-emerald-300":"bg-rose-400/15 text-rose-300"}`}>{state.message}</p> : null;
}
function Form({purchase, products, suppliers, requestId, close}:{purchase:boolean;products:ProductOption[];suppliers:SupplierOption[];requestId:string;close:()=>void}) {
  const [state,action,pending]=useActionState(purchase?createPurchaseOrder:completeSale,initial);
  const [draft,setDraft]=useState<DraftLine[]>([blank(0)]);
  const [nextKey,setNextKey]=useState(1);
  const [supplier,setSupplier]=useState("");
  const [customer,setCustomer]=useState("");
  const [notes,setNotes]=useState("");
  function update(key:number, values:Partial<DraftLine>) {setDraft(old=>old.map(l=>l.key===key?{...l,...values}:l));}
  const total=draft.reduce((s,l)=>{
    const p=products.find(p=>p.id===l.productId);
    const cents=priceCents(purchase?l.unitCost:p?.sellingPrice??"");
    const qty=validQuantity(l.quantity);
    return s+(cents!==null&&qty!==null?cents*BigInt(qty):BigInt(0));
  },BigInt(0));
  const disabled=pending||state.success;
  return <form action={action} className={`${panel} space-y-5`}>
    <input type="hidden" name="requestId" value={requestId}/>
    <input type="hidden" name="lines" value={JSON.stringify(draft.map(({productId,quantity,unitCost})=>({productId,quantity,unitCost})))}/>
    <div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">{purchase?"Create purchase order":"New sale"}</h2><p className="text-xs text-slate-400">{purchase?"Inventory changes only when the order is received.":"Completing this sale deducts stock immediately."}</p></div><button type="button" onClick={close} disabled={pending} aria-label="Close form" className="rounded p-2 hover:bg-white/10"><X size={20}/></button></div>
    <fieldset disabled={disabled} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {purchase?<label className="block space-y-1 text-sm">Supplier<select value={supplier} onChange={e=>setSupplier(e.target.value)} required name="supplierId" className={input}><option value="">Select supplier</option>{suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>:<label className="block space-y-1 text-sm">Customer<input className={input} name="customerName" placeholder="Walk-in customer" value={customer} maxLength={100} onChange={e=>setCustomer(e.target.value)}/></label>}
        <label className="block space-y-1 text-sm">Notes (optional)<input name="notes" value={notes} onChange={e=>setNotes(e.target.value)} maxLength={500} className={input}/></label>
      </div>
      <div className="space-y-3">
        {draft.map((l,i)=>{
          const p=products.find(p=>p.id===l.productId);
          const cents=priceCents(purchase?l.unitCost:p?.sellingPrice??"");
          const qty=validQuantity(l.quantity);
          return <div key={l.key} className="grid items-start gap-3 rounded-xl border border-white/10 bg-black/10 p-3 sm:grid-cols-[minmax(180px,2fr)_minmax(85px,0.75fr)_minmax(115px,1fr)_minmax(115px,1fr)_auto]">
            <label className="block space-y-1 text-sm">Product<select className={input} required value={l.productId} onChange={e=>{const chosen=products.find(p=>p.id===e.target.value);update(l.key,{productId:e.target.value,unitCost:chosen?.costPrice??""});}}><option value="">Select product</option>{products.map(p=><option key={p.id} value={p.id} disabled={draft.some(x=>x.key!==l.key&&x.productId===p.id)}>{p.name} · {p.sku}</option>)}</select>{p&&<span className="block text-xs text-slate-400">{p.stockQuantity} units available</span>}</label>
            <label className="block space-y-1 text-sm">Quantity<input required className={input} type="number" min="1" max={MAX_QUANTITY} step="1" value={l.quantity} onChange={e=>update(l.key,{quantity:e.target.value})}/>{!purchase&&p&&qty!==null&&qty>p.stockQuantity&&<span className="block text-xs text-rose-300">Not enough stock</span>}</label>
            {purchase?<label className="block space-y-1 text-sm">Unit cost (LKR)<input required className={input} type="number" min="0" max="9999999999.99" step="0.01" value={l.unitCost} onChange={e=>update(l.key,{unitCost:e.target.value})}/></label>:<div className="space-y-1 text-sm"><p>Unit price</p><p className="rounded-xl border border-white/10 px-3 py-2 text-slate-300 tabular-nums">{p?formatMoney(p.sellingPrice):"—"}</p></div>}
            <div className="space-y-1 text-sm"><p>Subtotal</p><p className="rounded-xl border border-white/10 px-3 py-2 text-indigo-200 tabular-nums">{cents!==null&&qty!==null?formatMoney(decimalString(cents*BigInt(qty))):"—"}</p></div>
            <button type="button" aria-label={`Remove item ${i+1}`} disabled={draft.length===1} onClick={()=>setDraft(old=>old.filter(x=>x.key!==l.key))} className="mt-6 rounded-lg p-2 text-slate-400 hover:bg-rose-400/10 hover:text-rose-300 disabled:opacity-30"><X size={17}/></button>
          </div>;
        })}
      </div>
      <button className={secondary} type="button" disabled={draft.length>=Math.min(MAX_LINES,products.length)} onClick={()=>{setDraft(old=>[...old,blank(nextKey)]);setNextKey(n=>n+1);}}><Plus size={16}/>Add product line</button>
    </fieldset>
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
      <div><p className="text-xs text-slate-400">Estimated total</p><p className="text-2xl font-semibold tabular-nums">{formatMoney(decimalString(total))}</p>{!purchase&&<p className="text-xs text-slate-400">Final prices are checked against the catalog on the server.</p>}</div>
      <div className="flex gap-2"><button type="button" disabled={pending} onClick={close} className={secondary}>{state.success?"Close":"Cancel"}</button><button className={`${button} disabled:opacity-50`} disabled={disabled||!products.length||(purchase&&!suppliers.length)}>{pending?"Saving…":purchase?"Create order":"Complete sale"}</button></div>
    </div>
    <Feedback state={state}/>
  </form>;
}
function StatusAction({record}:{record:OrderRecord}){
  const [state,action,pending]=useActionState(updatePurchaseOrder,initial);
  return <form action={action} onSubmit={e=>{const submitter=(e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement|null;if(!window.confirm(submitter?.value==="receive"?"Receive the entire order and add stock?":"Cancel this pending order?"))e.preventDefault();}} className="space-y-3">
    <input name="id" type="hidden" value={record.id}/>
    {record.status==="Pending"&&<div className="flex flex-wrap gap-2"><button type="submit" name="operation" value="receive" disabled={pending} className={`${button} disabled:opacity-50`}><Truck size={16}/>{pending?"Working…":"Receive order"}</button><button type="submit" name="operation" value="cancel" disabled={pending} className={secondary}>Cancel order</button></div>}
    <Feedback state={state}/>
  </form>;
}
function Status({value}:{value:OrderRecord["status"]}) {
  return value==="Completed"?<span className="inline-flex items-center gap-1 rounded bg-emerald-400/15 px-2 py-1 text-xs font-medium text-emerald-300"><CircleCheck size={13}/>Completed</span>:<Badge value={value}/>;
}

export default function CommerceView({purchase,products,suppliers=[],records,metrics,canCreate}:{purchase:boolean;products:ProductOption[];suppliers?:SupplierOption[];records:OrderRecord[];metrics:Metric[];canCreate:boolean}){
  const [requestId,setRequestId]=useState<string|null>(null);
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState("All");
  const [selected,setSelected]=useState<string|null>(null);
  const detail=records.find(r=>r.id===selected);
  const detailRef=useRef<HTMLElement>(null);
  useEffect(()=>{if(selected) detailRef.current?.scrollIntoView({behavior:"smooth",block:"start"});},[selected]);
  const shown=records.filter(r=>[r.reference,r.party,r.actor,...r.items.flatMap(i=>[i.name,i.sku])].join(" ").toLowerCase().includes(query.toLowerCase())&&(filter==="All"||r.status===filter));
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3"><div><Title>{purchase?"Purchase orders":"Sales"}</Title><p className="mt-1 text-sm text-slate-400">{purchase?"Order products from suppliers and receive stock into inventory.":"Record sales, track completed transactions and view invoices."}</p></div>{canCreate&&<button disabled={!!requestId||!products.length||(purchase&&!suppliers.length)} className={`${button} disabled:opacity-50`} onClick={()=>setRequestId(crypto.randomUUID())}><Plus size={16}/>{purchase?"Create order":"New sale"}</button>}</div>
    <div className="grid gap-4 sm:grid-cols-3">{metrics.map(m=><div key={m.label} className={panel}><p className="text-sm text-slate-400">{m.label}</p><p className="mt-1 break-words text-2xl font-semibold tabular-nums">{m.value}</p>{m.note&&<p className="mt-1 text-xs text-indigo-300">{m.note}</p>}</div>)}</div>
    {canCreate&&!products.length&&<p className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-200">Add an active product before creating a {purchase?"purchase order":"sale"}.</p>}
    {canCreate&&purchase&&!suppliers.length&&<p className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-200">Add an active supplier before creating an order.</p>}
    {requestId&&canCreate&&<Form key={requestId} requestId={requestId} purchase={purchase} products={products} suppliers={suppliers} close={()=>setRequestId(null)}/>}
    <section className="rounded-2xl border border-white/10 bg-white/5">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 p-4"><div className="relative min-w-40 flex-1"><Search className="absolute left-3 top-2.5 text-slate-400" size={17}/><input aria-label="Search records" className={`${input} pl-9`} placeholder={purchase?"Search purchase orders…":"Search sales…"} value={query} onChange={e=>setQuery(e.target.value)}/></div>{purchase&&<select aria-label="Filter status" value={filter} onChange={e=>setFilter(e.target.value)} className={`${input} sm:w-40`}>{["All","Pending","Received","Cancelled"].map(s=><option key={s}>{s}</option>)}</select>}</div>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-white/5 text-slate-400"><tr>{[purchase?"Order":"Invoice",purchase?"Supplier":"Customer","Date","Total","Status",""].map((h,i)=><th key={i} className="whitespace-nowrap px-4 py-3 font-medium">{h}</th>)}</tr></thead><tbody className="divide-y divide-white/10">{shown.map(r=><tr key={r.id} className="hover:bg-white/5"><td className="whitespace-nowrap px-4 py-3 font-medium text-indigo-200">{r.reference}</td><td className="whitespace-nowrap px-4 py-3">{r.party}</td><td className="whitespace-nowrap px-4 py-3 text-slate-400">{r.date}</td><td className="whitespace-nowrap px-4 py-3 tabular-nums">{formatMoney(r.total)}</td><td className="px-4 py-3"><Status value={r.status}/></td><td className="whitespace-nowrap px-4 py-3 text-right">{purchase?<button onClick={()=>setSelected(selected===r.id?null:r.id)} className="inline-flex items-center gap-1 text-indigo-300 hover:underline">Details<ChevronRight size={15}/></button>:<Link href={`/stockflow/sales/${r.id}`} className="inline-flex items-center gap-1 text-indigo-300 hover:underline"><FileText size={15}/>Invoice</Link>}</td></tr>)}</tbody></table></div>
      {!shown.length&&<div className="flex flex-col items-center gap-2 p-10 text-sm text-slate-400">{purchase?<Truck size={30}/>:<ShoppingCart size={30}/>}<p>{records.length?"No matching records.":"No transactions yet."}</p></div>}
      <p className="border-t border-white/10 px-4 py-3 text-xs text-slate-400">{shown.length} of {records.length} recent records · latest 100</p>
    </section>
    {purchase&&detail&&<section ref={detailRef} className={`${panel} space-y-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><h2 className="text-lg font-semibold">{detail.reference}</h2><Status value={detail.status}/></div><p className="mt-1 text-sm text-slate-400">{detail.party} · {detail.date} · Created by {detail.actor}</p>{detail.statusDetail&&<p className="text-xs text-slate-400">{detail.statusDetail}</p>}</div><button className={secondary} onClick={()=>setSelected(null)}>Close</button></div>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-slate-400"><tr>{["Product","SKU","Quantity","Unit cost","Subtotal"].map(h=><th key={h} className="whitespace-nowrap py-2 pr-4">{h}</th>)}</tr></thead><tbody className="divide-y divide-white/10">{detail.items.map(i=><tr key={i.id}><td className="py-3 pr-4">{i.name}</td><td className="py-3 pr-4">{i.sku}</td><td className="py-3 pr-4">{i.quantity}</td><td className="whitespace-nowrap py-3 pr-4">{formatMoney(i.unitPrice)}</td><td className="whitespace-nowrap py-3 pr-4">{formatMoney(decimalString((priceCents(i.unitPrice)??BigInt(0))*BigInt(i.quantity)))}</td></tr>)}</tbody></table></div>
      <p className="text-right text-xl font-semibold">{formatMoney(detail.total)}</p>{detail.notes&&<p className="text-sm text-slate-400">Notes: {detail.notes}</p>}
      {canCreate&&<StatusAction key={detail.id} record={detail}/>}
    </section>}
  </>;
}
