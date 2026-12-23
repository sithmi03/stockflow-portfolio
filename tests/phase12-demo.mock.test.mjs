// Exercises the real Auth.js callback code and authorization/server actions with
// fake framework and database boundaries. No real credentials or DB are used.
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

const source = new URL("../lib/stockflow/", import.meta.url);
const auth = new URL("../auth.ts", import.meta.url).href;
const authorization = new URL("authorization.ts", source).href;
const mock = (code) => ({ url: "data:text/javascript," + encodeURIComponent(code), shortCircuit: true });
let session, account, dbCalls = 0;
globalThis.__demoTest = {
  session: () => session,
  account: () => account,
  db: () => { dbCalls++; return account; },
  config: null,
  signIn: null,
};
registerHooks({resolve(specifier, context, next) {
  if (specifier === "@/auth") return {url:auth,shortCircuit:true};
  if (specifier === "@/lib/stockflow/authorization") return {url:authorization,shortCircuit:true};
  if (specifier === "@/lib/prisma") return mock("export default { user:{findUnique: async()=>globalThis.__demoTest.db()}, $transaction:()=>{throw Error('Unexpected database access')} }");
  if (specifier === "next-auth") return mock("export class AuthError extends Error{}; export default function NextAuth(config){globalThis.__demoTest.config=config;return {auth:async()=>globalThis.__demoTest.session(),signIn:async(...args)=>{globalThis.__demoTest.signIn=args},signOut:async()=>{}}}");
  if (specifier === "next-auth/providers/credentials") return mock("export default function Credentials(config){return config}");
  if (specifier === "bcryptjs") return mock("export async function compare(){return true};export async function hash(){return 'fake'}");
  if (specifier === "react") return mock("export const cache=(fn)=>fn");
  if (specifier === "next/navigation") return mock("export function redirect(path){throw Error('REDIRECT:'+path)};export function notFound(){throw Error('FORBIDDEN')}");
  if (specifier === "next/cache") return mock("export function revalidatePath(){}");
  if (specifier.endsWith("security-throttle")) return mock("export async function takeAttempt(){return true}");
  if (specifier.startsWith("@/lib/stockflow/")) return {url:new URL(specifier.slice("@/lib/stockflow/".length)+".ts",source).href,shortCircuit:true};
  if (specifier.startsWith("./") && !specifier.endsWith(".ts") && context.parentURL?.startsWith(source.href)) return {url:new URL(specifier+".ts",source).href,shortCircuit:true};
  return next(specifier,context);
}});

await import(auth);
const {getCurrentUser, requireViewer, requireUser, requireAdmin, requireReportViewer} = await import(authorization);
const {DEMO_PROVIDER, DEMO_ID, demoEnabled, isDemoModule} = await import(new URL("demo-policy.ts",source));
const {demoLoginAction, registerAction, setEmployeeStatus} = await import(new URL("auth-actions.ts",source));
const {catalogAction} = await import(new URL("catalog-actions.ts",source));
const {recordStock} = await import(new URL("stock-actions.ts",source));
const {createPurchaseOrder, updatePurchaseOrder, completeSale} = await import(new URL("commerce-actions.ts",source));
const {createExpense, voidExpense} = await import(new URL("expense-actions.ts",source));
const {saveProfile, saveBusiness, changePassword} = await import(new URL("settings-actions.ts",source));
const config = globalThis.__demoTest.config;
const provider = config.providers.find(p=>p.id===DEMO_PROVIDER);
const enable = () => {process.env.STOCKFLOW_ENABLE_DEMO="true";process.env.STOCKFLOW_ALLOW_REGISTRATION="false";};
const state={message:"",success:false}, data=new FormData();

test("public demo is strictly opt-in and requires closed registration", async()=>{
  for(const [enabled,reg] of [[undefined,"false"],["false","false"],["true",undefined],["true","true"],["TRUE","false"]]){
    assert.equal(demoEnabled(enabled,reg),false);
  }
  assert.equal(demoEnabled("true","false"),true);
  process.env.STOCKFLOW_ENABLE_DEMO="false";
  assert.equal(await provider.authorize({role:"ADMIN"}),null);
  assert.equal((await demoLoginAction(state)).success,false);
  enable();
  assert.deepEqual(await provider.authorize({email:"admin@example.com",role:"ADMIN"}),{id:DEMO_ID,name:"Demo visitor"});
  await demoLoginAction(state);
  assert.equal(globalThis.__demoTest.signIn[0],DEMO_PROVIDER);
  assert.equal((await registerAction(state,data)).success,false);
});

