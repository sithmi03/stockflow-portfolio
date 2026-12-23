import {test} from "node:test";
import assert from "node:assert/strict";
import {validEmail,usablePassword,strongPassword,sessionIsCurrent,parseBusinessSettings,registrationAllowed} from "../lib/stockflow/account-policy.ts";
test("legacy passwords stay usable; new passwords respect bcrypt's byte ceiling",()=>{
  assert.equal(usablePassword("A1234567890!"),true);
  assert.equal(strongPassword("A1234567890!"),false);
  assert.equal(strongPassword("a very long passphrase"),true);
  assert.equal(strongPassword("🎈".repeat(18)),true);
  assert.equal(strongPassword("🎈".repeat(19)),false);
  assert.equal(usablePassword(""),false);
});
test("session versions and active status must match",()=>{
  const user={id:"u1",sessionVersion:2,isActive:true};
  assert.equal(sessionIsCurrent("u1",2,user),true);
  for(const [id,v,u] of [["u1",1,user],["u2",2,user],["u1",undefined,user],["u1","2",user],["u1",2,{...user,isActive:false}],["u1",2,null]])
    assert.equal(sessionIsCurrent(id,v,u),false);
});
test("public registration is closed in production unless enabled explicitly",()=>{
  assert.equal(registrationAllowed(undefined,"development"),true);
  assert.equal(registrationAllowed(undefined,"production"),false);
  assert.equal(registrationAllowed("true","production"),true);
  assert.equal(registrationAllowed("false","development"),false);
});
test("business settings validate names, email and reorder level",()=>{
  const f=new FormData();f.set("businessName"," Test shop ");f.set("defaultReorderLevel","12");
  assert.deepEqual(parseBusinessSettings(f),{businessName:"Test shop",contactEmail:null,phone:null,address:null,defaultReorderLevel:12});
  f.set("contactEmail","shop@example.com");assert.equal(parseBusinessSettings(f).contactEmail,"shop@example.com");
  for(const level of ["","-1","2.5","2147483648","1e3"]){f.set("defaultReorderLevel",level);assert.throws(()=>parseBusinessSettings(f));}
  f.set("defaultReorderLevel","0");assert.equal(parseBusinessSettings(f).defaultReorderLevel,0);
  f.set("contactEmail","not an email");assert.throws(()=>parseBusinessSettings(f));
  assert.equal(validEmail("user@example.com"),true);assert.equal(validEmail("user@example"),false);
});
