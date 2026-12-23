"use server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireUser } from "@/lib/stockflow/authorization";
type State = { message: string; success: boolean };

export async function recordStock(_prev: State, data: FormData): Promise<State> {
  const actor = await requireUser();
  const productId = String(data.get("productId") ?? "").trim();
  const type = String(data.get("type") ?? "");
  const raw = String(data.get("quantity") ?? "").trim();
  const quantity = Number(raw);
  const reason = String(data.get("reason") ?? "").trim();
  const max = 2147483647;
  if (!productId || (type !== "STOCK_IN" && type !== "STOCK_OUT")) return { success: false, message: "Select a product and movement type." };
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > max) return { success: false, message: "Enter a positive whole-number quantity." };
  if (reason.length < 2 || reason.length > 250) return { success: false, message: "Enter a reason (2–250 characters)." };
  try {
    const recorded = await prisma.$transaction(async (tx) => {
      const result = await tx.product.updateMany({
        where: { id: productId, isActive: true, stockQuantity: type === "STOCK_OUT" ? { gte: quantity } : { lte: max - quantity } },
        data: { stockQuantity: type === "STOCK_IN" ? { increment: quantity } : { decrement: quantity } },
      });
      if (!result.count) return false;
      await tx.stockMovement.create({ data: { productId, userId: actor.id, type, quantity, reason } });
      return true;
    });
    if (!recorded) return { success: false, message: type === "STOCK_OUT" ? "Insufficient stock, or product is unavailable." : "Product unavailable or stock limit exceeded." };
  } catch {
    return { success: false, message: "Unable to record movement. No stock change was committed." };
  }
  for (const path of ["dashboard", "inventory", "movements", "products"]) revalidatePath(`/stockflow/${path}`);
  return { success: true, message: "Movement recorded. Stock quantity and history have been updated." };
}
