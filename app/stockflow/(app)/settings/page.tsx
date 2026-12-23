import { Suspense } from "react";
import { requireUser } from "@/lib/stockflow/authorization";
import { getBusinessSettings } from "@/lib/stockflow/business-settings";
import { registrationAllowed } from "@/lib/stockflow/account-policy";
import SettingsView from "@/components/stockflow/settings-ui";
async function Content(){
  const user=await requireUser();
  const settings=user.role==="ADMIN"?await getBusinessSettings():null;
  return <SettingsView account={{name:user.name,email:user.email,role:user.role}} business={settings} registrationOpen={registrationAllowed(process.env.STOCKFLOW_ALLOW_REGISTRATION,process.env.NODE_ENV)}/>;
}
export default function Page(){return <Suspense fallback={<p className="text-sm text-slate-400">Loading settings…</p>}><Content/></Suspense>;}
