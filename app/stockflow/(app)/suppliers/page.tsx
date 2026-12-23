import { Suspense } from "react";
import CatalogPage from "@/components/stockflow/catalog-page";
import prisma from "@/lib/prisma";
import { requireUser } from "@/lib/stockflow/authorization";

async function Content() {
  const user = await requireUser();
  const suppliers = await prisma.supplier.findMany({ orderBy: { name: "asc" } });
  return <CatalogPage title="Suppliers" description="Manage supplier contacts and status." kind="supplier"
    columns={["Name", "Email", "Phone", "Address", "Status"]}
    fields={[
      { name: "name", label: "Supplier name", required: true, maxLength: 100 },
      { name: "email", label: "Email", type: "email", maxLength: 254 },
      { name: "phone", label: "Phone", maxLength: 50 },
      { name: "address", label: "Address", maxLength: 300 },
    ]}
    rows={suppliers.map((s) => ({ id: s.id, active: s.isActive, cells: [s.name, s.email ?? "—", s.phone ?? "—", s.address ?? "—", s.isActive ? "Active" : "Archived"], values: { name: s.name, email: s.email ?? "", phone: s.phone ?? "", address: s.address ?? "" } }))}
    canManage={user.role === "ADMIN"} />;
}
export default function SuppliersPage() {
  return <Suspense fallback={<p>Loading suppliers…</p>}><Content /></Suspense>;
}
