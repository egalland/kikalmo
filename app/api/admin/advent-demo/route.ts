import {env} from 'cloudflare:workers';
import {isAdmin,privateHeaders} from '../../../../lib/admin-auth';
import {ADVENT_YEAR,ADVENT_REWARDS} from '../../../../lib/advent';
import {COSMETICS} from '../../../../lib/cosmetics';
import {CHRISTMAS_QUESTIONS} from '../../../../lib/daily-bank';
export const dynamic='force-dynamic';
/** Read-only demonstration configuration. Never calls the wallet or any database write. */
export async function GET(req:Request){if(!await isAdmin(req,env.KIKALMO_ADMIN_SESSION_SECRET))return Response.json({error:'Connexion administration requise.'},{status:401,headers:privateHeaders});return Response.json({year:ADVENT_YEAR,rewards:ADVENT_REWARDS.map((r,i)=>({...r,day:i+1,skinName:r.skin?COSMETICS.find(c=>c.id===r.skin)?.name:undefined})),phrases:CHRISTMAS_QUESTIONS.map((q,i)=>({day:i+1,answer:q.answer,category:q.category,hint:q.hint})),demoOnly:true},{headers:privateHeaders});}
