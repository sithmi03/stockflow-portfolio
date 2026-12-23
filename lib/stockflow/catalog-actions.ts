"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/stockflow/authorization";

type State = { message: string; success: boolean };
const ok = (message: string): State => ({ message, success: true });
const fail = (message: string): State => ({ message, success: false });
const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim();
const pricePattern = /^\d{1,10}(\.\d{1,2})?$/;

function refreshCatalog() {
  for (const path of ["dashboard", "products", "categories", "suppliers", "inventory"]) {
    revalidatePath(`/stockflow/${path}`);
  }
}

export async function catalogAction(_prev: State, data: FormData): Promise<State> {
  await requireAdmin();
  const kind = text(data, "kind");
  const operation = text(data, "operation");
  const id = text(data, "id");

  try {
    if (operation === "archive" || operation === "restore" || operation === "delete") {
      if (!id) return fail("Missing record.");
      if (kind === "product" && operation === "archive") {
        const result = await prisma.product.updateMany({
          where: { id, isActive: true, stockQuantity: 0 },
          data: { isActive: false },
        });
        if (!result.count) return fail("Products can only be archived when their stock is zero.");
      } else if (kind === "product" && operation === "restore") {
        const result = await prisma.product.updateMany({ where: { id, isActive: false }, data: { isActive: true } });
        if (!result.count) return fail("Product not found or already active.");
      } else if (kind === "supplier" && ["archive", "restore"].includes(operation)) {
        const result = await prisma.supplier.updateMany({ where: { id }, data: { isActive: operation === "restore" } });
        if (!result.count) return fail("Supplier not found.");
      } else if (kind === "category" && operation === "delete") {
        const result = await prisma.category.deleteMany({ where: { id, products: { none: {} } } });
        if (!result.count) return fail("You can only delete a category if no products use it.");
      } else {
        return fail("Unsupported action.");
      }

      refreshCatalog();
      return ok(operation === "delete" ? "Category deleted." : operation === "archive" ? "Record archived." : "Record restored.");
    }

    if (operation !== "save") return fail("Unsupported action.");
    const name = text(data, "name");
    if (name.length < 2 || name.length > 100) return fail("Enter a name between 2 and 100 characters.");

    if (kind === "category") {
      if (id) await prisma.category.update({ where: { id }, data: { name } });
      else await prisma.category.create({ data: { name } });
    } else if (kind === "supplier") {
      const email = text(data, "email");
      const phone = text(data, "phone");
      const address = text(data, "address");
      if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return fail("Enter a valid email.");
      if (phone.length > 50 || address.length > 300) return fail("Phone or address is too long.");
      const values = { name, email: email || null, phone: phone || null, address: address || null };
      if (id) await prisma.supplier.update({ where: { id }, data: values });
      else await prisma.supplier.create({ data: values });
    } else if (kind === "product") {
      const sku = text(data, "sku").toUpperCase();
      const description = text(data, "description");
      const categoryId = text(data, "categoryId");
      const supplierId = text(data, "supplierId") || null;
      const costPrice = text(data, "costPrice");
      const sellingPrice = text(data, "sellingPrice");
      const reorderLevelRaw = text(data, "reorderLevel");
      const reorderLevel = Number(reorderLevelRaw);

      if (!sku || sku.length > 50) return fail("Enter a valid SKU up to 50 characters.");
      if (description.length > 500) return fail("Description must be at most 500 characters.");
      if (!categoryId || !(await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } }))) return fail("Select an existing category.");
      if (!pricePattern.test(costPrice) || !pricePattern.test(sellingPrice)) return fail("Enter non-negative prices with no more than two decimal places.");
      if (!/^\d+$/.test(reorderLevelRaw) || !Number.isSafeInteger(reorderLevel) || reorderLevel > 2147483647) return fail("Enter a valid whole-number reorder level.");

      if (supplierId) {
        const supplier = await prisma.supplier.findUnique({ where: { id: supplierId }, select: { isActive: true } });
        if (!supplier) return fail("Select an existing supplier.");
        if (!supplier.isActive) {
          const existing = id ? await prisma.product.findUnique({ where: { id }, select: { supplierId: true } }) : null;
          if (existing?.supplierId !== supplierId) return fail("Select an active supplier.");
        }
      }

      const values = { name, sku, description: description || null, categoryId, supplierId, costPrice, sellingPrice, reorderLevel };
      if (id) await prisma.product.update({ where: { id }, data: values });
      else await prisma.product.create({ data: { ...values, stockQuantity: 0 } });
    } else {
      return fail("Unknown catalog type.");
    }

    refreshCatalog();
    return ok(id ? "Changes saved." : "Record created.");
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? error.code : "";
    if (code === "P2002") return fail("That name or SKU is already in use.");
    if (code === "P2003") return fail("This record is linked to other records and cannot be removed.");
    return fail("Unable to save the change. Check the values and try again.");
  }
}
