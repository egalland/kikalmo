'use client';
import {useEffect,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,Gift,RotateCcw,Search,Shirt,Sparkles} from 'lucide-react';
import {COSMETICS,catalogue,ULTIMATE_IDS,COSMETIC_DETAILS,CURRENCY_LABELS,CHRISTMAS_IDS,ANONYMOUS_MASK_ID,isSeasonal,availableItem,christmasActive,type Currency,type Wallet} from '../../lib/cosmetics';
import {previewItem,shopCategory,type Avatar as AvatarData,type ShopSlot} from '../../lib/profile';
import Avatar from './Avatar';
import GiftCodeModal from './GiftCodeModal';
import {CurrencyIcon,CurrencyAmount} from './Currency';

type Rayon=ShopSlot|'accessories'|'ultimate'|'seasonal'|'christmas'|'all';
type ShopProps={
 avatar:AvatarData;wallet:Wallet|null;onWallet:(w:Wallet)=>void;
 onCharacter:(id:number)=>void;focusId?:number;visible?:boolean;embedded?:boolean;
};
const categories:{key:Rayon;label:string}[]=[
 {key:'all',label:'Tous les articles'},{key:'christmas',label:'Noël'},{key:'seasonal',label:'Halloween'},
 {key:'ultimate',label:'Tenues ultimes'},{key:'costume',label:'Costumes'},{key:'premiumFace',label:'Visages'},
 {key:'headwear',label:'Chapeaux et casques'},{key:'accessories',label:'Accessoires'},
 {key:'premiumHair',label:'Coiffures'},{key:'premiumEyes',label:'Yeux'},{key:'fabric',label:'Motifs'},
];
const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/gi,'oe').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const halloweenItem=(id:number)=>id>=39&&id<=49;
function inCategory(id:number,category:Rayon){
 if(category==='all')return true;
 if(category==='ultimate')return ULTIMATE_IDS.includes(id);
 if(category==='christmas')return CHRISTMAS_IDS.includes(id);
 if(category==='seasonal')return halloweenItem(id);
 return shopCategory(id)===category;
}

