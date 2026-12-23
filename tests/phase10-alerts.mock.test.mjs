import {test} from "node:test";
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
let account=null, count=0, fail=false, calls=0;
const field={kind:"field-reference",name:"reorderLevel"};
globalThis.__alertsDb={product:{fields:{reorderLevel:field},count:async ({where})=>{
  calls++;
  assert.equal(where.isActive,true);assert.equal(where.OR[1].stockQuantity.lte,field);
  if(fail)throw Error("Database unavailable");return count;
}}};
globalThis.__alertsUser=()=>account;
registerHooks({resolve(specifier,context,next){
  if(specifier==="@/lib/prisma")return {url:"data:text/javascript,export default globalThis.__alertsDb",shortCircuit:true};
  if(specifier==="@/lib/stockflow/authorization")return {url:"data:text/javascript,export async function getCurrentUser(){return globalThis.__alertsUser()}",shortCircuit:true};
  if(specifier==="@/lib/stockflow/alert-query")return {url:new URL("../lib/stockflow/alert-query.ts",import.meta.url).href,shortCircuit:true};
  return next(specifier,context);
}});
const {GET}=await import("../app/api/stockflow/alerts/route.ts");
test("alert endpoint requires authentication and reports only the count without caching",async()=>{
  const response=await GET();
  assert.equal(response.status,401);assert.equal(calls,0);
  account={id:"user",role:"EMPLOYEE"};count=2;
  const ok=await GET();assert.equal(ok.status,200);assert.deepEqual(await ok.json(),{count:2});assert.match(ok.headers.get("Cache-Control"),/no-store/);
  count=0;assert.deepEqual(await (await GET()).json(),{count:0});
  fail=true;assert.equal((await GET()).status,503);
});
