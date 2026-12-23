import {test} from "node:test";
import assert from "node:assert/strict";
import {amountInput,currency,validateExpenseDate,reportWindow,buildFinanceReport} from "../lib/stockflow/finance.ts";
test("positive exact decimal and signed money",()=>{
  assert.equal(amountInput("1000.1"),"1000.10");
  assert.equal(currency("-0.50"),"−LKR 0.50");
  assert.equal(currency("99999999999999.99"),"LKR 99,999,999,999,999.99");
  for(const input of ["0","-1","1.005","1e2","10000000000"])assert.equal(amountInput(input),null);
});
test("local calendar date checks",()=>{
  const now=Date.parse("2026-12-22T19:00:00Z"); // Dec 23 in Colombo
  assert.equal(validateExpenseDate("2026-12-23",now)?.toISOString(),"2026-12-23T00:00:00.000Z");
  assert.equal(validateExpenseDate("2026-12-24",now),null);
  assert.equal(validateExpenseDate("2026-02-30",now),null);
});
test("month boundary uses Asia/Colombo for sales and date-only expense records",()=>{
  const range=reportWindow(Date.parse("2026-12-01T08:00:00Z"),3);
  assert.equal(range.saleStart.toISOString(),"2026-09-30T18:30:00.000Z");
  assert.equal(range.expenseStart.toISOString(),"2026-10-01T00:00:00.000Z");
  assert.equal(range.saleEnd.toISOString(),"2026-12-31T18:30:00.000Z");
  const data=buildFinanceReport(range.buckets,[
    {createdAt:new Date("2026-11-30T18:29:59Z"),total:"1500.00",items:[{unitCost:"1000.00",quantity:1}]},
    {createdAt:new Date("2026-11-30T18:30:00Z"),total:"30000.00",items:[{unitCost:"1000.00",quantity:20}]},
  ],[{occurredOn:new Date("2026-12-01T00:00:00Z"),category:"RENT",amount:"2500.00"}]);
  assert.equal(data.rows[1].net,"500.00");
  assert.equal(data.rows[2].revenue,"30000.00");
  assert.equal(data.rows[2].cogs,"20000.00");
  assert.equal(data.rows[2].gross,"10000.00");
  assert.equal(data.rows[2].expenses,"2500.00");
  assert.equal(data.rows[2].net,"7500.00");
  assert.equal(data.total.net,"8000.00");
  assert.deepEqual(data.categories,[{category:"RENT",amount:"2500.00"}]);
});
test("no sales with expense produces negative operating profit",()=>{
  const range=reportWindow(Date.parse("2026-12-23T00:00:00Z"),1);
  const data=buildFinanceReport(range.buckets,[],[{occurredOn:new Date("2026-12-15T00:00:00Z"),category:"OTHER",amount:"0.25"}]);
  assert.equal(data.total.net,"-0.25");
  assert.equal(data.total.gross,"0.00");
});
