"use server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireAdmin, requireUser } from "@/lib/stockflow/authorization";
import { MAX_STOCK, parseLines, sumLines, type CommerceLine } from "./commerce-money";

type State = { message: string; success: boolean };
class BusinessError extends Error {}
const ok = (message: string): State => ({ message, success: true });
const fail = (message: string): State => ({ message, success: false });
const field = (data: FormData, name: string) => String(data.get(name) ?? "").trim();
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const reference = (prefix: string, id: string) => prefix + "-" + id.replaceAll("-", "").slice(0, 16).toUpperCase();

function refresh() {
  for (const slug of ["dashboard","purchase-orders","sales","products","inventory","movements"]) revalidatePath("/stockflow/" + slug);
}
function errorState(e: unknown): State {
  if (e instanceof BusinessError) return fail(e.message);
  if (e && typeof e === "object" && "code" in e && e.code === "P2002") return fail("This request or reference has already been saved. Check your list before creating another.");
  if (e && typeof e === "object" && "code" in e && e.code === "P2034") return fail("Another stock operation conflicted with this request. Please try again.");
  console.error("StockFlow commerce operation:", e);
  return fail("Unable to complete the operation. Check the list before retrying.");
}
function parseOrder(data: FormData, purchase: boolean): { id: string; notes: string | null; lines: CommerceLine[] } {
  const id = field(data, "requestId");
  if (!uuidPattern.test(id)) throw new BusinessError("Invalid request. Close and reopen the form.");
  const notes = field(data, "notes");
  if (notes.length > 500) throw new BusinessError("Notes must be 500 characters or fewer.");
  try { return { id: id.toLowerCase(), notes: notes || null, lines: parseLines(field(data, "lines"), purchase) }; }
  catch (e) { throw new BusinessError(e instanceof Error ? e.message : "Invalid products."); }
}

export async function createPurchaseOrder(_prev: State, data: FormData): Promise<State> {
  const actor = await requireAdmin();
  const supplierId = field(data,"supplierId");
  if (!supplierId) return fail("Select a supplier.");
  let ref = "";
  try {
    const { id, notes, lines } = parseOrder(data, true);
    ref = reference("PO", id);
    await prisma.$transaction(async tx => {
      const supplier = await tx.supplier.findFirst({ where: { id: supplierId, isActive: true }, select: { id: true, name: true } });
      if (!supplier) throw new BusinessError("Choose an active supplier.");
      const products = await tx.product.findMany({ where: { id: { in: lines.map(l=>l.productId) }, isActive: true }, select: { id:true, name:true, sku:true } });
      if (products.length !== lines.length) throw new BusinessError("One or more products are no longer active.");
      const items = lines.map(l => {
        const p = products.find(p => p.id === l.productId)!;
        return { productId: p.id, productName: p.name, sku: p.sku, quantity: l.quantity, unitCost: l.unitCost! };
      });
      const total = sumLines(items.map(i=>({quantity:i.quantity,unitPrice:i.unitCost})));
      await tx.purchaseOrder.create({
        data: { id, reference: ref, supplierId: supplier.id, supplierName: supplier.name, createdById:actor.id, total, notes, items: { create: items } },
      });
    }, { timeout: 30000 });
  } catch(e) { return errorState(e); }
  refresh();
  return ok(ref + " created. Stock changes only when you receive the order.");
}

export async function updatePurchaseOrder(_prev: State, data: FormData): Promise<State> {
  const actor = await requireAdmin();
  const id = field(data,"id");
  const operation = field(data,"operation");
  if (!id || !["receive","cancel"].includes(operation)) return fail("Invalid operation.");
  try {
    await prisma.$transaction(async tx => {
      // Claim a pending order exactly once. If one item fails, the status, all stock
      // changes, and history rows roll back together.
      const claimed = await tx.purchaseOrder.updateMany({
        where: { id, status: "PENDING" },
        data: operation === "receive"
          ? { status: "RECEIVED", receivedAt: new Date(), receivedById: actor.id }
          : { status: "CANCELLED", cancelledAt: new Date(), cancelledById: actor.id },
      });
      if (claimed.count !== 1) throw new BusinessError("This order is no longer pending. Refresh the list.");
      if (operation === "cancel") return;
      const order = await tx.purchaseOrder.findUnique({where:{id},include:{items:{orderBy:{productId:"asc"}}}});
      if (!order || !order.items.length) throw new BusinessError("Order has no items.");
      for (const item of order.items) {
        if (item.quantity <= 0 || item.quantity > MAX_STOCK) throw new BusinessError("Invalid order quantity.");
        const changed = await tx.product.updateMany({
          where: { id:item.productId, isActive:true, stockQuantity:{lte: MAX_STOCK - item.quantity} },
          data: { stockQuantity:{increment:item.quantity} },
        });
        if (changed.count !== 1) throw new BusinessError(item.productName + " is archived or would exceed the stock limit. No items were received.");
        await tx.stockMovement.create({data:{productId:item.productId,userId:actor.id,type:"STOCK_IN",quantity:item.quantity,reason:"Received " + order.reference}});
      }
    }, { timeout: 30000 });
  } catch(e) { return errorState(e); }
  refresh();
  return ok(operation === "receive" ? "Order received. Inventory and stock history updated." : "Pending order cancelled. Inventory is unchanged.");
}

export async function completeSale(_prev: State, data: FormData): Promise<State> {
  const actor = await requireUser();
  const customerName = field(data,"customerName") || "Walk-in customer";
  if (customerName.length > 100) return fail("Customer name is too long.");
  let ref = "";
  try {
    const { id, notes, lines } = parseOrder(data, false);
    ref = reference("SO",id);
    await prisma.$transaction(async tx => {
      const products = await tx.product.findMany({
        where:{id:{in:lines.map(l=>l.productId)},isActive:true},
        select:{id:true,name:true,sku:true,sellingPrice:true,costPrice:true},
      });
      if (products.length !== lines.length) throw new BusinessError("One or more products are unavailable.");
      const items = lines.map(l=>{
        const p = products.find(p=>p.id===l.productId)!;
        return { productId:p.id, productName:p.name, sku:p.sku, quantity:l.quantity, unitPrice:p.sellingPrice.toFixed(2), unitCost:p.costPrice.toFixed(2) };
      });
      const total = sumLines(items);
      // The request ID is the primary key; retried/double-click requests cannot
      // create a second sale. The unique constraint rolls back this transaction.
      const issuer=await tx.businessSettings.findUnique({where:{id:"main"},select:{businessName:true,contactEmail:true,phone:true,address:true}});
      await tx.sale.create({data:{id,reference:ref,customerName,createdById:actor.id,notes,total,
        issuerName:issuer?.businessName??"StockFlow",issuerEmail:issuer?.contactEmail??null,
        issuerPhone:issuer?.phone??null,issuerAddress:issuer?.address??null,items:{create:items}}});
      for (const item of items) {
        const changed = await tx.product.updateMany({
          where:{id:item.productId,isActive:true,stockQuantity:{gte:item.quantity}},
          data:{stockQuantity:{decrement:item.quantity}},
        });
        if (changed.count !== 1) throw new BusinessError("Insufficient stock for " + item.productName + ". No products were sold.");
        await tx.stockMovement.create({data:{productId:item.productId,userId:actor.id,type:"STOCK_OUT",quantity:item.quantity,reason:"Sale " + ref}});
      }
    }, { timeout: 30000 });
  } catch(e) { return errorState(e); }
  refresh();
  return ok(ref + " completed. Inventory updated and invoice ready.");
}
