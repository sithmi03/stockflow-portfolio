import { getCurrentUser } from "@/lib/stockflow/authorization";
import { countStockAlerts } from "@/lib/stockflow/alert-query";
const headers={"Cache-Control":"private, no-store, max-age=0"};
export async function GET(){
  try{
    const user=await getCurrentUser();
    if(!user)return Response.json({error:"Unauthorized"},{status:401,headers});
    const count=await countStockAlerts();
    return Response.json({count},{headers});
  }catch{
    return Response.json({error:"Alerts temporarily unavailable"},{status:503,headers});
  }
}
