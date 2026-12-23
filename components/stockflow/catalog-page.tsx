"use client";

import { useActionState, useState } from "react";
import { Plus, Search, Pencil, Archive, RotateCcw, Trash2 } from "lucide-react";
import { catalogAction } from "@/lib/stockflow/catalog-actions";
import { Badge, Title, button, input, panel } from "./ui";

export type CatalogField = {
  name: string;
  label: string;
  type?: "text" | "email" | "number";
  required?: boolean;
  defaultValue?: string;
  maxLength?: number;
  step?: string;
  options?: { value: string; label: string }[];
};

export type CatalogRecord = {
  id: string;
  cells: string[];
  values: Record<string, string>;
  active?: boolean;
};

type Kind = "product" | "category" | "supplier";
const initial = { message: "", success: false };

function Feedback({ state }: { state: typeof initial }) {
  if (!state.message) return null;
  return <p role="status" className={`rounded p-2 text-xs ${state.success ? "bg-emerald-400/15 text-emerald-300" : "bg-rose-400/15 text-rose-300"}`}>{state.message}</p>;
}

function Editor({ kind, fields, record, onClose }: {
  kind: Kind;
  fields: CatalogField[];
  record?: CatalogRecord;
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState(catalogAction, initial);
  return (
    <form action={action} className={`${panel} grid gap-4 sm:grid-cols-2 lg:grid-cols-3`}>
      <input name="kind" type="hidden" value={kind} />
      <input name="operation" type="hidden" value="save" />
      <input name="id" type="hidden" value={record?.id ?? ""} />
      <h2 className="col-span-full text-lg font-semibold">{record ? "Edit" : "Add"} {kind}</h2>
      {fields.map((f) => (
        <label key={f.name} className="block space-y-1 text-sm font-medium">
          {f.label}
          {f.options ? (
            <select className={input} name={f.name} defaultValue={record?.values[f.name] ?? f.defaultValue ?? ""} required={f.required}>
              <option value="">{f.required ? "Select an option" : "None"}</option>
              {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ) : (
            <input className={input} name={f.name} type={f.type ?? "text"} defaultValue={record?.values[f.name] ?? f.defaultValue ?? ""} required={f.required} maxLength={f.maxLength} min={f.type === "number" ? 0 : undefined} step={f.step} />
          )}
        </label>
      ))}
      {kind === "product" && <p className="col-span-full text-xs text-slate-400">Stock quantities are managed through inventory transactions. New products start at zero stock.</p>}
      <div className="col-span-full"><Feedback state={state} /></div>
      <div className="col-span-full flex items-center gap-3">
        <button disabled={pending} className={`${button} disabled:opacity-50`}>{pending ? "Saving…" : "Save"}</button>
        <button type="button" onClick={onClose} className="rounded-md border border-white/10 px-4 py-2 text-sm">Close</button>
      </div>
    </form>
  );
}

function RecordAction({ kind, record }: { kind: Kind; record: CatalogRecord }) {
  const [state, action, pending] = useActionState(catalogAction, initial);
  const operation = kind === "category" ? "delete" : record.active ? "archive" : "restore";
  const Icon = operation === "delete" ? Trash2 : operation === "archive" ? Archive : RotateCcw;
  return (
    <div className="space-y-2">
      <form action={action} onSubmit={(e) => {
        if ((operation === "delete" || operation === "archive") && !window.confirm(`Confirm ${operation}?`)) e.preventDefault();
      }}>
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="operation" value={operation} />
        <input type="hidden" name="id" value={record.id} />
        <button type="submit" disabled={pending} title={operation} aria-label={`${operation} record`} className="rounded-md border border-white/10 p-2 text-slate-400 hover:text-indigo-300 disabled:opacity-50"><Icon size={16} /></button>
      </form>
      <Feedback state={state} />
    </div>
  );
}

export default function CatalogPage({ title, description, kind, columns, fields, rows, canManage }: {
  title: string;
  description: string;
  kind: Kind;
  columns: string[];
  fields: CatalogField[];
  rows: CatalogRecord[];
  canManage: boolean;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [editor, setEditor] = useState<string | null>(null);

  const selected = rows.find((r) => r.id === editor);
  const filtered = rows.filter((r) =>
    r.cells.join(" ").toLowerCase().includes(query.toLowerCase()) &&
    (status === "all" || r.active === (status === "active"))
  );
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><Title>{title}</Title><p className="mt-1 text-sm text-slate-400">{description}</p></div>
        {canManage && <button className={button} onClick={() => setEditor("new")}><Plus size={16} />Add {kind}</button>}
      </div>
      {canManage && editor !== null && <Editor key={editor} kind={kind} fields={fields} record={selected} onClose={() => setEditor(null)} />}
      <div className="rounded-2xl border border-white/10 bg-white/5">
        <div className="flex flex-col gap-3 border-b border-white/10 p-4 sm:flex-row">
          <label className="relative flex-1">
            <Search size={16} className="absolute left-3 top-3 text-slate-400" />
            <input aria-label={`Search ${title}`} placeholder={`Search ${title.toLowerCase()}`} value={query} onChange={(e) => setQuery(e.target.value)} className={`${input} pl-9`} />
          </label>
          {kind !== "category" && <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className={`${input} sm:w-44`}><option value="all">All statuses</option><option value="active">Active</option><option value="archived">Archived</option></select>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 text-slate-400">
              <tr>{columns.map((c) => <th key={c} className="whitespace-nowrap px-4 py-3 font-medium">{c}</th>)}{canManage && <th className="px-4 py-3 font-medium">Actions</th>}</tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-white/5">
                  {r.cells.map((value, i) => <td key={i} className="whitespace-nowrap px-4 py-3">{columns[i] === "Status" ? <Badge value={value} /> : value}</td>)}
                  {canManage && <td className="px-4 py-3"><div className="flex items-start gap-2">
                    <button type="button" onClick={() => setEditor(r.id)} aria-label={`Edit ${r.values.name}`} title="Edit" className="rounded-md border border-white/10 p-2 text-slate-400 hover:text-indigo-300"><Pencil size={16} /></button>
                    <RecordAction kind={kind} record={r} />
                  </div></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-white/10 p-4 text-sm text-slate-400">{filtered.length ? `${filtered.length} of ${rows.length} records` : rows.length ? "No matching records." : "No records yet."}</p>
      </div>
    </>
  );
}
