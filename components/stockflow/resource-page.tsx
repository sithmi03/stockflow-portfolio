"use client";
import { useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import type { Module } from "@/lib/stockflow/mock-data";
import { Badge, Title, button, input } from "./ui";

export default function ResourcePage({ title, action, columns, rows: initial }: Module) {
  const [rows, setRows] = useState(initial);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [adding, setAdding] = useState(false);
  const si = columns.indexOf("Status");
  const statuses = [...new Set(initial.map((r) => r[si]).filter(Boolean))];
  const shown = rows.filter((r) => r.join(" ").toLowerCase().includes(query.toLowerCase()) && (!status || r[si] === status));

  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setRows([columns.map((c) => String(data.get(c))), ...rows]); // replace with a server action
    setAdding(false);
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Title>{title}</Title>
        <button className={button} onClick={() => setAdding(!adding)}><Plus size={16} />{action}</button>
      </div>
      {adding && (
        <form onSubmit={save} className="grid gap-4 rounded-2xl border bg-white/5 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {columns.map((c, i) => (
            <label key={c} className="space-y-1 text-sm font-medium">{c}
              {i === si ? <select name={c} className={input}>{statuses.map((s) => <option key={s}>{s}</option>)}</select>
                : <input name={c} required type={c === "Date" ? "date" : c === "Email" ? "email" : "text"} className={input} />}
            </label>
          ))}
          <div className="col-span-full flex gap-3">
            <button className={button}>Save</button>
            <button type="button" className="text-sm" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </form>
      )}
      <div className="rounded-2xl border border-slate-200 bg-white/5">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row">
          <label className="relative flex-1">
            <Search size={16} className="absolute left-3 top-3 text-slate-400" />
            <input aria-label={`Search ${title}`} placeholder={`Search ${title.toLowerCase()}`} value={query} onChange={(e) => setQuery(e.target.value)} className={`${input} pl-9`} />
          </label>
          {si >= 0 && (
            <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className={`${input} sm:w-48`}>
              <option value="">All statuses</option>{statuses.map((s) => <option key={s}>{s}</option>)}
            </select>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 text-slate-400">
              <tr>{columns.map((c) => <th key={c} className="px-4 py-3 font-medium">{c}</th>)}<th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {shown.map((r) => (
                <tr key={rows.indexOf(r)} className="hover:bg-white/5">
                  {r.map((v, i) => <td key={i} className="whitespace-nowrap px-4 py-3 tabular-nums">{i === si ? <Badge value={v} /> : v}</td>)}
                  <td className="px-4 text-right"><button aria-label={`Delete ${r[0]}`} className="text-slate-400 hover:text-red-700" onClick={() => setRows(rows.filter((x) => x !== r))}><Trash2 size={16} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t p-4 text-sm text-slate-500">{shown.length ? `${shown.length} of ${rows.length} records` : "No matches. Clear the search or filter."}</p>
      </div>
    </>
  );
}
