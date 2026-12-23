// Shared server-side validation. Existing bcrypt passwords remain usable;
// registration and password changes use the stronger new-password policy.
export function validEmail(raw:string):boolean{
  return raw.length>0&&raw.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw);
}
export function usablePassword(raw:string):boolean{
  return raw.length>0&&new TextEncoder().encode(raw).length<=72;
}
export function strongPassword(raw:string):boolean{
  return [...raw].length>=15&&usablePassword(raw);
}
export function sessionIsCurrent(sessionId:unknown,version:unknown,user:{id:string;sessionVersion:number;isActive:boolean}|null):boolean{
  return !!user&&user.isActive&&typeof sessionId==="string"&&sessionId===user.id&&typeof version==="number"&&Number.isSafeInteger(version)&&version===user.sessionVersion;
}
export const defaultBusiness={businessName:"StockFlow",contactEmail:null as string|null,phone:null as string|null,address:null as string|null,defaultReorderLevel:10};
export function parseBusinessSettings(data:FormData){
  const field=(name:string)=>String(data.get(name)??"").trim();
  const businessName=field("businessName"),contactEmail=field("contactEmail"),phone=field("phone"),address=field("address"),level=field("defaultReorderLevel");
  if(businessName.length<2||businessName.length>100)throw Error("Enter a business name of 2–100 characters.");
  if(contactEmail&&!validEmail(contactEmail))throw Error("Enter a valid contact email.");
  if(phone.length>50||address.length>300)throw Error("Phone or address is too long.");
  const defaultReorderLevel=Number(level);
  if(!/^\d{1,10}$/.test(level)||!Number.isSafeInteger(defaultReorderLevel)||defaultReorderLevel>2147483647)throw Error("Enter a non-negative whole-number reorder level.");
  return {businessName,contactEmail:contactEmail||null,phone:phone||null,address:address||null,defaultReorderLevel};
}
export function registrationAllowed(value:string|undefined,environment:string|undefined):boolean{
  return value==="true"||(value===undefined&&environment!=="production");
}
