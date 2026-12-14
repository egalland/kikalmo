import {env} from 'cloudflare:workers';
import {resolvePlayer} from '../../../lib/account-identity';
import {privateHeaders,sameOrigin} from '../../../lib/admin-auth';
import {BADGES,type BadgeId} from '../../../lib/player-badges';
import {canSeeShowcase,readShowcase,resolveShowcase,roomBadgeProgress,saveShowcase,updateGuestAppearance,showcaseError,type BadgeSlots} from '../../../lib/player-showcase';

export const dynamic='force-dynamic';
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:privateHeaders});

export async function GET(req:Request) {
 try {
  const db=env.DB!, viewer=await resolvePlayer(db,req), query=new URL(req.url).searchParams;
  const own=['id','ami','salon','joueur'].every(key=>!query.has(key));
  if(query.get('vue')==='salons'){
   const room=query.get('room')??undefined,game=query.get('game')??undefined;
   if(!own||((room!==undefined||game!==undefined)&&(!room||!game||room.length>100||game.length>128)))
    return reply({error:'Partie invalide.'},400);
   return reply({badges:await roomBadgeProgress(db,viewer,room,game)});
  }
  const target=await resolveShowcase(db,query,viewer);
  if (!target && own && !viewer) return reply({error:'Joue une partie pour commencer à remplir ton profil.'},401);
  if (!target || !await canSeeShowcase(db,target,viewer)) return reply({error:'Ce profil est indisponible.'},404);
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
  if (!player) return reply({error:'Joue une partie avant d’épingler des écussons.'},401);
  const reader=req.body?.getReader();
  if (!reader) return reply({error:'Écussons manquants.'},400);
  const decoder=new TextDecoder();
  let raw='',size=0;
  while (true) {
   const {done,value}=await reader.read();
   if (done) break;
   size+=value.byteLength;
   if (size>8192) {await reader.cancel();return reply({error:'Requête trop volumineuse.'},413);}
   raw+=decoder.decode(value,{stream:true});
  }
  let body:{pins?:BadgeSlots;character?:unknown;appearanceOnly?:boolean}|null;
  try {body=JSON.parse(raw+decoder.decode());} catch {return reply({error:'Sélection d’écussons invalide.'},400);}
  if(body?.appearanceOnly===true){
   const saved=await updateGuestAppearance(db,player,body.character);
   return saved?reply({saved:true}):reply({error:'Personnage indisponible.'},422);
  }
  if (!Array.isArray(body?.pins)||body.pins.length>3
   ||!body.pins.every(id=>id===null||BADGES.some(b=>b.id===id))) return reply({error:'Sélection d’écussons invalide.'},400);
  const pinned=body.pins.filter((id):id is BadgeId=>id!==null);
  if (new Set(pinned).size!==pinned.length) return reply({error:'Sélection d’écussons invalide.'},400);
  const saved=await saveShowcase(db,player,body.pins,body.character);
  return saved?reply(saved):reply({error:'Crée ton personnage et choisis des écussons déjà obtenus.'},422);
 } catch(error) {
  showcaseError('enregistrement',error);
  return reply({error:'Les écussons épinglés n’ont pas pu être enregistrés.'},503);
 }
}
