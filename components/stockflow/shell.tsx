"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Bell, Activity, Package, Tags, Boxes, ArrowLeftRight, Truck, ClipboardList, ShoppingCart, Wallet, BarChart3, Users, Settings, Menu, X, LogOut } from "lucide-react";
import { logoutAction } from "@/lib/stockflow/auth-actions";
import NotificationCount from "./notification-count";
import { isDemoModule } from "@/lib/stockflow/demo-policy";

const nav = [
  ["dashboard", "Dashboard", LayoutDashboard], ["notifications", "Notifications", Bell], ["products", "Products", Package], ["categories", "Categories", Tags],
  ["inventory", "Inventory", Boxes], ["movements", "Stock movements", ArrowLeftRight], ["suppliers", "Suppliers", Truck],
  ["purchase-orders", "Purchase orders", ClipboardList], ["sales", "Sales", ShoppingCart], ["expenses", "Expenses", Wallet],
  ["analytics", "Inventory analytics", Activity], ["reports", "Reports", BarChart3], ["users", "Users", Users], ["settings", "Settings", Settings],
] as const;
type User = { name: string; role: "ADMIN" | "EMPLOYEE" | "DEMO" };

export default function Shell({ children, user }: { children: React.ReactNode; user: User }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const initials = user.name.trim().split(/\s+/).slice(0,2).map(n=>n[0]?.toUpperCase()).join("");
  return (
    <div className="min-h-screen bg-[#0b0d17] bg-[radial-gradient(circle_at_75%_-10%,#2b2468,transparent_45%),radial-gradient(circle_at_10%_110%,#0f3d43,transparent_40%)] text-slate-100 [color-scheme:dark] lg:pl-60">
      <header className="flex items-center gap-3 border-b border-white/10 p-3 lg:hidden">
        <button aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Menu /></button><b>StockFlow</b>
      </header>
      {open && <button aria-label="Close navigation" className="fixed inset-0 z-20 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />}
      <aside aria-label="Main navigation" className={`fixed inset-y-0 left-0 z-30 flex w-60 flex-col overflow-y-auto border-r border-white/10 bg-[#0f1120] p-3 text-slate-400 lg:visible lg:translate-x-0 ${open ? "" : "invisible -translate-x-full"}`}>
        <div className="mb-4 flex items-center justify-between px-2 py-2 text-lg font-semibold text-white">
          <span className="flex items-center gap-2"><Boxes className="text-indigo-300" />StockFlow</span>
          <button aria-label="Close menu" className="lg:hidden" onClick={() => setOpen(false)}><X size={18} /></button>
        </div>
        <nav className="flex-1">
          {nav.filter(([slug])=>user.role==="DEMO"?isDemoModule(slug):!["users", "expenses", "reports"].includes(slug) || user.role === "ADMIN").map(([slug, label, Icon]) => {
            const active = path === `/stockflow/${slug}` || path.startsWith(`/stockflow/${slug}/`);
            return <Link key={slug} href={`/stockflow/${slug}`} aria-current={active?"page":undefined} onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${active ? "bg-indigo-500/25 font-medium text-white shadow-[inset_2px_0_#818cf8]" : "hover:bg-white/10 hover:text-white"}`}>
              <Icon size={17} className="shrink-0"/>{label}{slug==="notifications"&&<NotificationCount/>}
            </Link>;
          })}
        </nav>
        <div className="mt-4 flex items-center gap-2 border-t border-white/10 px-2 pt-4">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-indigo-500/25 text-sm font-semibold text-indigo-200">{initials}</div>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-white">{user.name}</p><p className="text-xs text-slate-400">{user.role==="ADMIN"?"Administrator":user.role==="DEMO"?"Demo · Read-only":"Employee"}</p></div>
          <form action={logoutAction}><button className="rounded-lg p-2 hover:bg-white/10 hover:text-white" title="Sign out" aria-label="Sign out"><LogOut size={17}/></button></form>
        </div>
      </aside>
      <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">{user.role==="DEMO"&&<div className="flex flex-wrap items-center gap-3 rounded-xl border border-indigo-400/25 bg-indigo-500/10 px-4 py-3 text-sm text-indigo-100"><span className="font-semibold">Live demo · Read-only</span><span className="text-indigo-200/80">Sample data. Search, filter and explore reports.</span></div>}{children}</main>
    </div>
  );
}
