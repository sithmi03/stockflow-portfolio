"use client";
import { useActionState,useState } from "react";
import Link from "next/link";
import { Plus, Search, X, Wallet, CircleAlert, ArrowUpRight } from "lucide-react";
import { createExpense, voidExpense } from "@/lib/stockflow/expense-actions";
import { currency,expenseCategories,expenseLabels,type ExpenseKind } from "@/lib/stockflow/finance";
import { Title,button,input,panel } from "./ui";

type State={message:string;success:boolean};
const initial:State={message:"",success:false};
const secondary="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50";
export type ExpenseRecord={id:string;reference:string;category:ExpenseKind;description:string;amount:string;day:string;actor:string;voided:boolean;voidDetail:string;voidReason:string};
function Feedback({state}:{state:State}){
  return state.message?<p role="status" className={`rounded-xl p-3 text-sm ${state.success?"bg-emerald-400/15 text-emerald-300":"bg-rose-400/15 text-rose-300"}`}>{state.message}</p>:null;
}
function ExpenseForm({requestId,today,close}:{requestId:string;today:string;close:()=>void}){
  const [state,action,pending]=useActionState(createExpense,initial);
  const [category,setCategory]=useState<ExpenseKind>("RENT");
  const [description,setDescription]=useState("");
  const [amount,setAmount]=useState("");
  const [day,setDay]=useState(today);
  return <form action={action} className={`${panel} space-y-4`}>
    <input type="hidden" name="requestId" value={requestId}/>
    <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Record expense</h2><button type="button" aria-label="Close form" disabled={pending} onClick={close} className="rounded-lg p-2 hover:bg-white/10"><X size={18}/></button></div>
    <fieldset className="grid gap-4 md:grid-cols-2 xl:grid-cols-4" disabled={pending||state.success}>
      <label className="space-y-1 text-sm">Expense date<input type="date" name="occurredOn" className={input} required min="1900-01-01" max={today} value={day} onChange={e=>setDay(e.target.value)}/></label>
      <label className="space-y-1 text-sm">Category<select name="category" className={input} value={category} onChange={e=>setCategory(e.target.value as ExpenseKind)}>{expenseCategories.map(c=><option key={c} value={c}>{expenseLabels[c]}</option>)}</select></label>
      <label className="space-y-1 text-sm">Description<input name="description" className={input} required minLength={2} maxLength={300} placeholder="e.g. December electricity bill" value={description} onChange={e=>setDescription(e.target.value)}/></label>
      <label className="space-y-1 text-sm">Amount (LKR)<input name="amount" required type="number" min="0.01" max="9999999999.99" step="0.01" className={input} placeholder="0.00" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
    </fieldset>
    <Feedback state={state}/>
    <div className="flex gap-2"><button disabled={pending||state.success} className={`${button} disabled:opacity-50`}>{pending?"Saving…":"Save expense"}</button><button type="button" disabled={pending} onClick={close} className={secondary}>{state.success?"Close":"Cancel"}</button></div>
  </form>;
}
function VoidForm({record,close}:{record:ExpenseRecord;close:()=>void}){
  const [state,action,pending]=useActionState(voidExpense,initial);
  const [reason,setReason]=useState("");
  return <form action={action} className={`${panel} space-y-3`}>
    <h2 className="font-semibold">Void {record.reference}</h2><p className="text-sm text-slate-400">The original entry remains visible for audit purposes but no longer counts towards expenses and profit.</p>
    <input type="hidden" name="id" value={record.id}/>
    {!record.voided&&!state.success&&<><label className="block space-y-1 text-sm">Correction reason<input name="reason" className={input} required minLength={2} maxLength={250} value={reason} onChange={e=>setReason(e.target.value)}/></label><button disabled={pending} className="rounded-xl bg-rose-500/20 px-4 py-2 text-sm font-medium text-rose-200 hover:bg-rose-500/30 disabled:opacity-50">{pending?"Working…":"Confirm void"}</button></>}
    <Feedback state={state}/><button type="button" disabled={pending} onClick={close} className={secondary}>Close</button>
  </form>;
}
export default function ExpenseView({records,today,metrics}:{records:ExpenseRecord[];today:string;metrics:{month:string;total:string;count:number}}){
  const [requestId,setRequestId]=useState<string|null>(null);
  const [selected,setSelected]=useState<string|null>(null);
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("ALL");
  const [status,setStatus]=useState("ALL");
  const record=records.find(r=>r.id===selected);
  const shown=records.filter(r=>[r.reference,r.description,r.actor,r.day].join(" ").toLowerCase().includes(query.toLowerCase())&&(category==="ALL"||category===r.category)&&(status==="ALL"||(status==="VOIDED"?r.voided:!r.voided)));
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3"><div><Title>Expenses</Title><p className="mt-1 text-sm text-slate-400">Track operating costs and keep an audit trail of corrections.</p></div><div className="flex flex-wrap gap-2"><Link href="/stockflow/reports" className={secondary}>Profit reports<ArrowUpRight size={15}/></Link><button className={`${button} disabled:opacity-50`} disabled={!!requestId} onClick={()=>setRequestId(crypto.randomUUID())}><Plus size={16}/>Add expense</button></div></div>
    <div className="grid gap-4 sm:grid-cols-3">
      <div className={panel}><p className="text-sm text-slate-400">This month</p><p className="my-1 break-words text-2xl font-semibold tabular-nums">{currency(metrics.month)}</p><p className="text-xs text-indigo-300">Operating expenses</p></div>
      <div className={panel}><p className="text-sm text-slate-400">All-time expenses</p><p className="my-1 break-words text-2xl font-semibold tabular-nums">{currency(metrics.total)}</p><p className="text-xs text-slate-400">Excluding voided entries</p></div>
      <div className={panel}><p className="text-sm text-slate-400">Recorded expenses</p><p className="my-1 text-2xl font-semibold">{metrics.count}</p><p className="text-xs text-slate-400">Active entries</p></div>
    </div>
    <div className="flex items-start gap-2 rounded-xl border border-indigo-400/20 bg-indigo-400/10 p-3 text-sm text-indigo-200"><CircleAlert size={18} className="mt-0.5 shrink-0"/><p>Record operating costs such as rent, utilities and delivery here. Do not enter inventory purchase costs again; product costs are already included in gross profit.</p></div>
    {requestId&&<ExpenseForm key={requestId} requestId={requestId} today={today} close={()=>setRequestId(null)}/>}
    {record&&<VoidForm key={record.id} record={record} close={()=>setSelected(null)}/>}
    <section className="rounded-2xl border border-white/10 bg-white/5">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 p-4">
        <div className="relative min-w-44 flex-1"><Search className="absolute left-3 top-2.5 text-slate-400" size={17}/><input aria-label="Search expenses" className={`${input} pl-9`} placeholder="Search expenses…" value={query} onChange={e=>setQuery(e.target.value)}/></div>
        <select aria-label="Expense category" className={`${input} sm:w-44`} value={category} onChange={e=>setCategory(e.target.value)}><option value="ALL">All categories</option>{expenseCategories.map(c=><option key={c} value={c}>{expenseLabels[c]}</option>)}</select>
        <select aria-label="Expense status" className={`${input} sm:w-36`} value={status} onChange={e=>setStatus(e.target.value)}><option value="ALL">All statuses</option><option value="ACTIVE">Recorded</option><option value="VOIDED">Voided</option></select>
      </div>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-white/5 text-slate-400"><tr>{["Reference","Date","Category","Description","Amount","Recorded by","Status","Action"].map(h=><th key={h} className="whitespace-nowrap px-4 py-3 font-medium">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-white/10">{shown.map(r=><tr key={r.id} className="hover:bg-white/5"><td className="whitespace-nowrap px-4 py-3 text-indigo-200">{r.reference}</td><td className="whitespace-nowrap px-4 py-3">{r.day}</td><td className="whitespace-nowrap px-4 py-3">{expenseLabels[r.category]}</td><td className="min-w-40 px-4 py-3"><p>{r.description}</p>{r.voided&&<p className="mt-1 text-xs text-slate-400">{r.voidDetail} · {r.voidReason}</p>}</td><td className={`whitespace-nowrap px-4 py-3 tabular-nums ${r.voided?"line-through text-slate-400":""}`}>{currency(r.amount)}</td><td className="whitespace-nowrap px-4 py-3 text-slate-400">{r.actor}</td><td className="px-4 py-3"><span className={`rounded px-2 py-1 text-xs ${r.voided?"bg-rose-400/15 text-rose-300":"bg-emerald-400/15 text-emerald-300"}`}>{r.voided?"Voided":"Recorded"}</span></td><td className="px-4 py-3">{!r.voided&&<button onClick={()=>{setSelected(r.id);window.scrollTo({top:0,behavior:"smooth"});}} className="text-sm text-rose-300 hover:underline">Void</button>}</td></tr>)}</tbody>
      </table></div>
      {!shown.length&&<div className="flex flex-col items-center gap-2 p-10 text-sm text-slate-400"><Wallet size={28}/><p>{records.length?"No matching expenses.":"No expenses recorded yet."}</p></div>}
      <p className="border-t border-white/10 px-4 py-3 text-xs text-slate-400">{shown.length} of {records.length} recent records · latest 200</p>
    </section>
  </>;
}
