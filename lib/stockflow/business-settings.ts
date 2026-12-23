import prisma from "@/lib/prisma";
import { defaultBusiness } from "./account-policy";
export async function getBusinessSettings(){
  const row=await prisma.businessSettings.findUnique({where:{id:"main"},select:{businessName:true,contactEmail:true,phone:true,address:true,defaultReorderLevel:true}});
  return row??defaultBusiness;
}
