"use client";
import { useActionState,useState } from "react";
import { UserRound, Building2, ShieldCheck, LockKeyhole } from "lucide-react";
import { saveProfile,saveBusiness,changePassword } from "@/lib/stockflow/settings-actions";
import { Title,button,input,panel } from "./ui";
type Account={name:string;email:string;role:"ADMIN"|"EMPLOYEE"};
type Business={businessName:string;contactEmail:string|null;phone:string|null;address:string|null;defaultReorderLevel:number};
type State={message:string;success:boolean};
const initial:State={message:"",success:false};
function Feedback({state}:{state:State}){
  return state.message?<p role="status" className={`rounded-xl p-3 text-sm ${state.success?"bg-emerald-400/15 text-emerald-300":"bg-rose-400/15 text-rose-300"}`}>{state.message}</p>:null;
}
function Profile({account}:{account:Account}){
  const [name,setName]=useState(account.name);
  const [state,action,pending]=useActionState(saveProfile,initial);
  return <form action={action} className={`${panel} space-y-4`}>
    <div className="flex items-center gap-3"><span className="rounded-xl bg-indigo-400/15 p-2.5 text-indigo-300"><UserRound size={20}/></span><div><h2 className="font-semibold">Your profile</h2><p className="text-xs text-slate-400">Update your display name.</p></div></div>
    <label className="block space-y-1 text-sm">Full name<input name="name" value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={100} required className={input}/></label>
    <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1 text-sm"><p>Email</p><p className="break-all rounded-xl border border-white/10 bg-black/10 p-2.5 text-slate-300">{account.email}</p></div><div className="space-y-1 text-sm"><p>Role</p><p className="rounded-xl border border-white/10 bg-black/10 p-2.5 text-slate-300">{account.role==="ADMIN"?"Administrator":"Employee"}</p></div></div>
    <Feedback state={state}/><button disabled={pending} className={`${button} disabled:opacity-50`}>{pending?"Saving…":"Save profile"}</button>
  </form>;
}
function BusinessForm({settings}:{settings:Business}){
  const [state,action,pending]=useActionState(saveBusiness,initial);
  const [data,setData]=useState({businessName:settings.businessName,contactEmail:settings.contactEmail??"",phone:settings.phone??"",address:settings.address??"",defaultReorderLevel:String(settings.defaultReorderLevel)});
  const update=(name:keyof typeof data,value:string)=>setData(d=>({...d,[name]:value}));
  return <form action={action} className={`${panel} space-y-4`}>
    <div className="flex items-center gap-3"><span className="rounded-xl bg-indigo-400/15 p-2.5 text-indigo-300"><Building2 size={20}/></span><div><h2 className="font-semibold">Business settings</h2><p className="text-xs text-slate-400">Applied to future invoices and new products.</p></div></div>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="space-y-1 text-sm">Business name<input name="businessName" required minLength={2} maxLength={100} className={input} value={data.businessName} onChange={e=>update("businessName",e.target.value)}/></label>
      <label className="space-y-1 text-sm">Contact email (optional)<input name="contactEmail" type="email" maxLength={254} className={input} value={data.contactEmail} onChange={e=>update("contactEmail",e.target.value)}/></label>
      <label className="space-y-1 text-sm">Phone (optional)<input name="phone" type="tel" maxLength={50} className={input} value={data.phone} onChange={e=>update("phone",e.target.value)}/></label>
      <label className="space-y-1 text-sm">Default reorder level<input name="defaultReorderLevel" required type="number" min="0" max="2147483647" step="1" className={input} value={data.defaultReorderLevel} onChange={e=>update("defaultReorderLevel",e.target.value)}/></label>
      <label className="col-span-full space-y-1 text-sm">Business address (optional)<textarea name="address" maxLength={300} rows={3} className={input} value={data.address} onChange={e=>update("address",e.target.value)}/></label>
    </div>
    <div className="grid gap-3 sm:grid-cols-2"><div className="text-sm text-slate-400">Currency <span className="ml-2 font-medium text-slate-200">LKR</span></div><div className="text-sm text-slate-400">Time zone <span className="ml-2 font-medium text-slate-200">Asia/Colombo</span></div></div>
    <Feedback state={state}/><button className={`${button} disabled:opacity-50`} disabled={pending}>{pending?"Saving…":"Save business settings"}</button>
  </form>;
}
function PasswordForm(){
  const [state,action,pending]=useActionState(changePassword,initial);
  return <form action={action} className={`${panel} space-y-4`}>
    <div className="flex items-center gap-3"><span className="rounded-xl bg-emerald-400/15 p-2.5 text-emerald-300"><LockKeyhole size={20}/></span><div><h2 className="font-semibold">Change password</h2><p className="text-xs text-slate-400">Verify your current password first.</p></div></div>
    <label className="block space-y-1 text-sm">Current password<input className={input} type="password" name="currentPassword" autoComplete="current-password" maxLength={72} required/></label>
    <label className="block space-y-1 text-sm">New password<input className={input} type="password" name="newPassword" minLength={15} maxLength={72} autoComplete="new-password" required/></label>
    <label className="block space-y-1 text-sm">Confirm new password<input className={input} type="password" name="confirmPassword" minLength={15} maxLength={72} autoComplete="new-password" required/></label>
    <p className="text-xs text-slate-400">Use at least 15 characters and no more than 72 UTF-8 bytes. Changing the password signs you out on this and other devices.</p>
    <Feedback state={state}/><button className={`${button} disabled:opacity-50`} disabled={pending}>{pending?"Updating…":"Change password"}</button>
  </form>;
}
export default function SettingsView({account,business,registrationOpen}:{account:Account;business:Business|null;registrationOpen:boolean}){
  return <><div><Title>Settings</Title><p className="mt-1 text-sm text-slate-400">Manage your account, business information and security.</p></div>
    <div className="grid gap-4 xl:grid-cols-2"><Profile account={account}/><PasswordForm/></div>
    {business&&<BusinessForm settings={business}/>}
    <section className={panel}><div className="mb-3 flex items-center gap-2"><ShieldCheck className="text-emerald-300" size={20}/><h2 className="font-semibold">Account security</h2></div><ul className="space-y-2 text-sm text-slate-300"><li>• Passwords are stored using salted bcrypt hashes.</li><li>• Sign-in attempts are limited in short account-based windows.</li><li>• Permission checks and account activation are enforced on the server.</li><li>• Changing passwords or deactivating employees invalidates old app sessions.</li><li>• Account requests: {registrationOpen?"open, administrator approval required":"closed"}.</li></ul></section>
  </>;
}
