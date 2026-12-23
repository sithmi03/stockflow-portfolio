import AuthScreen from "@/components/stockflow/auth-screen";
import { registrationAllowed } from "@/lib/stockflow/account-policy";
export default function Page() { return <AuthScreen register registrationOpen={registrationAllowed(process.env.STOCKFLOW_ALLOW_REGISTRATION,process.env.NODE_ENV)} />; }
