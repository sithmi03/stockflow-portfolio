"use server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/stockflow/authorization";
import { amountInput, expenseCategories, type ExpenseKind, validateExpenseDate } from "./finance";
type State={message:string;success:boolean};
const fail=(message:string):State=>({message,success:false});
const ok=(message:string):State=>({message,success:true});
const field=(data:FormData,name:string)=>String(data.get(name)??"").trim();
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function refresh(){for(const route of ["expenses","reports"])revalidatePath("/stockflow/"+route);}
export async function createExpense(_prev:State,data:FormData):Promise<State>{
  const user=await requireAdmin();
  const id=field(data,"requestId").toLowerCase();
  const category=field(data,"category") as ExpenseKind;
  const description=field(data,"description");
  const amount=amountInput(field(data,"amount"));
  const occurredOn=validateExpenseDate(field(data,"occurredOn"),Date.now());
  if(!uuid.test(id))return fail("Invalid request. Close and reopen the form.");
  if(!expenseCategories.includes(category))return fail("Choose an expense category.");
  if(description.length<2||description.length>300)return fail("Enter a description of 2–300 characters.");
  if(!amount)return fail("Enter a positive amount with up to two decimal places.");
  if(!occurredOn)return fail("Choose a valid date, not in the future.");
  const reference="EXP-"+id.replaceAll("-","").slice(0,16).toUpperCase();
  try{
    await prisma.expense.create({data:{id,reference,category,description,amount,occurredOn,createdById:user.id}});
  }catch(e){
    if(e&&typeof e==="object"&&"code" in e&&e.code==="P2002")return fail("This expense request has already been saved. Check your list.");
    console.error("Expense creation failed:",e);return fail("Unable to save expense. Check the list before trying again.");
  }
  refresh();return ok("Expense "+reference+" recorded.");
}
export async function voidExpense(_prev:State,data:FormData):Promise<State>{
  const user=await requireAdmin();
  const id=field(data,"id"),reason=field(data,"reason");
  if(!id||id.length>100||reason.length<2||reason.length>250)return fail("Enter a correction reason (2–250 characters).");
  try{
    const result=await prisma.expense.updateMany({where:{id,voidedAt:null},data:{voidedAt:new Date(),voidedById:user.id,voidReason:reason}});
    if(result.count!==1)return fail("This expense was already voided or not found.");
  }catch(e){console.error("Expense void failed:",e);return fail("Unable to void expense.");}
  refresh();return ok("Expense voided and excluded from profit calculations.");
}
