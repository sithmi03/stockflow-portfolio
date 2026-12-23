// Local logic tests. This fake database models commit/rollback; it does not
// test PostgreSQL locks, Prisma query validation, authentication, or the UI.
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
const moneyUrl = new URL("../lib/stockflow/commerce-money.ts", import.meta.url).href;
registerHooks({resolve(specifier, context, next) {
  if (specifier === "./commerce-money") return {url:moneyUrl,shortCircuit:true};
  if (specifier === "next/cache") return {url:"data:text/javascript,export function revalidatePath(){}",shortCircuit:true};
  if (specifier === "@/lib/stockflow/authorization") return {url:"data:text/javascript,export async function requireAdmin(){return {id:'admin'}};export const requireUser=requireAdmin;",shortCircuit:true};
  if (specifier === "@/lib/prisma") return {url:"data:text/javascript,export default { $transaction: (...a) => globalThis.__phase8Db.$transaction(...a) }",shortCircuit:true};
  return next(specifier,context);
}});
const { createPurchaseOrder, updatePurchaseOrder, completeSale } = await import("../lib/stockflow/commerce-actions.ts");
let state;
function reset(){
  state={products:[{id:"p1",name:"Mouse",sku:"M1",stock:0,isActive:true,cost:1000,selling:1500},{id:"p2",name:"Keyboard",sku:"K1",stock:0,isActive:true,cost:2000,selling:3000}],orders:[],sales:[],movements:[]};
}
function prismaFor(d){
  const duplicate=()=>Object.assign(new Error("duplicate"),{code:"P2002"});
  return {
    businessSettings:{findUnique:async()=>({businessName:"Test Shop",contactEmail:"shop@example.com",phone:null,address:null})},
    supplier:{findFirst:async({where})=>where.id==="s1"?{id:"s1",name:"Tech Supplies"}:null},
    product:{
      findMany:async({where})=>d.products.filter(p=>where.id.in.includes(p.id)&&p.isActive).map(p=>({...p,costPrice:p.cost,sellingPrice:p.selling})),
      updateMany:async({where,data})=>{
        const p=d.products.find(p=>p.id===where.id&&p.isActive);
        if(!p||("gte" in where.stockQuantity&&p.stock<where.stockQuantity.gte)||("lte" in where.stockQuantity&&p.stock>where.stockQuantity.lte))return {count:0};
        p.stock+=(data.stockQuantity.increment??0)-(data.stockQuantity.decrement??0);
        return {count:1};
      },
    },
    purchaseOrder:{
      create:async({data})=>{if(d.orders.some(o=>o.id===data.id))throw duplicate();const o={...data,status:"PENDING",items:data.items.create};d.orders.push(o);return o;},
      updateMany:async({where,data})=>{const o=d.orders.find(o=>o.id===where.id&&o.status===where.status);if(!o)return {count:0};Object.assign(o,data);return {count:1};},
      findUnique:async({where})=>d.orders.find(o=>o.id===where.id)??null,
    },
    sale:{create:async({data})=>{if(d.sales.some(s=>s.id===data.id))throw duplicate();d.sales.push({...data,items:data.items.create});}},
    stockMovement:{create:async({data})=>{d.movements.push(data);}},
  };
}
globalThis.__phase8Db={$transaction:async fn=>{const draft=structuredClone(state);const result=await fn(prismaFor(draft));state=draft;return result;}};
const initial={success:false,message:""};
const makeData=fields=>{const f=new FormData();for(const [k,v] of Object.entries(fields))f.set(k,typeof v==="string"?v:JSON.stringify(v));return f;};
const poId="12345678-1234-4123-8123-123456789abc";
const cancelId="12345679-1234-4123-8123-123456789abc";
const saleId="22345678-1234-4123-8123-123456789abc";
const tooManyId="22345679-1234-4123-8123-123456789abc";
test("purchase, receipt once, cancellation, sale and rollback",async()=>{
  reset();
  let r=await createPurchaseOrder(initial,makeData({requestId:poId,supplierId:"s1",lines:[{productId:"p1",quantity:"20",unitCost:"1000"},{productId:"p2",quantity:"10",unitCost:"2000"}]}));
  assert.equal(r.success,true);assert.equal(state.products[0].stock,0);assert.equal(state.orders[0].total,"40000.00");
  r=await updatePurchaseOrder(initial,makeData({id:poId,operation:"receive"}));
  assert.equal(r.success,true);assert.deepEqual(state.products.map(p=>p.stock),[20,10]);assert.equal(state.movements.length,2);
  r=await updatePurchaseOrder(initial,makeData({id:poId,operation:"receive"}));
  assert.equal(r.success,false);assert.deepEqual(state.products.map(p=>p.stock),[20,10]);
  r=await createPurchaseOrder(initial,makeData({requestId:cancelId,supplierId:"s1",lines:[{productId:"p1",quantity:"10",unitCost:"1000"}]}));
  assert.equal(r.success,true);
  r=await updatePurchaseOrder(initial,makeData({id:cancelId,operation:"cancel"}));
  assert.equal(r.success,true);assert.equal(state.orders[1].status,"CANCELLED");assert.equal(state.products[0].stock,20);
  r=await completeSale(initial,makeData({requestId:saleId,lines:[{productId:"p1",quantity:"5",unitPrice:"1"}]}));
  assert.equal(r.success,true);assert.equal(state.products[0].stock,15);assert.equal(state.sales[0].total,"7500.00");assert.equal(state.sales[0].issuerName,"Test Shop");assert.equal(state.sales[0].issuerEmail,"shop@example.com");assert.equal(state.movements.length,3);
  r=await completeSale(initial,makeData({requestId:saleId,lines:[{productId:"p1",quantity:"5"}]}));
  assert.equal(r.success,false);assert.equal(state.products[0].stock,15);
  r=await completeSale(initial,makeData({requestId:tooManyId,lines:[{productId:"p1",quantity:"2"},{productId:"p2",quantity:"11"}]}));
  assert.equal(r.success,false);assert.deepEqual(state.products.map(p=>p.stock),[15,10]);assert.equal(state.sales.length,1);assert.equal(state.movements.length,3);
});
test("receipt of archived line rolls back earlier stock and order status",async()=>{
  reset();
  const r=await createPurchaseOrder(initial,makeData({requestId:poId,supplierId:"s1",lines:[{productId:"p1",quantity:"2",unitCost:"1000"},{productId:"p2",quantity:"2",unitCost:"2000"}]}));
  assert.equal(r.success,true);state.products[1].isActive=false;
  const result=await updatePurchaseOrder(initial,makeData({id:poId,operation:"receive"}));
  assert.equal(result.success,false);assert.equal(state.orders[0].status,"PENDING");assert.equal(state.products[0].stock,0);assert.equal(state.movements.length,0);
});
