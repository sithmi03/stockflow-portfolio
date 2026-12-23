"use server";
import { compare, hash } from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { signOut } from "@/auth";
import { requireAdmin,requireUser } from "@/lib/stockflow/authorization";
import { parseBusinessSettings,strongPassword,usablePassword } from "./account-policy";
import { takeAttempt } from "./security-throttle";
type State={message:string;success:boolean};
const fail=(message:string):State=>({message,success:false});
const ok=(message:string):State=>({message,success:true});
const field=(data:FormData,name:string)=>String(data.get(name)??"");
export async function saveProfile(_prev:State,data:FormData):Promise<State>{
  const user=await requireUser(),name=field(data,"name").trim();
  if(name.length<2||name.length>100)return fail("Enter a name of 2–100 characters.");
  try{
    const updated=await prisma.user.updateMany({where:{id:user.id,isActive:true,sessionVersion:user.sessionVersion},data:{name}});
    if(updated.count!==1)return fail("Your session changed. Sign in again.");
  }catch{return fail("Unable to save profile.");}
  revalidatePath("/stockflow","layout");
  revalidatePath("/stockflow/settings");
  return ok("Profile saved.");
}
export async function saveBusiness(_prev:State,data:FormData):Promise<State>{
  await requireAdmin();
  let values;
  try{values=parseBusinessSettings(data);}
  catch(e){return fail(e instanceof Error?e.message:"Invalid settings.");}
  try{await prisma.businessSettings.upsert({where:{id:"main"},create:{id:"main",...values},update:values});}
  catch{return fail("Unable to save business settings.");}
  revalidatePath("/stockflow/settings");
  revalidatePath("/stockflow/products");
  return ok("Business settings saved. New product defaults and future invoices will use them.");
}
export async function changePassword(_prev:State,data:FormData):Promise<State>{
  const user=await requireUser();
  const current=field(data,"currentPassword"),next=field(data,"newPassword"),confirm=field(data,"confirmPassword");
  if(!usablePassword(current))return fail("Enter your current password.");
  if(!strongPassword(next))return fail("Use at least 15 characters and at most 72 UTF-8 bytes.");
  if(next!==confirm)return fail("The new passwords do not match.");
  if(next===current)return fail("Choose a different password.");
  if(!(await takeAttempt("password",user.id,5)))return fail("Too many password-change attempts. Try again in up to 10 minutes.");
  try{
    const account=await prisma.user.findUnique({where:{id:user.id},select:{passwordHash:true,isActive:true,sessionVersion:true}});
    if(!account||!account.isActive||account.sessionVersion!==user.sessionVersion||!(await compare(current,account.passwordHash)))return fail("Current password is incorrect or the account session changed.");
    const passwordHash=await hash(next,12);
    const updated=await prisma.user.updateMany({
      where:{id:user.id,isActive:true,sessionVersion:user.sessionVersion,passwordHash:account.passwordHash},
      data:{passwordHash,sessionVersion:{increment:1}},
    });
    if(updated.count!==1)return fail("Account changed during your request. Sign in again.");
  }catch{return fail("Unable to change your password.");}
  // All previous JWTs now have the wrong session version, including other devices.
  await signOut({redirectTo:"/stockflow/login"});
  redirect("/stockflow/login");
}
