import { cache } from "react";
import { redirect, notFound } from "next/navigation";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { sessionIsCurrent } from "./account-policy";
import { demoPrincipal, isDemoEnabled } from "./demo-policy";

export const getCurrentUser=cache(async()=>{
  const session=await auth();
  if(!session)return null;
  const stamped=session as typeof session & {stockflowUserId?:unknown;stockflowSessionVersion?:unknown;stockflowDemo?:unknown};
  // Auth.js verifies the JWT. Never accept a role from request data.
  if(stamped.stockflowDemo===true)return isDemoEnabled()?demoPrincipal:null;
  if(typeof stamped.stockflowUserId!=="string"||typeof stamped.stockflowSessionVersion!=="number")return null;
  const user=await prisma.user.findUnique({where:{id:stamped.stockflowUserId},select:{id:true,name:true,email:true,role:true,isActive:true,sessionVersion:true}});
  return user&&sessionIsCurrent(stamped.stockflowUserId,stamped.stockflowSessionVersion,user)?user:null;
});
// Only explicitly selected read pages call requireViewer. All existing staff
// pages and mutations keep requireUser, which rejects guests by default.
export async function requireViewer(){
  const user=await getCurrentUser();
  if(!user)redirect("/stockflow/login");
  return user;
}
export async function requireUser(){
  const user=await requireViewer();
  if(user.role!=="ADMIN"&&user.role!=="EMPLOYEE")notFound();
  return user;
}
export async function requireReportViewer(){
  const user=await requireViewer();
  if(user.role!=="ADMIN"&&user.role!=="DEMO")notFound();
  return user;
}
export async function requireAdmin(){
  const user=await requireUser();
  if(user.role!=="ADMIN")notFound();
  return user;
}
