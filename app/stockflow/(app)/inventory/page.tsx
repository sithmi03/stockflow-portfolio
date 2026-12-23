import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { requireViewer } from "@/lib/stockflow/authorization";
import { InventoryView } from "@/components/stockflow/stock-ui";
async function Content() {
  const user = await requireViewer();
  const products = await prisma.product.findMany({ where: { isActive: true }, select: { id:true, name:true, sku:true, stockQuantity:true, reorderLevel:true, category:{select:{name:true}} }, orderBy:{name:"asc"} });
  return <InventoryView canRecord={user.role !== "DEMO"} products={products.map(p=>({ ...p, category:p.category.name }))}/>;
}
export default function Page(){ return <Suspense fallback={<p>Loading inventory…</p>}><Content/></Suspense>; }
