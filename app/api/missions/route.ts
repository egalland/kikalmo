import {env} from 'cloudflare:workers';
import {resolvePlayer} from '../../../lib/account-identity';
import {readMissions} from '../../../lib/economy';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 const player=await resolvePlayer(env.DB!,req);
 return Response.json(await readMissions(env.DB!,player??undefined,Date.now()),{headers:{'Cache-Control':'private, no-store'}});
}
