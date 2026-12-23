// Pure inventory summaries based on actual current stock and selected-period movements/sales.
export type InventoryProduct = {
  id:string; name:string; sku:string; category:string; supplier:string;
  stockQuantity:number; reorderLevel:number; isActive:boolean;
};
export type SaleUnits = {productId:string;quantity:number};
export type MovementUnits = {type:"STOCK_IN"|"STOCK_OUT";quantity:number};
const dayMs=86400000, offset=330*60000;
export function stockStatus(p:{stockQuantity:number;reorderLevel:number}):"Out of stock"|"Low stock"|"In stock"{
  return p.stockQuantity<=0?"Out of stock":p.stockQuantity<=p.reorderLevel?"Low stock":"In stock";
}
export function stockAlerts(products:InventoryProduct[]){
  return products.filter(p=>p.isActive&&stockStatus(p)!=="In stock").sort((a,b)=>{
    const priority=Number(b.stockQuantity<=0)-Number(a.stockQuantity<=0);
    return priority||(b.reorderLevel-b.stockQuantity)-(a.reorderLevel-a.stockQuantity)||a.name.localeCompare(b.name);
  });
}
export function stockPeriod(now:number,days:7|30|90){
  // Include today and the preceding days using Colombo calendar dates.
  const start=Math.floor((now+offset)/dayMs)*dayMs-offset-(days-1)*dayMs;
  return {start:new Date(start),end:new Date(now+1)};
}
export function inventorySummary(products:InventoryProduct[],sales:SaleUnits[],movements:MovementUnits[]){
  const active=products.filter(p=>p.isActive);
  const byProduct=new Map(products.map(p=>[p.id,p]));
  const soldByProduct=new Map<string,number>();
  for(const sale of sales)soldByProduct.set(sale.productId,(soldByProduct.get(sale.productId)??0)+sale.quantity);
  const bestSellers=[...soldByProduct].map(([id,quantity])=>({product:byProduct.get(id),quantity})).filter((r):r is {product:InventoryProduct;quantity:number}=>!!r.product&&r.quantity>0).sort((a,b)=>b.quantity-a.quantity||a.product.name.localeCompare(b.product.name));
  const categories=new Map<string,{name:string;products:number;units:number;alerts:number}>();
  for(const p of active){
    const c=categories.get(p.category)??{name:p.category,products:0,units:0,alerts:0};
    c.products++;c.units+=p.stockQuantity;if(stockStatus(p)!=="In stock")c.alerts++;
    categories.set(p.category,c);
  }
  const alerts=stockAlerts(active);
  return {
    activeCount:active.length,
    totalUnits:active.reduce((sum,p)=>sum+p.stockQuantity,0),
    outCount:active.filter(p=>p.stockQuantity<=0).length,
    lowCount:alerts.filter(p=>p.stockQuantity>0).length,
    healthyCount:active.length-alerts.length,
    unitsSold:[...soldByProduct.values()].reduce((sum,n)=>sum+n,0),
    inbound:movements.filter(m=>m.type==="STOCK_IN").reduce((sum,m)=>sum+m.quantity,0),
    outbound:movements.filter(m=>m.type==="STOCK_OUT").reduce((sum,m)=>sum+m.quantity,0),
    bestSellers,
    unsold:active.filter(p=>p.stockQuantity>0&&(soldByProduct.get(p.id)??0)===0).sort((a,b)=>b.stockQuantity-a.stockQuantity||a.name.localeCompare(b.name)),
    categories:[...categories.values()].sort((a,b)=>b.units-a.units||a.name.localeCompare(b.name)),
    alerts,
  };
}
