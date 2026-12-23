import {createHmac} from "node:crypto";
import prisma from "@/lib/prisma";
const duration=10*60*1000;
let lastCleanup=0;
export function throttleKey(purpose:string,identity:string,now:number,secret:string){
  const bucket=Math.floor(now/duration);
  const id=createHmac("sha256",secret).update(JSON.stringify([purpose,identity,bucket])).digest("hex");
  return {id,expiresAt:new Date((bucket+1)*duration)};
}
// An atomic database increment limits attempts across app instances. Fail closed
// if the limiter DB cannot be reached; cleanup expired windows opportunistically.
export async function takeAttempt(purpose:"login"|"signup"|"password",identity:string,limit:number):Promise<boolean>{
  const secret=process.env.AUTH_SECRET||process.env.NEXTAUTH_SECRET;
  if(!secret)return false;
  const now=Date.now(),{id,expiresAt}=throttleKey(purpose,identity,now,secret);
  if(now-lastCleanup>5*60*1000){
    lastCleanup=now;
    try{await prisma.authThrottle.deleteMany({where:{expiresAt:{lt:new Date(now)}}});}catch{/* retry cleanup later */}
  }
  try{
    const row=await prisma.authThrottle.upsert({
      where:{id},create:{id,attempts:1,expiresAt},update:{attempts:{increment:1}},select:{attempts:true},
    });
    return row.attempts<=limit;
  }catch{
    return false;
  }
}
