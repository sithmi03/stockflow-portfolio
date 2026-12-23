import {test} from "node:test";
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {localToday} from "../lib/stockflow/finance.ts";
registerHooks({resolve(specifier,context,next){
  if(specifier==="next/cache")return {url:"data:text/javascript,export function revalidatePath(){}",shortCircuit:true};
  if(specifier==="@/lib/stockflow/authorization")return {url:"data:text/javascript,export async function requireAdmin(){return {id:'admin'}}",shortCircuit:true};
  if(specifier==="@/lib/prisma")return {url:"data:text/javascript,export default {expense:globalThis.__phase9Expense}",shortCircuit:true};
  if(specifier==="./finance")return {url:new URL("../lib/stockflow/finance.ts",import.meta.url).href,shortCircuit:true};
  return next(specifier,context);
}});
const records=[];
globalThis.__phase9Expense={
  create:async({data})=>{if(records.some(r=>r.id===data.id))throw Object.assign(Error("duplicate"),{code:"P2002"});records.push({...data,voidedAt:null});},
  updateMany:async({where,data})=>{const r=records.find(r=>r.id===where.id&&r.voidedAt===null);if(!r)return {count:0};Object.assign(r,data);return {count:1};},
};
const {createExpense,voidExpense}=await import("../lib/stockflow/expense-actions.ts");
function form(fields){const f=new FormData();for(const [k,v] of Object.entries(fields))f.set(k,v);return f;}
const initial={success:false,message:""};
const id="12345678-1234-4123-8123-123456789abc";
test("record expense once, validate amount and preserve void audit",async()=>{
  const data={requestId:id,category:"RENT",description:"Office rent",amount:"2500",occurredOn:localToday(Date.now())};
  const result=await createExpense(initial,form(data));assert.equal(result.success,true);
  assert.equal(records[0].amount,"2500.00");
  assert.equal((await createExpense(initial,form(data))).success,false);
  assert.equal(records.length,1);
  const invalid=await createExpense(initial,form({...data,amount:"-1"}));assert.equal(invalid.success,false);
  const correction=await voidExpense(initial,form({id,reason:"Duplicate invoice entry"}));assert.equal(correction.success,true);
  assert.equal(records[0].voidReason,"Duplicate invoice entry");assert.equal(records[0].voidedById,"admin");
  assert.equal((await voidExpense(initial,form({id,reason:"Second void"}))).success,false);
  assert.equal(records[0].amount,"2500.00");
});
