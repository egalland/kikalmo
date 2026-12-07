import {COSMETICS,isAdventCostume,isDaily365Costume,type CatalogueSettings,type ItemSettings} from './cosmetics';
export function normalizedCode(value:unknown){if(typeof value!=='string')throw Error('Code cadeau invalide.');const code=value.trim().toUpperCase();if(!/^[A-Z0-9-]{6,40}$/.test(code))throw Error('Le code doit contenir 6 à 40 lettres, chiffres ou tirets.');return code;}
const number=(v:unknown,max=1000000)=>{if(typeof v!=='number'||!Number.isSafeInteger(v)||v<0||v>max)throw Error('Montant ou limite invalide.');return v;};
export function itemSettings(raw:Record<string,unknown>){const item=number(raw.item);if(isDaily365Costume(item))throw Error("Ce costume est une récompense du Mot du jour.");if(isAdventCostume(item))throw Error("Ce costume est réservé au calendrier de l’Avent.");if(!COSMETICS.some(c=>c.id===item))throw Error('Cosmétique inconnu.');if(raw.currency!=='room'&&raw.currency!=='daily')throw Error('Monnaie invalide.');if(raw.mode!=='shop'&&raw.mode!=='coupon')throw Error('Mode d’obtention invalide.');if(item===93&&raw.mode!=='coupon')throw Error('Ce costume personnel est réservé à son code privé.');const message=typeof raw.message==='string'?raw.message.trim():'';if(message.length>400||raw.mode==='coupon'&&!message)throw Error('Indique comment obtenir ce cosmétique (400 caractères maximum).');return {item,price:number(raw.price),currency:raw.currency,mode:raw.mode,message} as ItemSettings&{item:number};}
export function couponLimit(value:unknown){if(value===null)return null;const cap=number(value);if(!cap)throw Error('La limite doit être supérieure à zéro, ou illimitée.');return cap;}
export function newCoupon(raw:Record<string,unknown>){const code=raw.code?normalizedCode(raw.code):'KK-'+crypto.randomUUID().replaceAll('-','').slice(0,16).toUpperCase();const room=number(raw.room),daily=number(raw.daily);if(!Array.isArray(raw.skins)||raw.skins.length>100)throw Error('Liste de cosmétiques invalide.');const skins=[...new Set(raw.skins.map(id=>{if(typeof id==='number'&&isDaily365Costume(id))throw Error('Costume réservé au succès des 365 mots du jour.');if(typeof id==='number'&&isAdventCostume(id))throw Error('Costume réservé au calendrier de l’Avent.');if(id===93)throw Error('Ce costume personnel possède déjà son code privé unique.');if(typeof id!=='number'||!COSMETICS.some(c=>c.id===id))throw Error('Cosmétique inconnu.');return id;}))];if(!room&&!daily&&!skins.length)throw Error('Ajoute au moins une récompense.');const label=typeof raw.label==='string'?raw.label.trim():'';if(!label||label.length>80)throw Error('Donne un nom à la carte (80 caractères maximum).');return {id:crypto.randomUUID(),code,label,room,daily,skins,maxUses:couponLimit(raw.maxUses)};}
export async function catalogueSettings(db:D1Database):Promise<CatalogueSettings>{await ensureReservedGift(db);const rows=await db.prepare('SELECT item,price,currency,mode,message FROM cosmetic_settings').all<ItemSettings&{item:number}>();return Object.fromEntries(rows.results.map(({item,...settings})=>[item,settings]));}
export type GiftContents={label:string;room:number;daily:number;skins:number[]};

async function giftDigest(code:string) {
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code));
 return 'SHA256:'+Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
}

