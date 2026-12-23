// Add Phase 11 columns/settings/throttling without touching the existing database.
const fs=require("node:fs");
const path=require("node:path");
const schema=path.join(process.cwd(),"prisma","schema.prisma");
const marker="// StockFlow phase 11: settings and session security";
try{
  const source=fs.readFileSync(schema,"utf8");
  if(source.includes(marker)){console.log("Phase 11 schema is already present. No changes made.");process.exit(0);}
  if(!/^\s*model\s+Expense\s*\{/m.test(source)||!/^\s*model\s+SaleItem\s*\{/m.test(source))throw Error("Phase 8 and Phase 9 schema are required.");
  if(/^\s*model\s+(?:BusinessSettings|AuthThrottle)\s*\{/m.test(source))throw Error("Settings or throttle models already exist; request a compatible migration.");
  let next=source;
  for(const {model,fields} of [
    {model:"User",fields:["sessionVersion Int @default(0)"]},
    {model:"Sale",fields:["issuerName String?","issuerEmail String?","issuerPhone String?","issuerAddress String?"]},
  ]){
    const re=new RegExp(`(^\\s*model\\s+${model}\\s*\\{[\\s\\S]*?)(^\\s*\\})`,"m");
    const match=next.match(re);
    if(!match||!/^\s*id\s+String\b/m.test(match[1]))throw Error("Expected "+model+" with String id.");
    for(const f of fields)if(new RegExp(`^\\s*${f.split(" ")[0]}\\s+`,"m").test(match[1]))throw Error("Phase 11 field already exists. No changes made.");
    next=next.replace(re,(_,body,close)=>body.trimEnd()+"\n"+fields.map(f=>"  "+f).join("\n")+"\n"+close.trimStart());
  }
  next=next.trimEnd()+"\n\n"+marker+`
model BusinessSettings {
  id                  String @id
  businessName        String @default("StockFlow")
  contactEmail        String?
  phone               String?
  address             String?
  defaultReorderLevel Int @default(10)
  updatedAt           DateTime @updatedAt
}

model AuthThrottle {
  id        String @id
  attempts  Int @default(0)
  expiresAt DateTime

  @@index([expiresAt])
}
`;
  fs.copyFileSync(schema,schema+".before-phase11",fs.constants.COPYFILE_EXCL);
  fs.writeFileSync(schema,next,"utf8");
  console.log("Phase 11 schema added. Backup: prisma/schema.prisma.before-phase11");
}catch(e){console.error("Phase 11 setup stopped:",e.message);process.exitCode=1;}
