import {env} from 'cloudflare:workers';
import {resolvePlayer} from '../../../lib/account-identity';
import {privateHeaders,sameOrigin} from '../../../lib/admin-auth';
import {BADGES,profileVisibilities} from '../../../lib/player-badges';
import {canSeeShowcase,readShowcase,resolveShowcase,saveShowcase,showcaseError,type ShowcaseSettings} from '../../../lib/player-showcase';

export const dynamic='force-dynamic';
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:privateHeaders});

export async function GET(req:Request) {
 try {
  const db=env.DB!, viewer=await resolvePlayer(db,req), query=new URL(req.url).searchParams;
  const target=await resolveShowcase(db,query,viewer);
  const own=['id','ami','salon','joueur'].every(key=>!query.has(key));
  if (!target && own && !viewer) return reply({error:'Joue une partie pour commencer à remplir ton profil.'},401);
  if (!target || !await canSeeShowcase(db,target,viewer)) return reply({error:'Ce profil est privé ou indisponible.'},404);
  return reply(await readShowcase(db,target,viewer));
 } catch(error) {
  showcaseError('lecture',error);
  return reply({error:'Le profil est momentanément indisponible.'},503);
 }
}
export async function POST(req:Request) {
 if (!sameOrigin(req)) return reply({error:'Origine refusée.'},403);
 try {
  const db=env.DB!, player=await resolvePlayer(db,req);
  if (!player) return reply({error:'Joue une partie avant de configurer ton profil.'},401);
  const reader=req.body?.getReader();
  if (!reader) return reply({error:'Réglages manquants.'},400);
  const decoder=new TextDecoder();
  let raw='',size=0;
  while (true) {
   const {done,value}=await reader.read();
   if (done) break;
   size+=value.byteLength;
   if (size>8192) {await reader.cancel();return reply({error:'Réglages trop volumineux.'},413);}
   raw+=decoder.decode(value,{stream:true});
  }
  let body:Partial<ShowcaseSettings>&{character?:unknown};
  try {body=JSON.parse(raw+decoder.decode());} catch {return reply({error:'Réglages invalides.'},400);}
  if (!body||!body.visibility||!profileVisibilities.includes(body.visibility)||typeof body.history!=='boolean'
   ||!Array.isArray(body.pins)||body.pins.length>3||new Set(body.pins).size!==body.pins.length
   ||!body.pins.every(id=>BADGES.some(b=>b.id===id))) return reply({error:'Réglages invalides.'},400);
  const saved=await saveShowcase(db,player,{visibility:body.visibility,history:body.history,pins:body.pins},body.character);
  return saved?reply(saved):reply({error:'Crée ton personnage et choisis des badges déjà obtenus.'},422);
 } catch(error) {
  showcaseError('enregistrement',error);
  return reply({error:'Les réglages n’ont pas pu être enregistrés.'},503);
 }
}