export async function giftContents(db:D1Database,lookup:{id:string}|{code:string;account:string;id?:string}):Promise<GiftContents|null>{
 const row='code' in lookup
  ?await db.prepare(`SELECT label,room,daily,skins FROM gift_codes WHERE (code=? OR code=?)
    AND (? IS NULL OR id=?) AND enabled=1 AND (max_uses IS NULL OR used<max_uses)
    AND NOT EXISTS(SELECT 1 FROM gift_redemptions WHERE coupon=gift_codes.id AND account=?)`)
    .bind(lookup.code,await giftDigest(lookup.code),lookup.id??null,lookup.id??null,lookup.account)
    .first<{label:string;room:number;daily:number;skins:string}>()
  :await db.prepare(`SELECT label,room,daily,skins FROM gift_codes WHERE id=? AND code NOT LIKE 'SHA256:%'
    AND enabled=1 AND (max_uses IS NULL OR used<max_uses)`).bind(lookup.id)
    .first<{label:string;room:number;daily:number;skins:string}>();
 return row?{...row,skins:JSON.parse(row.skins) as number[]}:null;
}

/** The claim, global counter and all rewards commit in one serial D1 transaction. */
export async function redeemGift(db:D1Database,account:string,code:string,now=Date.now()){
 const id=crypto.randomUUID(),hashed=await giftDigest(code);
 const statements=[
 db.prepare(`INSERT OR IGNORE INTO gift_redemptions(id,coupon,account,room,daily,skins,created_at)
 SELECT ?,id,?,room,daily,skins,? FROM gift_codes WHERE (code=? OR code=?) AND enabled=1
 AND (max_uses IS NULL OR used<max_uses) AND NOT EXISTS(SELECT 1 FROM gift_redemptions WHERE coupon=gift_codes.id AND account=?)`).bind(id,account,now,code,hashed,account),
 db.prepare('UPDATE gift_codes SET used=used+1 WHERE id=(SELECT coupon FROM gift_redemptions WHERE id=?)').bind(id),
 db.prepare("INSERT INTO economy_ledger(id,player,currency,delta,item,created_at) SELECT 'gift:'||id||':room',account,'room',room,NULL,created_at FROM gift_redemptions WHERE id=? AND room>0").bind(id),
 db.prepare("INSERT INTO economy_ledger(id,player,currency,delta,item,created_at) SELECT 'gift:'||id||':daily',account,'daily',daily,NULL,created_at FROM gift_redemptions WHERE id=? AND daily>0").bind(id),
 db.prepare("INSERT INTO economy_ledger(id,player,currency,delta,item,created_at) SELECT 'gift:'||r.id||':skin:'||j.value,r.account,'room',0,j.value,r.created_at FROM gift_redemptions r,json_each(r.skins) j WHERE r.id=?").bind(id),
 ];
 const result=await db.batch(statements);if(!result[0].meta.changes){const old=await db.prepare('SELECT 1 FROM gift_redemptions r JOIN gift_codes c ON c.id=r.coupon WHERE (c.code=? OR c.code=?) AND r.account=?').bind(code,hashed,account).first();return {ok:false,error:old?'Ce code a déjà été utilisé sur votre compte.':'Code inconnu, désactivé ou limite d’utilisations atteinte.'};}
 const reward=await db.prepare('SELECT room,daily,skins FROM gift_redemptions WHERE id=?').bind(id).first<{room:number;daily:number;skins:string}>();return {ok:true,reward:{room:reward!.room,daily:reward!.daily,skins:JSON.parse(reward!.skins) as number[]}};
}

// Only a high-entropy code digest is shipped. The private code is handed to its owner separately.
export const PRIVATE_FOX_GIFT={id:'reserved-foxmage-emmanuel-2026',item:93,hash:'b6f15e0c11aa651b7be8574dd90bc182b8c97f24ed67a854fbbcbfb7f85c973f'} as const;
const reservedReady=new WeakSet<object>();
export async function ensureReservedGift(db:D1Database){if(reservedReady.has(db))return;await db.batch([db.prepare("INSERT OR IGNORE INTO gift_codes(id,code,label,room,daily,skins,max_uses,created_at) VALUES(?,?,?,0,0,'[93]',1,?)").bind(PRIVATE_FOX_GIFT.id,'SHA256:'+PRIVATE_FOX_GIFT.hash,'Rune · Renard mage personnel',Date.now()),db.prepare("INSERT OR IGNORE INTO cosmetic_settings(item,price,currency,mode,message,updated_at) VALUES(93,0,'room','coupon',?,?)").bind('Création personnelle réservée à son propriétaire. Aucun code public.',Date.now())]);reservedReady.add(db);}
