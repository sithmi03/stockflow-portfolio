import { Suspense } from "react";
import CatalogPage from "@/components/stockflow/catalog-page";
import prisma from "@/lib/prisma";
import { requireViewer } from "@/lib/stockflow/authorization";

async function Content() {
  const user = await requireViewer();
  const categories = await prisma.category.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { name: "asc" },
  });
  return <CatalogPage title="Categories" description="Organize products into groups." kind="category"
    columns={["Name", "Products"]} fields={[{ name: "name", label: "Category name", required: true, maxLength: 100 }]}
    rows={categories.map((c) => ({ id: c.id, cells: [c.name, String(c._count.products)], values: { name: c.name } }))}
    canManage={user.role === "ADMIN"} />;
}
export default function CategoriesPage() {
  return <Suspense fallback={<p>Loading categories…</p>}><Content /></Suspense>;
}
