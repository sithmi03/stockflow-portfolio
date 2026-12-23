// Run from the project root. Adds only Expense schema records, never accesses the database.
const fs = require("node:fs");
const path = require("node:path");
const schema = path.join(process.cwd(),"prisma","schema.prisma");
const marker = "// StockFlow phase 9: operating expenses";
try {
  const source = fs.readFileSync(schema,"utf8");
  if(source.includes(marker)){
    console.log("Phase 9 schema is already present. No changes made.");
    process.exit(0);
  }
  if(!/^\s*model\s+Sale\s*\{/m.test(source)||!/^\s*model\s+SaleItem\s*\{/m.test(source)) throw Error("Phase 8 Sale and SaleItem models are required. Install Phase 8 first.");
  if(/^\s*(?:model|enum)\s+(?:Expense|ExpenseCategory)\s*\{/m.test(source)) throw Error("Expense models already exist. Stop and ask for a compatible migration.");
  const re=/(^\s*model\s+User\s*\{[\s\S]*?)(^\s*\})/m;
  const match=source.match(re);
  if(!match||!/^\s*id\s+String\b/m.test(match[1])) throw Error("Expected a User model with a String id.");
  if(/\bphase9Expenses\b|\bphase9VoidedExpenses\b/.test(match[1])) throw Error("Phase 9 relations already exist.");
  const next=source.replace(re,(_,body,close)=>body.trimEnd()+'\n  phase9Expenses Expense[] @relation("ExpenseCreatedBy")\n  phase9VoidedExpenses Expense[] @relation("ExpenseVoidedBy")\n'+close.trimStart()).trimEnd()+"\n\n"+marker+`
enum ExpenseCategory {
  RENT
  UTILITIES
  SALARIES
  TRANSPORT
  MARKETING
  MAINTENANCE
  OTHER
}

model Expense {
  id           String @id @default(cuid())
  reference    String @unique
  category     ExpenseCategory
  description  String
  amount       Decimal @db.Decimal(12, 2)
  occurredOn   DateTime @db.Date
  createdAt    DateTime @default(now())
  createdById  String
  createdBy    User @relation("ExpenseCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)
  voidedAt     DateTime?
  voidedById   String?
  voidedBy     User? @relation("ExpenseVoidedBy", fields: [voidedById], references: [id], onDelete: Restrict)
  voidReason   String?

  @@index([occurredOn, voidedAt])
  @@index([category])
}
`;
  fs.copyFileSync(schema,schema+".before-phase9",fs.constants.COPYFILE_EXCL);
  fs.writeFileSync(schema,next,"utf8");
  console.log("Phase 9 expense schema added. Backup: prisma/schema.prisma.before-phase9");
}catch(e){
  console.error("Phase 9 setup stopped:",e.message);
  process.exitCode=1;
}
