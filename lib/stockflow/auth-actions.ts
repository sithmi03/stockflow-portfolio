"use server";
import { AuthError } from "next-auth";
import { hash } from "bcryptjs";
import { signIn, signOut } from "@/auth";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/stockflow/authorization";
import { revalidatePath } from "next/cache";
import { validEmail,strongPassword,registrationAllowed } from "./account-policy";
import { takeAttempt } from "./security-throttle";
import { DEMO_PROVIDER, isDemoEnabled } from "./demo-policy";
type State={message:string;success:boolean};
export async function registerAction(_prev:State,formData:FormData):Promise<State>{
  if(!registrationAllowed(process.env.STOCKFLOW_ALLOW_REGISTRATION,process.env.NODE_ENV))return {message:"Account requests are currently closed. Contact your administrator.",success:false};
  const name=String(formData.get("name")??"").trim(),email=String(formData.get("email")??"").trim().toLowerCase(),password=String(formData.get("password")??"");
  if(name.length<2||name.length>100||!validEmail(email))return {message:"Enter a valid name and email address.",success:false};
  if(!strongPassword(password))return {message:"Use at least 15 characters and at most 72 UTF-8 bytes.",success:false};
  if(!(await takeAttempt("signup",email,3)))return {message:"Unable to request an account right now. Try again later.",success:false};
  try{
    const passwordHash=await hash(password,12);
    await prisma.user.create({data:{name,email,passwordHash,role:"EMPLOYEE",isActive:false}});
  }catch{
    // Generic reply to avoid disclosing whether an email already exists.
    return {message:"If a new account can be created, an administrator will need to approve it.",success:true};
  }
  return {message:"If a new account can be created, an administrator will need to approve it.",success:true};
}
export async function loginAction(_prev:State,formData:FormData):Promise<State>{
  const email=String(formData.get("email")??"").trim().toLowerCase(),password=String(formData.get("password")??"");
  try{await signIn("credentials",{email,password,redirectTo:"/stockflow/dashboard"});}
  catch(error){if(error instanceof AuthError)return {message:"Unable to sign in. Check your credentials and account approval, or try again later.",success:false};throw error;}
  return {message:"",success:true};
}
export async function demoLoginAction(_prev:State):Promise<State>{
  if(!isDemoEnabled())return {message:"Demo access is currently closed.",success:false};
  try{await signIn(DEMO_PROVIDER,{redirectTo:"/stockflow/dashboard"});}
  catch(error){if(error instanceof AuthError)return {message:"Unable to open the demo. Please try again.",success:false};throw error;}
  return {message:"",success:true};
}
export async function logoutAction(){await signOut({redirectTo:"/stockflow/login"});}
export async function setEmployeeStatus(formData:FormData){
  await requireAdmin();
  const id=String(formData.get("id")??""),action=String(formData.get("action")??"");
  if(!id||!["activate","deactivate"].includes(action))return;
  const active=action==="activate";
  await prisma.user.updateMany({where:{id,role:"EMPLOYEE",isActive:!active},data:{isActive:active,sessionVersion:{increment:1}}});
  revalidatePath("/stockflow/users");
}
