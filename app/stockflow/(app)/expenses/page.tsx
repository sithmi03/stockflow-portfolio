import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/stockflow/authorization";
import ExpenseView,{type ExpenseRecord} from "@/components/stockflow/expense-ui";
import {localToday,reportWindow} from "@/lib/stockflow/finance";

const stamp=new Intl.DateTimeFormat("en-LK",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Colombo"});
async function Content(){
  await requireAdmin();
  const now=Date.now(),window=reportWindow(now,1);
  const [records,total,month]=await Promise.all([
    prisma.expense.findMany({take:200,orderBy:[{occurredOn:"desc"},{createdAt:"desc"}],include:{createdBy:{select:{name:true}},voidedBy:{select:{name:true}}}}),
    prisma.expense.aggregate({where:{voidedAt:null},_sum:{amount:true},_count:{_all:true}}),
    prisma.expense.aggregate({where:{voidedAt:null,occurredOn:{gte:window.expenseStart,lt:window.expenseEnd}},_sum:{amount:true}}),
  ]);
  const rows=records.map<ExpenseRecord>(r=>({id:r.id,reference:r.reference,category:r.category,description:r.description,amount:r.amount.toFixed(2),day:r.occurredOn.toISOString().slice(0,10),actor:r.createdBy.name,voided:r.voidedAt!==null,voidDetail:r.voidedAt?`Voided ${stamp.format(r.voidedAt)} by ${r.voidedBy?.name??"—"}`:"",voidReason:r.voidReason??""}));
  return <ExpenseView records={rows} today={localToday(now)} metrics={{month:month._sum.amount?.toFixed(2)??"0.00",total:total._sum.amount?.toFixed(2)??"0.00",count:total._count._all}}/>;
}
export default function Page(){return <Suspense fallback={<p className="text-sm text-slate-400">Loading expenses…</p>}><Content/></Suspense>;}
