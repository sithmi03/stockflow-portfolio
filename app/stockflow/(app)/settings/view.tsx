"use client";
import { useState } from "react";
import { Title, button, input, panel } from "@/components/stockflow/ui";

export default function Settings() {
  const [saved, setSaved] = useState(false);
  return (
    <>
      <Title>Settings</Title>
      <p className="text-sm text-slate-500">Preview only — preferences are not stored in PostgreSQL yet.</p>
      <form className={`${panel} max-w-2xl space-y-4`} onSubmit={(e) => { e.preventDefault(); setSaved(true); }} onChange={() => setSaved(false)}>
        {[["Business name", "My Store"], ["Contact email", "hello@example.com"], ["Currency", "LKR"], ["Default reorder level", "10"]].map(([label, value]) => (
          <label key={label} className="block space-y-1 text-sm font-medium">{label}<input className={input} defaultValue={value} /></label>
        ))}
        <label className="flex gap-2 text-sm"><input type="checkbox" defaultChecked />Email me about low stock</label>
        <button className={button}>Save changes</button>
        <p role="status" className="text-sm text-slate-600">{saved && "Saved for this preview only. Not stored yet."}</p>
      </form>
    </>
  );
}