export default function CosmeticShop({avatar,wallet,onWallet,onCharacter,focusId,visible=true,embedded=false}:ShopProps){
 const [category,setCategory]=useState<Rayon>('all'),[currencies,setCurrencies]=useState<Currency[]>(['room','daily']);
 const [ownership,setOwnership]=useState<'all'|'owned'|'missing'>('all');
 const [preview,setPreview]=useState(availableItem(ANONYMOUS_MASK_ID)?ANONYMOUS_MASK_ID:availableItem(39)?39:25);
 const [busy,setBusy]=useState<number|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[now,setNow]=useState(Date.now());
 const [query,setQuery]=useState(''),[replay,setReplay]=useState(0),[giftOpen,setGiftOpen]=useState(false);
 const lock=useRef(false),featureRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(typeof window==='undefined'||!window.location)return;
  const params=new URLSearchParams(window.location.search);
  if((params.get('collection')==='christmas'||params.get('saison')==='noel')&&christmasActive()){
   setCategory('christmas');setPreview(CHRISTMAS_IDS[0]);
  }
 },[]);
 useEffect(()=>{
  if(typeof window==='undefined'||!visible)return;
  const offset=(wallet?.serverNow??Date.now())-Date.now();
  setNow(Date.now()+offset);
  const timer=window.setInterval(()=>setNow(Date.now()+offset),30000);
  return()=>window.clearInterval(timer);
 },[wallet?.serverNow,visible]);
 useEffect(()=>{
  const item=COSMETICS.find(c=>c.id===focusId);
  if(!visible||!item||!availableItem(item.id))return;
  setCategory(ULTIMATE_IDS.includes(item.id)?'ultimate':CHRISTMAS_IDS.includes(item.id)?'christmas':halloweenItem(item.id)?'seasonal':shopCategory(item.id)??'all');
  setQuery('');setOwnership('all');setCurrencies(['room','daily']);setPreview(item.id);
 },[focusId,visible]);
 if(!visible)return null;

 const anonymous=availableItem(ANONYMOUS_MASK_ID,now),christmas=christmasActive(now),halloween=availableItem(39,now);
 const shelves=categories.filter(c=>(c.key!=='seasonal'||halloween)&&(c.key!=='christmas'||christmas));
 const shelf=shelves.some(c=>c.key===category)?category:'all';
 const words=normalize(query).split(' ').filter(Boolean);
 const acquiredIds=new Set(wallet?.owned);
 const items=catalogue(wallet).filter(item=>{
  if(ownership!=='all'&&(!wallet||acquiredIds.has(item.id)!==(ownership==='owned')))return false;
  if(!currencies.includes(item.currency)||!inCategory(item.id,shelf))return false;
  if(item.mode!=='coupon'&&!availableItem(item.id,now))return false;
  if(!words.length)return true;
  const name=normalize([item.name,COSMETIC_DETAILS[item.id]?.title].join(' '));
  return words.every(word=>name.includes(word));
 });
 const featured=items.find(c=>c.id===preview)??items[0];
 const owned=featured&&wallet?.owned.includes(featured.id);
 const detail=featured&&COSMETIC_DETAILS[featured.id];
 const missing=featured&&wallet?Math.max(0,featured.price-wallet[featured.currency]):0;
 function browse(key:Rayon,id?:number){
  setCategory(key);setQuery('');setPreview(id??-1);setNotice('');setError('');
  if(id!==undefined)setOwnership('all');
  if(!currencies.length||id!==undefined)setCurrencies(['room','daily']);
 }
 function toggleCurrency(c:Currency){
  setCurrencies(previous=>previous.includes(c)?previous.filter(value=>value!==c):[...previous,c]);
 }
 function examine(id:number){
  setPreview(id);
  if(ULTIMATE_IDS.includes(id))setReplay(n=>n+1);
  featureRef.current?.focus({preventScroll:true});
  featureRef.current?.scrollIntoView({block:'nearest'});
 }
 function step(direction:number){
  if(!items.length)return;
  const i=items.findIndex(c=>c.id===featured?.id);
  setPreview(items[(i+direction+items.length)%items.length].id);
 }
 async function buy(id:number){
  const item=items.find(c=>c.id===id);
  if(!item||item.mode==='coupon'||!wallet||wallet.owned.includes(id)||wallet[item.currency]<item.price||!availableItem(id,now)||lock.current)return;
  lock.current=true;setBusy(id);setError('');setNotice('');
  try{
   const r=await fetch('/api/economy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({item:id})});
   const d=await r.json() as Wallet&{error?:string};
   if(Array.isArray(d.owned))onWallet(d);
   if(!r.ok)throw Error(d.error||'Achat impossible.');
   window.dispatchEvent(new Event('kikalmo-wallet-updated'));
   setNotice('Achat confirmé · '+item.name);
  }catch(e){setError(e instanceof Error?e.message:'Achat impossible.');}
  finally{lock.current=false;setBusy(null);}
 }

 return <section className="cosmetic-shop store-panel" aria-label="Boutique">
  <div className="shop-heading">
   {embedded?<button type="button" className="gift-shop-button" onClick={()=>setGiftOpen(true)}><Gift size={17} aria-hidden="true"/>Code cadeau</button>:<h1>Boutique</h1>}
   <div className="shop-balances" aria-label="Solde" aria-live="polite">
    {(['room','daily'] as const).map(c=><span key={c} title={CURRENCY_LABELS[c]}><b><CurrencyAmount currency={c} amount={wallet?.[c]??'…'}/></b></span>)}
   </div>
  </div>
  {giftOpen&&<GiftCodeModal onClose={()=>setGiftOpen(false)}/>}
  {anonymous&&<div className="seasonal-banner anonymous-seasonal-banner">
   <div className="seasonal-dolls" aria-hidden="true"><Avatar value={previewItem(avatar,ANONYMOUS_MASK_ID)} animated={false}/></div>
   <div><h4>Masque Anonymous</h4><small>Uniquement le 5 novembre</small></div>
   <button type="button" className="season-link" onClick={()=>browse('accessories',ANONYMOUS_MASK_ID)}>Voir le masque</button>
  </div>}
  {christmas&&<div className="seasonal-banner christmas-seasonal-banner">
   <div className="christmas-village-window" aria-hidden="true"><img src="/seasonal/christmas-village.webp" width="1600" height="596" alt="" decoding="async"/></div>
   <div className="christmas-collection-copy"><h4>Noël</h4><small>Jusqu’au 6 janvier</small></div>
   <button type="button" className="season-link" onClick={()=>browse(shelf==='christmas'?'all':'christmas')}>{shelf==='christmas'?'Tout voir':'Voir la collection'}</button>
  </div>}
  {halloween&&<div className="seasonal-banner halloween-seasonal-banner">
   <div className="seasonal-dolls" aria-hidden="true">{[40,39,41].map(id=><Avatar key={id} value={previewItem(avatar,id)} animated={false}/>)}</div>
   <div><h4>Halloween</h4><small>Jusqu’au 7 novembre</small></div>
   <button type="button" className="season-link" onClick={()=>browse(shelf==='seasonal'?'all':'seasonal')}>{shelf==='seasonal'?'Tout voir':'Voir la collection'}</button>
  </div>}

  <div className="shop-tools">
   <label className="shop-search">
    <Search size={17} aria-hidden="true"/>
    <input type="search" aria-label="Rechercher un article" placeholder="Rechercher…" value={query} onChange={e=>setQuery(e.currentTarget.value)}
     onKeyDown={e=>{if(e.key==='Enter')e.preventDefault();}}/>
   </label>
   <select aria-label="Catégorie" value={shelf} onChange={e=>browse(e.target.value as Rayon)}>
    {shelves.map(c=><option key={c.key} value={c.key}>{c.label}</option>)}
   </select>
   <fieldset className="shop-currency-filters">
    <legend className="sr-only">Monnaies affichées</legend>
    {(['room','daily'] as const).map(c=><label key={c} className="shop-currency-choice" title={CURRENCY_LABELS[c]}>
     <input type="checkbox" checked={currencies.includes(c)} onChange={()=>toggleCurrency(c)}/>
     <CurrencyIcon currency={c}/><span className="sr-only">{CURRENCY_LABELS[c]}</span>
    </label>)}
   </fieldset>
   <div role="group" aria-label="Possession des articles" className="shop-ownership">
    {([['all','Tous'],['owned','Obtenus'],['missing','Non obtenus']] as const).map(([key,label])=>
     <button type="button" key={key} aria-pressed={ownership===key} disabled={!wallet&&key!=='all'}
      onClick={()=>{setOwnership(key);setError('');setNotice('');}}>{label}</button>
    )}
   </div>
  </div>

  {featured&&<div ref={featureRef} tabIndex={-1} role="region" aria-label="Fiche de l’article"
   className={'store-feature'+(ULTIMATE_IDS.includes(featured.id)?' ultimate-feature':isSeasonal(featured.id)?' seasonal-feature':'')}>
   <div className="store-feature-art">
    <Avatar key={featured.id+'-'+replay} previewAnimation={ULTIMATE_IDS.includes(featured.id)} value={previewItem(avatar,featured.id)} animated={ULTIMATE_IDS.includes(featured.id)} label={'Aperçu de '+featured.name}/>
    <div className="feature-arrows">
     <button type="button" disabled={items.length<2} onClick={()=>step(-1)} aria-label="Article précédent"><ChevronLeft size={18}/></button>
     {ULTIMATE_IDS.includes(featured.id)&&<button type="button" className="ultimate-replay" aria-label="Rejouer l’animation" title="Rejouer l’animation" onClick={()=>setReplay(n=>n+1)}><RotateCcw size={18}/></button>}
     <button type="button" disabled={items.length<2} onClick={()=>step(1)} aria-label="Article suivant"><ChevronRight size={18}/></button>
    </div>
   </div>
   <div className="shop-item">
    <h4 aria-live="polite">{featured.name}</h4>
    {owned?<button type="button" className="primary" onClick={()=>onCharacter(featured.id)}><Shirt size={17} aria-hidden="true"/>Essayer</button>
     :featured.mode==='coupon'?<>
      {featured.message&&<p className="coupon-obtain-message">{featured.message}</p>}
      <button type="button" className="gift-shop-button" onClick={()=>setGiftOpen(true)}>Code cadeau</button>
     </>:<>
      <strong className="store-price"><CurrencyAmount amount={featured.price} currency={featured.currency}/></strong>
      <button type="button" className="primary" disabled={!wallet||busy!==null||missing>0} aria-label={'Acheter '+featured.name} onClick={()=>void buy(featured.id)}>{busy===featured.id?'Achat…':'Acheter'}</button>
      {missing>0&&<small>Il te manque <CurrencyAmount amount={missing} currency={featured.currency}/></small>}
     </>}
    {detail&&<details key={featured.id} className="cosmetic-details">
     <summary>Détails</summary><strong>{detail.title}</strong>
     <p>{detail.description}</p>{detail.effect&&<p><Sparkles size={14} aria-hidden="true"/> {detail.effect}</p>}
    </details>}
   </div>
  </div>}
  {error&&<p className="notice error" role="alert">{error}</p>}
  {notice&&<p className="shop-notice" role="status">{notice}</p>}
  {!items.length&&<div className="empty-shelf">
   <p role="status">{!currencies.length?'Choisis une monnaie.':'Aucun article trouvé.'}</p>
   <button type="button" onClick={()=>{browse('all');setOwnership('all');setCurrencies(['room','daily']);}}>Tout voir</button>
  </div>}
  <div className="shop-catalog">{items.map(item=>{
   const acquired=wallet?.owned.includes(item.id);
   return <div key={item.id} className={'shop-card'+(featured?.id===item.id?' selected':'')+(ULTIMATE_IDS.includes(item.id)?' ultimate-card':'')}>
    <button type="button" className="shop-preview" onClick={()=>examine(item.id)} aria-label={'Examiner '+item.name} aria-pressed={featured?.id===item.id}>
     {ULTIMATE_IDS.includes(item.id)&&<span className="seasonal-tag ultimate-rarity">Ultime</span>}
     {isSeasonal(item.id)&&<span className="seasonal-tag">Éphémère</span>}
     <Avatar value={previewItem(avatar,item.id)} animated={ULTIMATE_IDS.includes(item.id)}/>
     <strong>{item.name}</strong>
     {!acquired&&item.mode==='coupon'&&<small>Code cadeau</small>}
    </button>
    {acquired?<button type="button" className="shop-action" onClick={()=>onCharacter(item.id)} aria-label={'Essayer '+item.name}><Shirt size={16} aria-hidden="true"/>Essayer</button>
     :item.mode!=='coupon'&&<button type="button" className="shop-action" aria-label={'Acheter '+item.name+' · '+item.price+' '+CURRENCY_LABELS[item.currency].toLocaleLowerCase('fr')} disabled={!wallet||busy!==null||wallet[item.currency]<item.price} onClick={()=>void buy(item.id)}>
      {busy===item.id?'Achat…':<>Acheter <CurrencyAmount amount={item.price} currency={item.currency}/></>}
     </button>}
   </div>;
  })}</div>
  <details className="shop-help">
   <summary>Comment gagner des pièces et des étoiles ?</summary>
   <p><CurrencyIcon currency="room"/> Réponds à 5 manches et termine la partie pour gagner 3 pièces. Gagne 1 pièce par première bonne réponse, ou 1 pièce tous les 3 mots en solo, jusqu’à 3 pièces bonus.</p>
   <p><CurrencyIcon currency="daily"/> Au Mot du jour, les trois premiers gagnent 5, 3 et 2 étoiles. Les autres participants gagnent 1 étoile. Les gains sont versés après minuit, heure de Paris.</p>
  </details>
 </section>;
}
