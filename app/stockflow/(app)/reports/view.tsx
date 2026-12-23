"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { Chart, Title, button, input, panel } from "@/components/stockflow/ui";
import { monthly } from "@/lib/stockflow/mock-data";

export default function Reports() {
  const [n, setN] = useState(6);
  const data = monthly.slice(-n);
  function exportCsv() {
    const csv = ["Month,Sales,Expenses", ...data.map((d) => `${d.month},${d.sales},${d.expenses}`)].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: "stockflow-report.csv" }).click();
    URL.revokeObjectURL(url);
  }
  const net = data.reduce((t, d) => t + d.sales - d.expenses, 0);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Title>Reports</Title>
        <div className="flex gap-3">
          <select aria-label="Period" className={input} value={n} onChange={(e) => setN(Number(e.target.value))}><option value={6}>Last 6 months</option><option value={3}>Last 3 months</option></select>
          <button className={`${button} whitespace-nowrap`} onClick={exportCsv}><Download size={16} />Export CSV</button>
        </div>
      </div>
      <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Preview only: reports and downloads use sample data.</p>
      <Chart data={data} />
      <div className={panel}>Sales less expenses: <b>Rs {net.toLocaleString("en-US")}K</b></div>
    </>
  );
}
