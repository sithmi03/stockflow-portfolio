import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { requireUser } from "@/lib/stockflow/authorization";
import CommerceView, { type OrderRecord } from "@/components/stockflow/commerce-ui";
const date = new Intl.DateTimeFormat("en-LK",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Colombo"});
async function Content(){
  const user=await requireUser();
  const [products,suppliers,orders,pending,received,cancelled]=await Promise.all([
    prisma.product.findMany({where:{isActive:true},orderBy:{name:"asc"},select:{id:true,name:true,sku:true,costPrice:true,sellingPrice:true,stockQuantity:true}}),
    prisma.supplier.findMany({where:{isActive:true},orderBy:{name:"asc"},select:{id:true,name:true}}),
    prisma.purchaseOrder.findMany({take:100,orderBy:{createdAt:"desc"},include:{createdBy:{select:{name:true}},receivedBy:{select:{name:true}},cancelledBy:{select:{name:true}},items:{orderBy:{productName:"asc"}}}}),
    prisma.purchaseOrder.count({where:{status:"PENDING"}}),
    prisma.purchaseOrder.count({where:{status:"RECEIVED"}}),
    prisma.purchaseOrder.count({where:{status:"CANCELLED"}}),
  ]);
  const records:OrderRecord[]=orders.map<OrderRecord>(o=>({
    id:o.id,reference:o.reference,party:o.supplierName,date:date.format(o.createdAt),actor:o.createdBy.name,total:o.total.toFixed(2),status:o.status==="PENDING"?"Pending":o.status==="RECEIVED"?"Received":"Cancelled",notes:o.notes??"",
    statusDetail:o.receivedAt?`Received ${date.format(o.receivedAt)} by ${o.receivedBy?.name??"—"}`:o.cancelledAt?`Cancelled ${date.format(o.cancelledAt)} by ${o.cancelledBy?.name??"—"}`:undefined,
    items:o.items.map(i=>({id:i.id,name:i.productName,sku:i.sku,quantity:i.quantity,unitPrice:i.unitCost.toFixed(2)})),
  }));
  return <CommerceView purchase products={products.map(p=>({...p,costPrice:p.costPrice.toFixed(2),sellingPrice:p.sellingPrice.toFixed(2)}))} suppliers={suppliers} records={records} canCreate={user.role==="ADMIN"} metrics={[{label:"Pending orders",value:String(pending),note:"Awaiting stock receipt"},{label:"Received orders",value:String(received),note:"Stock has been added"},{label:"Cancelled orders",value:String(cancelled)}]}/>;
}
export default function Page(){return <Suspense fallback={<p className="text-sm text-slate-400">Loading purchase orders…</p>}><Content/></Suspense>;}
