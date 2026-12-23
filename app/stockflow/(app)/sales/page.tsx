import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { requireUser } from "@/lib/stockflow/authorization";
import CommerceView, { type OrderRecord } from "@/components/stockflow/commerce-ui";
import { formatMoney } from "@/lib/stockflow/commerce-money";
const date = new Intl.DateTimeFormat("en-LK",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Colombo"});
async function Content(){
  await requireUser();
  const [products,sales,totals,units]=await Promise.all([
    prisma.product.findMany({where:{isActive:true},orderBy:{name:"asc"},select:{id:true,name:true,sku:true,costPrice:true,sellingPrice:true,stockQuantity:true}}),
    prisma.sale.findMany({take:100,orderBy:{createdAt:"desc"},include:{createdBy:{select:{name:true}},items:{orderBy:{productName:"asc"}}}}),
    prisma.sale.aggregate({_sum:{total:true},_count:{_all:true}}),
    prisma.saleItem.aggregate({_sum:{quantity:true}}),
  ]);
  const records:OrderRecord[]=sales.map<OrderRecord>(s=>({
    id:s.id,reference:s.reference,party:s.customerName,date:date.format(s.createdAt),actor:s.createdBy.name,total:s.total.toFixed(2),status:"Completed",notes:s.notes??"",
    items:s.items.map(i=>({id:i.id,name:i.productName,sku:i.sku,quantity:i.quantity,unitPrice:i.unitPrice.toFixed(2)})),
  }));
  return <CommerceView purchase={false} products={products.map(p=>({...p,costPrice:p.costPrice.toFixed(2),sellingPrice:p.sellingPrice.toFixed(2)}))} records={records} canCreate metrics={[{label:"Sales revenue",value:formatMoney(totals._sum.total?.toFixed(2)??"0.00"),note:"All completed sales"},{label:"Completed sales",value:totals._count._all.toLocaleString()},{label:"Units sold",value:(units._sum.quantity??0).toLocaleString()}]}/>;
}
export default function Page(){return <Suspense fallback={<p className="text-sm text-slate-400">Loading sales…</p>}><Content/></Suspense>;}
