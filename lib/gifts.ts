import {COSMETICS,type CatalogueSettings,type ItemSettings} from './cosmetics';
export function normalizedCode(value:unknown){if(typeof value!=='string')throw Error('Code cadeau invalide.');const code=value.trim().toUpperCase();if(!/^[A-Z0-9-]{6,40}$/.test(code))throw Error('Le code doit contenir 6 à 40 lettres, chiffres ou tirets.');return code;}
const number=(v:unknown,max=1000000)=>{if(typeof v!=='number'||!Number.isSafeInteger(v)||v<0||v>max)throw Error('Montant ou limite invalide.');return v;};
export function itemSettings(raw:Record<string,unknown>){const item=number(raw.item);if(!COSMETICS.some(c=>c.id===item))throw Error('Cosmétique inconnu.');if(raw.currency!=='room'&&raw.currency!=='daily')throw Error('Monnaie invalide.');if(raw.mode!=='shop'&&raw.mode!=='coupon')throw Error('Mode d’obtention invalide.');const message=typeof raw.message==='string'?raw.message.trim():'';if(message.length>400||raw.mode==='coupon'&&!message)throw Error('Indique comment obtenir ce cosmétique (400 caractères maximum).');return {item,price:number(raw.price),currency:raw.currency,mode:raw.mode,message} as ItemSettings&{item:number};}
export function couponLimit(value:unknown){if(value===null)return null;const cap=number(value);if(!cap)throw Error('La limite doit être supérieure à zéro, ou illimitée.');return cap;}
export function newCoupon(raw:Record<string,unknown>){const code=raw.code?normalizedCode(raw.code):'KK-'+crypto.randomUUID().replaceAll('-','').slice(0,16).toUpperCase();const room=number(raw.room),daily=number(raw.daily);if(!Array.isArray(raw.skins)||raw.skins.length>100)throw Error('Liste de cosmétiques invalide.');const skins=[...new Set(raw.skins.map(id=>{if(typeof id!=='number'||!COSMETICS.some(c=>c.id===id))throw Error('Cosmétique inconnu.');return id;}))];if(!room&&!daily&&!skins.length)throw Error('Ajoute au moins une récompense.');const label=typeof raw.label==='string'?raw.label.trim():'';if(!label||label.length>80)throw Error('Donne un nom à la carte (80 caractères maximum).');return {id:crypto.randomUUID(),code,label,room,daily,skins,maxUses:couponLimit(raw.maxUses)};}
export async function catalogueSettings(db:D1Database):Promise<CatalogueSettings>{const rows=await db.prepare('SELECT item,price,currency,mode,message FROM cosmetic_settings').all<ItemSettings&{item:number}>();return Object.fromEntries(rows.results.map(({item,...settings})=>[item,settings]));}
/** The claim, global counter and all rewards commit in one serial D1 transaction. */
export async function redeemGift(db:D1Database,account:string,code:string,now=Date.now()){
 const id=crypto.randomUUID();
 const statements=[
 db.prepare(`INSERT OR IGNORE INTO gift_redemptions(id,coupon,account,room,daily,skins,created_at)
 SELECT ?,id,?,room,daily,skins,? FROM gift_codes WHERE code=? AND enabled=1
 AND (max_uses IS NULL OR used<max_uses) AND NOT EXISTS(SELECT 1 FROM gift_redemptions WHERE coupon=gift_codes.id AND account=?)`).bind(id,account,now,code,account),
 db.prepare('UPDATE gift_codes SET used=used+1 WHERE id=(SELECT coupon FROM gift_redemptions WHERE id=?)').bind(id),
 db.prepare("INSERT INTO economy_ledger(id,player,currency,delta,item,created_at) SELECT 'gift:'||id||':room',account,'room',room,NULL,created_at FROM gift_redemptions WHERE id=? AND room>0").bind(id),
 db.prepare("INSERT INTO economy_ledger(id,player,currency,delta,item,created_at) SELECT 'gift:'||id||':daily',account,'daily',daily,NULL,created_at FROM gift_redemptions WHERE id=? AND daily>0").bind(id),
 db.prepare("INSERT INTO economy_ledger(id,player,currency,delta,item,created_at) SELECT 'gift:'||r.id||':skin:'||j.value,r.account,'room',0,j.value,r.created_at FROM gift_redemptions r,json_each(r.skins) j WHERE r.id=?").bind(id),
 ];
 const result=await db.batch(statements);if(!result[0].meta.changes){const old=await db.prepare('SELECT 1 FROM gift_redemptions r JOIN gift_codes c ON c.id=r.coupon WHERE c.code=? AND r.account=?').bind(code,account).first();return {ok:false,error:old?'Ce code a déjà été utilisé sur votre compte.':'Code inconnu, désactivé ou limite d’utilisations atteinte.'};}
 const reward=await db.prepare('SELECT room,daily,skins FROM gift_redemptions WHERE id=?').bind(id).first<{room:number;daily:number;skins:string}>();return {ok:true,reward:{room:reward!.room,daily:reward!.daily,skins:JSON.parse(reward!.skins) as number[]}};
}
