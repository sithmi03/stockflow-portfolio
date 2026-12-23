import AuthScreen from "@/components/stockflow/auth-screen";
import { registrationAllowed } from "@/lib/stockflow/account-policy";
import { isDemoEnabled } from "@/lib/stockflow/demo-policy";
export default function Page() { return <AuthScreen demoOpen={isDemoEnabled()} registrationOpen={registrationAllowed(process.env.STOCKFLOW_ALLOW_REGISTRATION,process.env.NODE_ENV)} />; }