test("JWT and session keep guest separate from database identity; client update cannot elevate guest", async()=>{
  enable();
  const guest=await provider.authorize({});
  let token=await config.callbacks.jwt({token:{stockflowUserId:"admin",stockflowSessionVersion:5},user:guest,account:{provider:DEMO_PROVIDER}});
  assert.equal(token.stockflowDemo,true);
  assert.equal(token.stockflowUserId,null);
  assert.equal(token.stockflowSessionVersion,null);
  token=await config.callbacks.jwt({token,trigger:"update",session:{stockflowDemo:false,stockflowUserId:"admin",stockflowSessionVersion:5,role:"ADMIN"}});
  assert.equal(token.stockflowDemo,true);
  session=await config.callbacks.session({session:{},token});
  assert.deepEqual(await getCurrentUser(),{name:"Demo visitor",role:"DEMO"});
  assert.equal(dbCalls,0);
  token=await config.callbacks.jwt({token,user:{id:"admin",sessionVersion:5},account:{provider:"credentials"}});
  assert.equal(token.stockflowDemo,false);
  assert.equal(token.stockflowUserId,"admin");
  assert.equal(token.stockflowSessionVersion,5);
});

test("guest can read approved pages, but staff and administrator guards deny access", async()=>{
  enable(); session={stockflowDemo:true}; dbCalls=0;
  assert.equal((await requireViewer()).role,"DEMO");
  assert.equal((await requireReportViewer()).role,"DEMO");
  await assert.rejects(requireUser,/FORBIDDEN/);
  await assert.rejects(requireAdmin,/FORBIDDEN/);
  for(const route of ["dashboard","products","categories","inventory","analytics","reports","notifications"]) assert.equal(isDemoModule(route),true);
  for(const route of ["users","settings","suppliers","sales","sales/id","purchase-orders","expenses","movements"]) assert.equal(isDemoModule(route),false);
  assert.equal(dbCalls,0);
});

test("guest cannot invoke any existing authenticated write action directly",async()=>{
  enable(); session={stockflowDemo:true}; dbCalls=0;
  for(const action of [catalogAction,recordStock,createPurchaseOrder,updatePurchaseOrder,completeSale,createExpense,voidExpense,saveProfile,saveBusiness,changePassword]){
    await assert.rejects(()=>action(state,data),/FORBIDDEN/,action.name);
  }
  await assert.rejects(()=>setEmployeeStatus(data),/FORBIDDEN/);
  assert.equal(dbCalls,0);
});

test("disabling demo invalidates guest sessions and no anonymous access is granted",async()=>{
  enable(); session={stockflowDemo:true}; process.env.STOCKFLOW_ENABLE_DEMO="false";
  assert.equal(await getCurrentUser(),null);
  await assert.rejects(requireViewer,/REDIRECT:/);
  assert.equal(await provider.authorize({}),null);
  session=null;
  assert.equal(await getCurrentUser(),null);
  await assert.rejects(requireUser,/REDIRECT:/);
});

test("existing employee and admin permissions and session version checks are preserved",async()=>{
  enable();
  session={stockflowUserId:"u1",stockflowSessionVersion:3};
  account={id:"u1",name:"Staff",email:"staff@example.com",role:"EMPLOYEE",isActive:true,sessionVersion:3};
  assert.equal((await requireUser()).role,"EMPLOYEE");
  await assert.rejects(requireAdmin,/FORBIDDEN/);
  await assert.rejects(requireReportViewer,/FORBIDDEN/);
  account.role="ADMIN";
  assert.equal((await requireAdmin()).role,"ADMIN");
  assert.equal((await requireReportViewer()).role,"ADMIN");
  account.sessionVersion=4;
  assert.equal(await getCurrentUser(),null);
  account.sessionVersion=3;
  account.isActive=false;
  assert.equal(await getCurrentUser(),null);
});
