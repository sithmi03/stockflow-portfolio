"use client";
import { usePathname } from "next/navigation";
import { useEffect,useState } from "react";
export default function NotificationCount(){
  const path=usePathname();
  const [count,setCount]=useState<number|null>(null);
  useEffect(()=>{
    let active=true,controller:AbortController|null=null;
    async function refresh(){
      if(document.visibilityState!=="visible")return;
      controller?.abort();
      const current=new AbortController();controller=current;
      try{
        const response=await fetch("/api/stockflow/alerts",{cache:"no-store",signal:current.signal});
        if(!response.ok)throw Error("Unavailable");
        const data:unknown=await response.json();
        if(!data||typeof data!=="object"||!("count" in data)||typeof data.count!=="number"||!Number.isSafeInteger(data.count)||data.count<0)throw Error("Invalid response");
        if(active&&!current.signal.aborted)setCount(data.count);
      }catch{
        if(active&&!current.signal.aborted)setCount(null);
      }
    }
    void refresh();
    const timer=window.setInterval(()=>void refresh(),30000);
    document.addEventListener("visibilitychange",refresh);
    window.addEventListener("focus",refresh);
    return()=>{active=false;controller?.abort();window.clearInterval(timer);document.removeEventListener("visibilitychange",refresh);window.removeEventListener("focus",refresh);};
  },[path]);
  if(count===null||count===0)return null;
  return <span className="ml-auto rounded-full bg-rose-500/25 px-2 py-0.5 text-[11px] font-semibold text-rose-200 tabular-nums" aria-label={`${count} active stock alerts`}>{count>99?"99+":count}</span>;
}
