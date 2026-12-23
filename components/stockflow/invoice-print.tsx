"use client";
import { Printer } from "lucide-react";
import { button } from "./ui";
export default function InvoicePrint() {
  return <button onClick={()=>window.print()} className={button}><Printer size={16}/>Print / Save PDF</button>;
}
