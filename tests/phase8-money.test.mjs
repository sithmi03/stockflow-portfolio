import { test } from "node:test";
import assert from "node:assert/strict";
import { priceCents, validQuantity, decimalString, formatMoney, parseLines, sumLines } from "../lib/stockflow/commerce-money.ts";
test("exact price and total arithmetic", () => {
  assert.equal(priceCents("0.10"), BigInt(10));
  assert.equal(sumLines([{quantity:3,unitPrice:"0.10"},{quantity:1,unitPrice:"0.20"}]), "0.50");
  assert.equal(decimalString(BigInt(150000)), "1500.00");
  assert.equal(formatMoney("1234.50"), "LKR 1,234.50");
  assert.equal(priceCents("9999999999.99"), BigInt("999999999999"));
});
test("reject invalid quantities and pricing", () => {
  for (const value of ["0","-1","1.5","1e2","1000001"]) assert.equal(validQuantity(value), null);
  for (const value of ["-2","NaN","1e3","1.005","10000000000"]) assert.equal(priceCents(value), null);
});
test("parse multiple items, normalize decimal and reject duplicated products", () => {
  const data=[{productId:"b",quantity:"2",unitCost:"3.5"},{productId:"a",quantity:"3",unitCost:"1"}];
  assert.deepEqual(parseLines(JSON.stringify(data),true),[
    {productId:"a",quantity:3,unitCost:"1.00"},{productId:"b",quantity:2,unitCost:"3.50"}
  ]);
  assert.throws(()=>parseLines(JSON.stringify([data[0],data[0]]),true));
  assert.throws(()=>parseLines("[]",false));
  assert.throws(()=>parseLines(JSON.stringify([{productId:"a",quantity:"-1"}]),false));
});
test("sale ignores any client-supplied unit price", () => {
  assert.deepEqual(parseLines(JSON.stringify([{productId:"a",quantity:"2",unitPrice:"0",unitCost:"0"}]),false),[{productId:"a",quantity:2}]);
});
