import {test} from "node:test";
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
const rows=new Map();
let unavailable=false;
globalThis.__throttleDb={authThrottle:{
  deleteMany:async()=>({count:0}),
  upsert:async ({where,create,update})=>{
    if(unavailable)throw Error("unavailable");
    const attempts=rows.has(where.id)?rows.get(where.id)+update.attempts.increment:create.attempts;
    rows.set(where.id,attempts);return {attempts};
  }
}};
registerHooks({resolve(specifier,context,next){
  if(specifier==="@/lib/prisma")return {url:"data:text/javascript,export default globalThis.__throttleDb",shortCircuit:true};
  return next(specifier,context);
}});
const {takeAttempt,throttleKey}=await import("../lib/stockflow/security-throttle.ts");
test("key changes by account, purpose, secret and ten-minute window",()=>{
  const t=1200001,k=throttleKey("login","a@example.com",t,"secret");
  assert.equal(k.id.length,64);
  assert.equal(k.expiresAt.getTime(),1800000);
  assert.equal(k.id,throttleKey("login","a@example.com",t+1,"secret").id);
  for(const args of [["signup","a@example.com",t,"secret"],["login","b@example.com",t,"secret"],["login","a@example.com",t+600000,"secret"],["login","a@example.com",t,"different"]])
    assert.notEqual(k.id,throttleKey(...args).id);
});
test("persistent account and purpose limits allow only configured attempts; failures deny attempts",async()=>{
  process.env.AUTH_SECRET="test-only-not-a-real-secret";
  const all=await Promise.all(Array.from({length:12},()=>takeAttempt("login","a@example.com",10)));
  assert.equal(all.filter(Boolean).length,10);
  assert.equal(await takeAttempt("login","b@example.com",10),true);
  assert.equal(await takeAttempt("signup","a@example.com",3),true);
  unavailable=true;assert.equal(await takeAttempt("login","c@example.com",10),false);
  unavailable=false;delete process.env.AUTH_SECRET;delete process.env.NEXTAUTH_SECRET;
  assert.equal(await takeAttempt("login","c@example.com",10),false);
});
