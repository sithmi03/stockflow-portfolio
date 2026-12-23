"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Boxes } from "lucide-react";
import { button, input } from "./ui";
import { demoLoginAction, loginAction, registerAction } from "@/lib/stockflow/auth-actions";

export default function AuthScreen({ register = false, registrationOpen = true, demoOpen = false }: { register?: boolean; registrationOpen?: boolean; demoOpen?: boolean }) {
  const [state, formAction, pending] = useActionState(register ? registerAction : loginAction, { message: "", success: false });
  const [demoState, demoAction, demoPending] = useActionState(demoLoginAction, { message: "", success: false });
  return (
    <main className="grid min-h-screen bg-[#0b0d17] bg-[radial-gradient(circle_at_75%_-10%,#2b2468,transparent_45%),radial-gradient(circle_at_10%_110%,#0f3d43,transparent_40%)] text-slate-100 [color-scheme:dark] lg:grid-cols-2">
      <section className="hidden flex-col justify-between border-r border-white/10 p-12 text-white lg:flex">
        <b className="flex items-center gap-2 text-xl"><Boxes className="text-indigo-300" />StockFlow</b>
        <p className="max-w-md text-4xl font-semibold leading-tight">Know what is on the shelf, and what to order next.</p>
        <span />
      </section>
      <section className="flex items-center justify-center p-6">
        {register&&!registrationOpen?<div className="w-full max-w-sm space-y-4"><h1 className="text-2xl font-semibold">Account requests are closed</h1><p className="text-sm text-slate-400">Contact your administrator for access.</p><Link href="/stockflow/login" className="text-indigo-300 underline">Back to sign in</Link></div>:<div className="w-full max-w-sm space-y-5"><form action={formAction} className="space-y-4">
          <h1 className="text-2xl font-semibold">{register ? "Create your account" : "Sign in to StockFlow"}</h1>
          {register && <p className="text-sm text-slate-400">Employee accounts need administrator approval.</p>}
          {register && <label className="block space-y-1 text-sm font-medium">Full name<input name="name" autoComplete="name" required maxLength={100} className={input} /></label>}
          <label className="block space-y-1 text-sm font-medium">Email<input name="email" type="email" autoComplete="email" maxLength={254} required className={input} /></label>
          <label className="block space-y-1 text-sm font-medium">Password<input name="password" type="password" autoComplete={register ? "new-password" : "current-password"} minLength={register ? 15 : undefined} maxLength={72} required className={input} /></label>
          {register&&<p className="text-xs text-slate-400">Use at least 15 characters and at most 72 UTF-8 bytes.</p>}
          {state.message && <p role="status" className={`rounded-md p-3 text-sm ${state.success ? "bg-emerald-400/15 text-emerald-300" : "bg-rose-400/15 text-rose-300"}`}>{state.message}</p>}
          <button type="submit" disabled={pending} className={`${button} w-full disabled:opacity-50`}>{pending ? "Please wait…" : register ? "Request account" : "Sign in"}</button>
          {(register||registrationOpen)&&<p className="text-sm text-slate-400">{register ? "Already registered? " : "New here? "}
            <Link className="font-medium text-indigo-300 underline" href={register ? "/stockflow/login" : "/stockflow/register"}>{register ? "Sign in" : "Create an account"}</Link>
          </p>}
        </form>
        {!register && demoOpen && <form action={demoAction} className="space-y-3 border-t border-white/10 pt-5">
          <button type="submit" disabled={demoPending || pending} className="w-full rounded-xl border border-indigo-400/40 bg-indigo-500/10 px-4 py-3 text-sm font-semibold text-indigo-200 hover:bg-indigo-500/20 disabled:opacity-50">{demoPending ? "Opening demo…" : "Try Live Demo"}</button>
          <p className="text-center text-xs text-slate-400">Explore sample inventory and reports. No account required.</p>
          {demoState.message && <p role="status" className="rounded-lg bg-rose-400/15 p-3 text-sm text-rose-300">{demoState.message}</p>}
        </form>}
        </div>}
      </section>
    </main>
  );
}
