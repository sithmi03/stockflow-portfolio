import { Suspense } from "react";
import CatalogPage, { type CatalogField } from "@/components/stockflow/catalog-page";
import prisma from "@/lib/prisma";
import { getBusinessSettings } from "@/lib/stockflow/business-settings";
import { requireViewer } from "@/lib/stockflow/authorization";

async function Content() {
  const user = await requireViewer();
  const money = new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR" });
  if (user.role === "DEMO") {
    const products = await prisma.product.findMany({
      where: { isActive: true }, orderBy: { name: "asc" },
      select: { id:true, sku:true, name:true, costPrice:true, sellingPrice:true, stockQuantity:true, category:{select:{name:true}}, supplier:{select:{name:true}} },
    });
    return <CatalogPage title="Products" description="Browse the sample product catalog." kind="product"
      columns={["SKU", "Name", "Category", "Supplier", "Cost price", "Selling price", "On hand", "Status"]}
      fields={[]} rows={products.map(p=>({id:p.id,active:true,cells:[p.sku,p.name,p.category.name,p.supplier?.name??"—",money.format(Number(p.costPrice)),money.format(Number(p.sellingPrice)),String(p.stockQuantity),"Active"],values:{}}))} canManage={false}/>;
  }
  const [products, categories, suppliers, settings] = await Promise.all([
    prisma.product.findMany({ include: { category: true, supplier: true }, orderBy: { name: "asc" } }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.supplier.findMany({ orderBy: { name: "asc" } }),
    getBusinessSettings(),
  ]);
  const fields: CatalogField[] = [
    { name: "name", label: "Product name", required: true, maxLength: 100 },
    { name: "sku", label: "SKU", required: true, maxLength: 50 },
    { name: "categoryId", label: "Category", required: true, options: categories.map((c) => ({ value: c.id, label: c.name })) },
    { name: "supplierId", label: "Supplier (optional)", options: suppliers.map((s) => ({ value: s.id, label: s.name + (s.isActive ? "" : " (archived)") })) },
    { name: "costPrice", label: "Cost price (LKR)", type: "number", required: true, step: "0.01" },
    { name: "sellingPrice", label: "Selling price (LKR)", type: "number", required: true, step: "0.01" },
    { name: "reorderLevel", label: "Reorder level", type: "number", required: true, step: "1", defaultValue: String(settings.defaultReorderLevel) },
    { name: "description", label: "Description", maxLength: 500 },
  ];

  return <CatalogPage title="Products" description="Manage your product catalog. Create a category before adding a product." kind="product"
    columns={["SKU", "Name", "Category", "Supplier", "Cost price", "Selling price", "On hand", "Status"]}
    fields={fields}
    rows={products.map((p) => ({
      id: p.id, active: p.isActive,
      cells: [p.sku, p.name, p.category.name, p.supplier?.name ?? "—", money.format(Number(p.costPrice)), money.format(Number(p.sellingPrice)), String(p.stockQuantity), p.isActive ? "Active" : "Archived"],
      values: { name: p.name, sku: p.sku, categoryId: p.categoryId, supplierId: p.supplierId ?? "", costPrice: p.costPrice.toFixed(2), sellingPrice: p.sellingPrice.toFixed(2), reorderLevel: String(p.reorderLevel), description: p.description ?? "" },
    }))}
    canManage={user.role === "ADMIN"} />;
}
export default function ProductsPage() {
  return <Suspense fallback={<p>Loading products…</p>}><Content /></Suspense>;
}
