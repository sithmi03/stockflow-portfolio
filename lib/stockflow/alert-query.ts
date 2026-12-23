import prisma from "@/lib/prisma";
// Prisma column-to-column filter. Inactive products are excluded from live alerts.
export function alertFilter(){
  return {isActive:true,OR:[{stockQuantity:{lte:0}},{stockQuantity:{lte:prisma.product.fields.reorderLevel}}]};
}
export async function countStockAlerts(){
  return prisma.product.count({where:alertFilter()});
}
