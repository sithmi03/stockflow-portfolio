import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { requireUser } from "@/lib/stockflow/authorization";
import { MovementsView } from "@/components/stockflow/stock-ui";
async function Content(){
  await requireUser();
  const [products,movements]=await Promise.all([
    prisma.product.findMany({where:{isActive:true},select:{id:true,name:true,sku:true,stockQuantity:true,reorderLevel:true,category:{select:{name:true}}},orderBy:{name:"asc"}}),
    prisma.stockMovement.findMany({take:200,orderBy:{createdAt:"desc"},select:{id:true,type:true,quantity:true,createdAt:true,reason:true,product:{select:{name:true,sku:true}},user:{select:{name:true}}}}),
  ]);
  const date=new Intl.DateTimeFormat("en-LK",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Colombo"});
  return <MovementsView products={products.map(p=>({...p,category:p.category.name}))} movements={movements.map(m=>({id:m.id,date:date.format(m.createdAt),product:m.product.name,sku:m.product.sku,type:m.type,quantity:m.quantity,reason:m.reason??"—",user:m.user.name}))}/>;
}
export default function Page(){return <Suspense fallback={<p>Loading stock history…</p>}><Content/></Suspense>;}
