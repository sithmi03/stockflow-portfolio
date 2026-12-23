import {test} from "node:test";
import assert from "node:assert/strict";
import {stockStatus,stockAlerts,stockPeriod,inventorySummary} from "../lib/stockflow/inventory-analytics.ts";
const product=(id,stockQuantity,reorderLevel=10,isActive=true)=>({id,name:"Product "+id,sku:id,category:"Electronics",supplier:"Supplier",stockQuantity,reorderLevel,isActive});
test("zero quantity and equality with reorder level trigger alerts; archived excluded",()=>{
  const products=[product("a",0,0),product("b",10,10),product("c",11,10),product("d",0,10,false)];
  assert.equal(stockStatus(products[0]),"Out of stock");
  assert.equal(stockStatus(products[1]),"Low stock");
  assert.equal(stockStatus(products[2]),"In stock");
  assert.deepEqual(stockAlerts(products).map(p=>p.id),["a","b"]);
  assert.deepEqual(stockAlerts([{...products[0],stockQuantity:1},{...products[1],stockQuantity:11}]),[]);
});
test("real sales and stock summaries include archived historical sales but exclude archived inventory",()=>{
  const products=[product("a",0),product("b",15),product("c",5),product("d",0,10,false)];
  const result=inventorySummary(products,[{productId:"a",quantity:20},{productId:"d",quantity:3},{productId:"a",quantity:2}],[{type:"STOCK_IN",quantity:20},{type:"STOCK_OUT",quantity:20}]);
  assert.equal(result.activeCount,3);assert.equal(result.totalUnits,20);
  assert.equal(result.unitsSold,25);assert.equal(result.inbound,20);assert.equal(result.outbound,20);
  assert.equal(result.outCount,1);assert.equal(result.lowCount,1);assert.equal(result.healthyCount,1);
  assert.deepEqual(result.bestSellers.map(s=>[s.product.id,s.quantity]),[["a",22],["d",3]]);
  assert.deepEqual(result.unsold.map(p=>p.id),["b","c"]);
  assert.deepEqual(result.categories,[{name:"Electronics",products:3,units:20,alerts:2}]);
});
test("Colombo rolling calendar period includes today",()=>{
  const range=stockPeriod(Date.parse("2026-12-22T19:00:00Z"),7);
  assert.equal(range.start.toISOString(),"2026-12-16T18:30:00.000Z");
  assert.equal(range.end.toISOString(),"2026-12-22T19:00:00.001Z");
});
test("empty dataset remains zero with no phantom records",()=>{
  const r=inventorySummary([],[],[]);
  assert.equal(r.activeCount,0);assert.equal(r.totalUnits,0);assert.equal(r.unitsSold,0);
  assert.deepEqual(r.alerts,[]);assert.deepEqual(r.bestSellers,[]);
});
