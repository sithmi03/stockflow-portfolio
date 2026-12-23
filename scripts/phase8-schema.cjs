// Add only Phase 8 relations/models to the existing Prisma schema. No database access.
// Run from the StockFlow project root: node scripts/phase8-schema.cjs
const fs = require("node:fs");
const path = require("node:path");
const schema = path.join(process.cwd(), "prisma", "schema.prisma");
const backup = schema + ".before-phase8";
const marker = "// StockFlow phase 8: purchases and sales";
try {
  const source = fs.readFileSync(schema, "utf8");
  if (source.includes(marker)) {
    console.log("Phase 8 schema is already present. No changes made.");
    process.exit(0);
  }
  if (/(^|\n)\s*(model|enum)\s+(PurchaseOrder|PurchaseOrderItem|PurchaseOrderStatus|Sale|SaleItem)\s*\{/m.test(source)) {
    throw Error("Existing purchase/sale models were found. Stop and ask for a compatible migration.");
  }
  const specs = [
    { model: "User", fields: [
      "phase8PurchaseOrders PurchaseOrder[] @relation(\"PurchaseCreatedBy\")",
      "phase8ReceivedOrders PurchaseOrder[] @relation(\"PurchaseReceivedBy\")",
      "phase8CancelledOrders PurchaseOrder[] @relation(\"PurchaseCancelledBy\")",
      "phase8Sales Sale[]"
    ] },
    { model: "Supplier", fields: ["phase8PurchaseOrders PurchaseOrder[]"] },
    { model: "Product", fields: ["phase8PurchaseItems PurchaseOrderItem[]", "phase8SaleItems SaleItem[]"] },
  ];
  let next = source;
  for (const spec of specs) {
    const re = new RegExp(`(^\\s*model\\s+${spec.model}\\s*\\{[\\s\\S]*?)(^\\s*\\})`, "m");
    const match = next.match(re);
    if (!match || !/^\s*id\s+String\b/m.test(match[1])) throw Error(`Expected ${spec.model} model with String id; schema was not changed.`);
    for (const field of spec.fields) {
      if (new RegExp(`^\\s*${field.split(" ")[0]}\\s+`, "m").test(match[1])) throw Error("A Phase 8 relation already exists; schema was not changed.");
    }
    next = next.replace(re, (_, body, close) => body.trimEnd() + "\n" + spec.fields.map(s => "  " + s).join("\n") + "\n" + close.trimStart());
  }
  next = next.trimEnd() + "\n\n" + marker + `
enum PurchaseOrderStatus {
  PENDING
  RECEIVED
  CANCELLED
}

model PurchaseOrder {
  id            String @id @default(cuid())
  reference     String @unique
  supplierId    String
  supplier      Supplier @relation(fields: [supplierId], references: [id], onDelete: Restrict)
  supplierName  String
  createdById   String
  createdBy     User @relation("PurchaseCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)
  receivedById  String?
  receivedBy    User? @relation("PurchaseReceivedBy", fields: [receivedById], references: [id], onDelete: Restrict)
  cancelledById String?
  cancelledBy   User? @relation("PurchaseCancelledBy", fields: [cancelledById], references: [id], onDelete: Restrict)
  status        PurchaseOrderStatus @default(PENDING)
  total         Decimal @db.Decimal(20, 2)
  notes         String?
  createdAt     DateTime @default(now())
  receivedAt    DateTime?
  cancelledAt   DateTime?
  items         PurchaseOrderItem[]

  @@index([status, createdAt])
  @@index([supplierId])
}

model PurchaseOrderItem {
  id              String @id @default(cuid())
  purchaseOrderId String
  purchaseOrder   PurchaseOrder @relation(fields: [purchaseOrderId], references: [id], onDelete: Restrict)
  productId       String
  product         Product @relation(fields: [productId], references: [id], onDelete: Restrict)
  productName     String
  sku             String
  quantity        Int
  unitCost        Decimal @db.Decimal(12, 2)

  @@unique([purchaseOrderId, productId])
  @@index([productId])
}

model Sale {
  id           String @id @default(cuid())
  reference    String @unique
  customerName String
  createdById  String
  createdBy    User @relation(fields: [createdById], references: [id], onDelete: Restrict)
  total        Decimal @db.Decimal(20, 2)
  notes        String?
  createdAt    DateTime @default(now())
  items        SaleItem[]

  @@index([createdAt])
}

model SaleItem {
  id          String @id @default(cuid())
  saleId      String
  sale        Sale @relation(fields: [saleId], references: [id], onDelete: Restrict)
  productId   String
  product     Product @relation(fields: [productId], references: [id], onDelete: Restrict)
  productName String
  sku         String
  quantity    Int
  unitPrice   Decimal @db.Decimal(12, 2)
  unitCost    Decimal @db.Decimal(12, 2)

  @@unique([saleId, productId])
  @@index([productId])
}
`;
  // Never overwrite an earlier backup.
  fs.copyFileSync(schema, backup, fs.constants.COPYFILE_EXCL);
  fs.writeFileSync(schema, next, "utf8");
  console.log("Phase 8 schema added. Original saved as prisma/schema.prisma.before-phase8.");
} catch (e) {
  console.error("Phase 8 setup stopped:", e.message);
  process.exitCode = 1;
}
