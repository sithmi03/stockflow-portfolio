// Exact currency math and Sri Lanka business-calendar helpers.
// Operating profit is an estimate using the catalog unit-cost snapshot on each sale.
export const expenseCategories = ["RENT","UTILITIES","SALARIES","TRANSPORT","MARKETING","MAINTENANCE","OTHER"] as const;
export type ExpenseKind = typeof expenseCategories[number];
export const expenseLabels: Record<ExpenseKind,string> = {
  RENT:"Rent",UTILITIES:"Utilities",SALARIES:"Salaries",TRANSPORT:"Transport",
  MARKETING:"Marketing",MAINTENANCE:"Maintenance",OTHER:"Other",
};
export const colomboOffset = 330*60*1000;
const zero=BigInt(0), hundred=BigInt(100);

export function decimalToCents(raw:string):bigint {
  if(!/^-?\d{1,30}(\.\d{1,2})?$/.test(raw)) throw Error("Invalid decimal amount.");
  const negative=raw.startsWith("-");
  const [whole,fraction=""]=raw.replace(/^-/,"").split(".");
  return (BigInt(whole)*hundred+BigInt(fraction.padEnd(2,"0")))*(negative?-BigInt(1):BigInt(1));
}
export function centsToDecimal(cents:bigint):string {
  const abs=cents<zero?-cents:cents;
  return (cents<zero?"-":"")+(abs/hundred).toString()+"."+(abs%hundred).toString().padStart(2,"0");
}
export function currency(raw:string):string {
  const val=decimalToCents(raw);
  const abs=val<zero?-val:val;
  return (val<zero?"−":"")+"LKR "+(abs/hundred).toString().replace(/\B(?=(\d{3})+(?!\d))/g,",")+"."+(abs%hundred).toString().padStart(2,"0");
}
export function amountInput(raw:string):string|null {
  if(!/^\d{1,10}(\.\d{1,2})?$/.test(raw)) return null;
  const cents=decimalToCents(raw);
  return cents>zero?centsToDecimal(cents):null;
}
export function localToday(now:number):string {
  return new Date(now+colomboOffset).toISOString().slice(0,10);
}
export function validateExpenseDate(raw:string,now:number):Date|null {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(raw)||raw<"1900-01-01"||raw>localToday(now)) return null;
  const date=new Date(raw+"T00:00:00.000Z");
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===raw?date:null;
}
export function reportWindow(now:number,months:number) {
  if(![1,3,6,12].includes(months)) throw Error("Unsupported report period.");
  const local=new Date(now+colomboOffset);
  const firstMonth=new Date(Date.UTC(local.getUTCFullYear(),local.getUTCMonth()-months+1,1));
  const nextMonth=new Date(Date.UTC(local.getUTCFullYear(),local.getUTCMonth()+1,1));
  const format=new Intl.DateTimeFormat("en-LK",{month:"short",year:"numeric",timeZone:"UTC"});
  const buckets=Array.from({length:months},(_,i)=>{
    const d=new Date(Date.UTC(firstMonth.getUTCFullYear(),firstMonth.getUTCMonth()+i,1));
    return {key:d.toISOString().slice(0,7),label:format.format(d)};
  });
  return {buckets,saleStart:new Date(firstMonth.getTime()-colomboOffset),saleEnd:new Date(nextMonth.getTime()-colomboOffset),expenseStart:firstMonth,expenseEnd:nextMonth};
}
export type ReportSale = { createdAt:Date; total:string; items:{unitCost:string;quantity:number}[] };
export type ReportExpense = { occurredOn:Date; amount:string; category:ExpenseKind };
export type FinanceRow={key:string;label:string;revenue:string;cogs:string;gross:string;expenses:string;net:string;sales:number;units:number};
export function buildFinanceReport(buckets:{key:string;label:string}[],sales:ReportSale[],expenses:ReportExpense[]){
  const byMonth=new Map(buckets.map(b=>[b.key,{...b,revenue:zero,cogs:zero,expenses:zero,sales:0,units:0}]));
  const byCategory=new Map(expenseCategories.map(c=>[c,zero]));
  for(const s of sales){
    const key=new Date(s.createdAt.getTime()+colomboOffset).toISOString().slice(0,7);
    const b=byMonth.get(key);if(!b)continue;
    b.revenue+=decimalToCents(s.total);b.sales++;
    for(const i of s.items){b.cogs+=decimalToCents(i.unitCost)*BigInt(i.quantity);b.units+=i.quantity;}
  }
  for(const e of expenses){
    const b=byMonth.get(e.occurredOn.toISOString().slice(0,7));if(!b)continue;
    const amount=decimalToCents(e.amount);b.expenses+=amount;
    byCategory.set(e.category,(byCategory.get(e.category)??zero)+amount);
  }
  const totals={revenue:zero,cogs:zero,expenses:zero,sales:0,units:0};
  function makeRow(b:typeof totals & {key:string;label:string}):FinanceRow{
    const gross=b.revenue-b.cogs;
    return {key:b.key,label:b.label,revenue:centsToDecimal(b.revenue),cogs:centsToDecimal(b.cogs),
      expenses:centsToDecimal(b.expenses),gross:centsToDecimal(gross),net:centsToDecimal(gross-b.expenses),sales:b.sales,units:b.units};
  }
  const rows=[...byMonth.values()].map(b=>{
    totals.revenue+=b.revenue;totals.cogs+=b.cogs;totals.expenses+=b.expenses;totals.sales+=b.sales;totals.units+=b.units;
    return makeRow(b);
  });
  return {rows,total:makeRow({...totals,key:"total",label:"Total"}),
    categories:[...byCategory.entries()].filter(([,v])=>v>zero).sort((a,b)=>a[1]===b[1]?0:a[1]>b[1]?-1:1).map(([category,amount])=>({category,amount:centsToDecimal(amount)}))};
}
