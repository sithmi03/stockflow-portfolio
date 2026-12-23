"use client";
import { Download } from "lucide-react";
import {button} from "./ui";
import type {FinanceRow} from "@/lib/stockflow/finance";
export default function FinanceExport({rows,total,period}:{rows:FinanceRow[];total:FinanceRow;period:string}){
  function download(){
    const csv=[
      "Month,Revenue (LKR),Cost of goods sold (LKR),Gross profit (LKR),Operating expenses (LKR),Estimated operating profit (LKR),Completed sales,Units sold",
      ...[...rows,total].map(r=>[r.key,r.revenue,r.cogs,r.gross,r.expenses,r.net,r.sales,r.units].join(",")),
    ].join("\r\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download="stockflow-finance-"+period+"-months.csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <button onClick={download} className={button}><Download size={16}/>Export CSV</button>;
}
