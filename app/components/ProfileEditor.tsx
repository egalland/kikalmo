'use client';
import {useEffect,useRef,useState} from 'react';
import {Bookmark,Check,ChevronLeft,ChevronRight,Drama,LockKeyhole,Palette,Pencil,Search,Shirt,ShoppingBag,Shuffle,Smile,X} from 'lucide-react';
import Avatar from './Avatar';
import OutfitFavorites from './OutfitFavorites';
import {CurrencyAmount} from './Currency';
import CosmeticShop from './CosmeticShop';
import {BADGE_COSTUMES,COSMETICS,catalogue,availableItem,itemSeason,type Wallet} from '../../lib/cosmetics';
import {BADGES,TIERS} from '../../lib/player-badges';
import {COLORS,PARTS,DEFAULT_AVATAR,SHOP_SLOTS,cleanAvatar,equipItem,removeItem,shopSlot,shufflePart,shuffleColor,randomAvatar,randomName,type Avatar as AvatarData,type PartKey,type Profile,type ShopSlot} from '../../lib/profile';
type Category = PartKey | 'color' | 'costume' | 'headwear' | 'adornment' | 'fabric' | 'favorites';
type Item = ReturnType<typeof catalogue>[number];
type Piece = {category:Category; name:string; owned:boolean} & (
 {kind:'part'; part:PartKey; index:number} | {kind:'item'; item:Item} | {kind:'color'; color:string}
);
const families = [
 {label:'Tenues', icon:Drama, categories:['costume','outfit','headwear','adornment']},
 {label:'Visage', icon:Smile, categories:['shape','hair','eyes','nose','mouth','accessory']},
 {label:'Matières', icon:Palette, categories:['color','fabric']},
 {label:'Favoris', icon:Bookmark, categories:['favorites']},
] satisfies {label:string; icon:typeof Drama; categories:Category[]}[];
const categories:Record<Category,string> = {
 costume:'Costumes',outfit:'Vêtements',headwear:'Chapeaux et casques',adornment:'Broches et effets',
 shape:'Visages',hair:'Coiffures',eyes:'Yeux',nose:'Nez',mouth:'Bouches',accessory:'Accessoires de visage',
 color:'Couleurs',fabric:'Motifs',favorites:'Favoris',
};
const slotCategory:Record<ShopSlot,Category> = {
 costume:'costume',headwear:'headwear',adornment:'adornment',fabric:'fabric',
 premiumEyes:'eyes',premiumHair:'hair',premiumFace:'shape',facewear:'accessory',
};
const removeLabels:Partial<Record<Category,{slot:ShopSlot;label:string}>> = {
 costume:{slot:'costume',label:'Sans costume'},headwear:{slot:'headwear',label:'Sans couvre-chef'},
 adornment:{slot:'adornment',label:'Sans broche ni effet'},fabric:{slot:'fabric',label:'Sans motif'},
 accessory:{slot:'facewear',label:'Retirer l’accessoire de visage'},
};
const hiddenByCostume = new Set<Category>(['outfit','hair','shape','headwear','fabric']);
const hiddenByMask = new Set<Category>(['shape','eyes','nose','mouth','fabric','color']);
function thumbnail(avatar:AvatarData, category:Category) {
 const result={...avatar};
 if(hiddenByCostume.has(category))delete result.costume;
 if(hiddenByMask.has(category))delete result.facewear;
 if(category==='hair')delete result.headwear;
 return result;
}
function searchable(value:string) {
 return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^a-z0-9]+/g,' ').trim();
}
const colorNames:Record<string,string>={'#d8fc70':'Anis','#c8b9ff':'Lavande','#ffae92':'Pêche','#8fe1dd':'Menthe','#f8d779':'Miel','#ff8eb2':'Framboise','#80baff':'Ciel','#f2ede0':'Écru','#bfa1ff':'Violette','#b5dd9b':'Pistache'};
const rewardUnits={
 'collection-noel':'paliers de Noël',
 'collection-ecussons':'écussons distincts',habitue:'parties de Kikalmo terminées',
 chasseur:'bonnes réponses dans Kikalmo','premiere-marche':'premières places au Mot du jour','oeuf-365':'mots du jour résolus',
};
const badgeUnlocks=new Map<number,{label:string;goal:string}>(BADGE_COSTUMES.map(costume=>{
 const badge=BADGES.find(entry=>entry.id===costume.badge)!;
 const label=badge.levels.length===1?badge.title:badge.title+' · '+TIERS[costume.tier-1];
 const goal=badge.levels[costume.tier-1].toLocaleString('fr-FR')+' '+rewardUnits[costume.badge];
 return [costume.id,{label,goal}];
}));
const premiumSlots:Partial<Record<PartKey,ShopSlot>>={
 hair:'premiumHair',eyes:'premiumEyes',shape:'premiumFace',accessory:'facewear',
};
function chooseBase(a:AvatarData,key:PartKey,index:number){
 const next={...a,[key]:index},slot=premiumSlots[key];
 if(slot)delete next[slot];
 return next;
}
function itemCategory(id?:number){
 const slot=id&&shopSlot(id);
 return slot?slotCategory[slot]:null;
}
type EditorProps={
 initial:Profile|null; legacyName?:string; quiz?:boolean; quickStart?:boolean;
 onSave:(p:Profile,revision?:number)=>Promise<void>; onCancel?:()=>void;
 inRoom:boolean; accountRevision?:number; inline?:boolean; initialItem?:number;
};
export default function ProfileEditor({initial,legacyName='',onSave,onCancel,inRoom,accountRevision,quickStart=false,quiz=false,inline=false,initialItem}:EditorProps){
 const [ownershipFilter,setOwnershipFilter]=useState<'all'|'owned'|'unowned'>('owned');
 const [selectedCategory,setCategory]=useState<Category|null>(()=>itemCategory(initialItem));
 const openingRevision=useRef(accountRevision);
 const [wallet,setWallet]=useState<Wallet|null>(null),[tab,setTab]=useState<'avatar'|'shop'>('avatar'),[focusId,setFocusId]=useState<number>();
 const [name,setName]=useState(initial?.name||legacyName||(quickStart?randomName(''):'') ),[avatar,setAvatar]=useState<AvatarData>(()=>initialItem?equipItem(initial?.avatar||DEFAULT_AVATAR,initialItem):cleanAvatar(initial?.avatar||DEFAULT_AVATAR)),[saving,setSaving]=useState(false),[error,setError]=useState(''),[walletError,setWalletError]=useState('');
 const [compact,setCompact]=useState(quickStart&&!inline);
 const [query,setQuery]=useState(''),[editingName,setEditingName]=useState(!name.trim()),[feedback,setFeedback]=useState('');
 const results=useRef<HTMLDivElement>(null),nameInput=useRef<HTMLInputElement>(null);

 const dialog=useRef<HTMLDivElement>(null),cancel=useRef(onCancel),savingRef=useRef(saving);cancel.current=onCancel;savingRef.current=saving;
 async function loadWallet(){try{const r=await fetch('/api/economy');const d=await r.json() as Wallet&{error?:string};if(!r.ok)throw Error(d.error);setWallet(d);setWalletError('');}catch(e){setWalletError(e instanceof Error?e.message:'Collection indisponible.');}}
 useEffect(()=>{void loadWallet();const refresh=()=>void loadWallet();window.addEventListener('kikalmo-wallet-updated',refresh);return()=>window.removeEventListener('kikalmo-wallet-updated',refresh);},[]);
 useEffect(()=>{if(inline)return;const previous=document.activeElement as HTMLElement,el=dialog.current,original=document.body.style.overflow;el?.focus({preventScroll:true});document.body.style.overflow='hidden';
 function keyboard(e:KeyboardEvent){if(e.key==='Escape'){e.preventDefault();if(!savingRef.current)cancel.current?.();}if(e.key==='Tab'&&el&&el.contains(document.activeElement)){const items=Array.from(el.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),summary,textarea:not(:disabled),[tabindex="0"]')).filter(node=>node.getClientRects().length>0),first=items[0],last=items.at(-1);if(e.shiftKey&&(document.activeElement===first||document.activeElement===el)){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}}
 function keepFocus(e:FocusEvent){if((e.target as HTMLElement)?.closest('.gift-code-modal'))return;if(el&&!el.contains(e.target as Node))el.querySelector<HTMLElement>('button:not(:disabled)')?.focus();}document.addEventListener('keydown',keyboard);document.addEventListener('focusin',keepFocus);return()=>{document.body.style.overflow=original;document.removeEventListener('keydown',keyboard);document.removeEventListener('focusin',keepFocus);previous?.focus();};},[compact,inline]);
 function focusTab(selector:'#store-tab'|'#character-tab'){
  requestAnimationFrame(()=>{
   const button=dialog.current?.querySelector<HTMLButtonElement>(selector);
   button?.focus({preventScroll:true});
   if(inline)button?.scrollIntoView({block:'nearest'});
  });
 }
 function openShop(id?:number){
  setFocusId(id);setTab('shop');setError('');
  const panel=dialog.current?.querySelector('#store-panel');
  if(panel)panel.scrollTop=0;
  focusTab('#store-tab');
 }
 function returnToWardrobe(id?:number){
  if(id&&wallet?.owned.includes(id)){
   setAvatar(a=>equipItem(a,id));
   setOwnershipFilter('owned');setCategory(itemCategory(id));setQuery('');setFeedback('');
  }
  setTab('avatar');
  focusTab('#character-tab');
 }
 const unowned=SHOP_SLOTS.find(slot=>avatar[slot]&&!wallet?.owned.includes(avatar[slot]!));
 async function save(e:React.FormEvent){e.preventDefault();if(saving||tab!=='avatar')return;if(unowned){openShop(avatar[unowned]);setError('Débloque cet article avant de le porter.');return;}if(!name.trim()||name.trim().length>20){setError('Choisis un pseudo de 1 à 20 caractères.');setTab('avatar');setEditingName(true);return;}setSaving(true);setError('');try{await onSave({version:1,name:name.trim(),avatar:cleanAvatar(avatar)},openingRevision.current);}catch(e){setError(e instanceof Error?e.message:'Enregistrement impossible.');setSaving(false);}}
 const owned=new Set(wallet?.owned);
 const collection=catalogue(wallet,wallet?.owned??[]);
 const costumes=collection.filter(item=>shopSlot(item.id)==='costume'&&owned.has(item.id));
 // New players can immediately try their base clothes without opening an empty category.
 const category=selectedCategory??(wallet&&!costumes.length&&ownershipFilter==='owned'?'outfit':'costume');
 useEffect(()=>{if(results.current)results.current.scrollTop=0;},[category,query,ownershipFilter]);
 const costumeName=COSMETICS.find(item=>item.id===avatar.costume)?.name??'Sans costume';
 const family=families.find(entry=>(entry.categories as Category[]).includes(category))!;
 const pieces:Piece[]=[];
 for(const part of PARTS)part.options.forEach((name,index)=>pieces.push({kind:'part',part:part.key,index,category:part.key,name,owned:true}));
 for(const color of COLORS)pieces.push({kind:'color',color,category:'color',name:colorNames[color],owned:true});
 for(const item of collection){
  const slot=shopSlot(item.id);
  if(slot)pieces.push({kind:'item',item,category:slotCategory[slot],name:item.name,owned:owned.has(item.id)});
 }
 const words=searchable(query).split(' ').filter(Boolean);
 const searching=words.length>0;
 const matches=pieces.filter(piece=>{
  if(!searching)return piece.category===category;
  const badge=piece.kind==='item'?badgeUnlocks.get(piece.item.id)?.label:'';
  const haystack=searchable([piece.name,categories[piece.category],badge].join(' '));
  return words.every(word=>haystack.includes(word));
 });
 const shown=matches.filter(piece=>ownershipFilter==='all'||piece.owned===(ownershipFilter==='owned'));
 const groupPart=PARTS.find(part=>part.key===category);
 const remove=removeLabels[category];
 function isSelected(piece:Piece){
  if(piece.kind==='color')return avatar.color===piece.color;
  if(piece.kind==='item')return avatar[shopSlot(piece.item.id)!]===piece.item.id;
  const slot=premiumSlots[piece.part];
  return avatar[piece.part]===piece.index&&(!slot||!avatar[slot]);
 }
 function tryPiece(piece:Piece){
  if(piece.kind==='color')return {...avatar,color:piece.color};
  if(piece.kind==='part')return chooseBase(avatar,piece.part,piece.index);
  return equipItem(avatar,piece.item.id);
 }
 // Accessoires already include a base “Sans accessoire” option.
 const removable=remove&&remove.slot!=='facewear'?remove:null;
 const cycle=searching?[]:shown.filter(piece=>piece.owned);
 const current=cycle.findIndex(isSelected);
 const canCycle=cycle.length>0&&(!!removable||cycle.length>1||current<0);
 const caption=searching||category==='favorites'?costumeName:
  cycle[current]?.name??pieces.find(piece=>piece.category===category&&isSelected(piece))?.name??
  (category==='color'?avatar.color:removable?.label??categories[category]);
 const previousLabel=category==='costume'?'Costume précédent':'Précédent · '+categories[category];
 const nextLabel=category==='costume'?'Costume suivant':'Suivant · '+categories[category];
 function movePiece(direction:-1|1){
  if(!canCycle)return;
  const next=current<0?(direction===1?0:cycle.length-1):current+direction;
  if(removable&&(next<0||next===cycle.length))setAvatar(removeItem(avatar,removable.slot));
  else setAvatar(tryPiece(cycle[(next+cycle.length)%cycle.length]));
  setFeedback('');
 }
 function changeCategory(value:Category|null){
  setCategory(value);setQuery('');setFeedback('');
 }
 function offerAll(){setOwnershipFilter('all');}
 function wear(choice:AvatarData,label:string){
  setAvatar(choice);setFeedback(label);
 }
 function renderPiece(piece:Piece){
  const selected=isSelected(piece),choice=tryPiece(piece);
  if(piece.kind==='color'){
   return <button type="button" className={'cabine-swatch'+(selected?' selected':'')} key={piece.color} aria-label={piece.name} aria-pressed={selected} onClick={()=>wear(choice,piece.name)}>
    <i aria-hidden="true" style={{backgroundColor:piece.color}}>{selected&&<Check size={15}/>}</i><strong>{piece.name}</strong>
   </button>;
  }
  if(piece.kind==='part'){
   const {part,index,name}=piece;
   return <button type="button" key={part+'-'+index} className={selected?'selected':''} aria-label={name} aria-pressed={selected} title={name} onClick={()=>wear(choice,name)}>
    <Avatar value={thumbnail(choice,part)} animated={false} effectsMotion/><strong>{name}</strong>{selected&&<small><Check size={12}/> Équipé</small>}
   </button>;
  }
  const {item,owned:isOwned}=piece;
  const available=item.mode!=='coupon'&&availableItem(item.id),season=itemSeason(item.id);
  const startsAt=season&&'startsAt' in season?season.startsAt:undefined;
  const future=startsAt!==undefined&&Date.now()<startsAt;
  const badge=badgeUnlocks.get(item.id);
  const unavailableLabel=badge?badge.label+' · '+badge.goal:item.mode==='coupon'?item.message:future?'À venir · '+new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',timeZone:'Europe/Paris'}).format(startsAt!):item.id===94?'Chaque 5 novembre · heure de Paris':'Hors saison';
  return <button type="button" key={item.id} disabled={!isOwned&&!available} className={(selected?'selected ':'')+(!isOwned?'locked':'')} aria-pressed={selected} aria-label={item.name+(isOwned?' : équiper':available?' : ouvrir la boutique pour déverrouiller':' : verrouillé · '+unavailableLabel)} onClick={()=>{
   if(isOwned)wear(choice,item.name);
   else if(available)openShop(item.id);
  }}>
   <Avatar value={thumbnail(choice,piece.category)} animated={false} effectsMotion/><strong>{item.name}</strong>
   {isOwned?(selected&&<small><Check size={12}/> Équipé</small>):badge?<small title={badge.label}><LockKeyhole size={11}/>{badge.goal}</small>:<small title={item.mode==='coupon'?item.message:undefined} className={item.mode==='coupon'?'gift-unlock-hint':undefined}><LockKeyhole size={11}/>{available?<><CurrencyAmount amount={item.price} currency={item.currency}/></>:<>{unavailableLabel||(item.mode==='coupon'?'Code cadeau':'Indisponible')}</>}</small>}
  </button>;
 }
 if(compact)return <div className="modal-backdrop profile-backdrop">
  <div ref={dialog} tabIndex={-1} className="quick-profile" role="dialog" aria-modal="true" aria-labelledby="quick-profile-title">
   <button className="close-modal" type="button" disabled={saving} onClick={onCancel} aria-label="Fermer"><X size={22}/></button>
   <h2 id="quick-profile-title">Choisis ton pseudo</h2>
   <div className="quick-avatar"><Avatar value={avatar} label="Ton personnage"/></div>
   <form onSubmit={save}>
    <label className="sr-only" htmlFor="quick-name">Pseudo</label>
    <div className="quick-name-row">
     <input id="quick-name" maxLength={20} autoComplete="nickname" value={name} onChange={e=>setName(e.target.value)} disabled={saving}/>
     <button type="button" className="random-button" disabled={saving} aria-label="Autre pseudo et personnage" onClick={()=>{setAvatar(a=>randomAvatar(a));setName(n=>randomName(n));}}><Shuffle size={20}/></button>
    </div>
    {error&&<p className="notice error" role="alert">{error}</p>}
    <button type="submit" className="primary" disabled={saving||!name.trim()}>{saving?'Connexion…':quiz?'Jouer à QUIZKALMO':'Jouer à Kikalmo'}</button>
    <button type="button" className="text-button" disabled={saving} onClick={()=>setCompact(false)}>Personnaliser</button>
   </form>
  </div>
 </div>;
 return <div className={inline?'fitting-inline':'modal-backdrop profile-backdrop'}>
  <div ref={dialog} tabIndex={inline?undefined:-1} className="profile-modal atelier-modal cabine-modal fitting-room" role={inline?'region':'dialog'} aria-modal={inline?undefined:true} aria-labelledby="profile-title">
   <header className="cabine-header fitting-header">
    <h2 className="sr-only" id="profile-title">Vestiaire</h2>
    <div className="atelier-tabs atelier-main-tabs" role="tablist" aria-label="Vestiaire et boutique" onKeyDown={event=>{
     if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
     event.preventDefault();
     const shop=event.key==='End'||(event.key!=='Home'&&tab==='avatar');
     if(shop)openShop();else returnToWardrobe();
    }}>
     <button type="button" id="character-tab" role="tab" tabIndex={tab==='avatar'?0:-1} aria-selected={tab==='avatar'} aria-controls="character-panel" onClick={()=>returnToWardrobe()}><Shirt size={17} aria-hidden="true"/>{inline?'Ma tenue':'Vestiaire'}</button>
     <button type="button" id="store-tab" role="tab" tabIndex={tab==='shop'?0:-1} aria-selected={tab==='shop'} aria-controls="store-panel" onClick={()=>openShop()}><ShoppingBag size={17} aria-hidden="true"/>Boutique</button>
    </div>
    {!inline&&onCancel&&<button type="button" className="close-modal" onClick={onCancel} disabled={saving} aria-label="Annuler les modifications"><X size={22}/></button>}
   </header>
   {walletError&&<p className="notice error" role="alert">{walletError} <button type="button" onClick={()=>void loadWallet()}>Réessayer</button></p>}
   <form onSubmit={save} className="cabine-form">
    <fieldset disabled={saving} className="profile-fieldset">
     <section id="character-panel" role="tabpanel" aria-labelledby="character-tab" hidden={tab!=='avatar'}>
      {tab==='avatar'&&<div className="profile-editor-grid cabine-grid">
       <aside className="profile-preview cabine-preview" aria-label="Aperçu de la tenue">
        <div className="cabine-stage">
         <div className="avatar-stage"><Avatar value={avatar} label="Aperçu de ton personnage"/></div>
         <div className="cabine-cycle" role="group" aria-label={'Parcourir · '+categories[category]}>
          <button type="button" aria-label={previousLabel} title={previousLabel} disabled={!canCycle} onClick={()=>movePiece(-1)}><ChevronLeft size={20}/></button>
          <button type="button" aria-label={nextLabel} title={nextLabel} disabled={!canCycle} onClick={()=>movePiece(1)}><ChevronRight size={20}/></button>
         </div>
        </div>
        <strong className="cabine-look" aria-live="polite">{caption}</strong>
        <div className="cabine-identity">
         {editingName?<div className="cabine-name-row">
          <input ref={nameInput} id="profile-name" aria-label="Pseudo" autoComplete="nickname" maxLength={20} value={name} placeholder="Pseudo" onChange={e=>setName(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(name.trim())setEditingName(false);}}}/>
          <button type="button" aria-label="Pseudo aléatoire" onClick={()=>setName(n=>randomName(n))}><Shuffle size={15}/></button>
          <button type="button" aria-label="Valider le pseudo" disabled={!name.trim()} onClick={()=>setEditingName(false)}><Check size={16}/></button>
         </div>:<button type="button" aria-label={'Modifier le pseudo de '+name} onClick={()=>{setEditingName(true);requestAnimationFrame(()=>nameInput.current?.focus());}}>{name}<Pencil size={14}/></button>}
        </div>
        <button type="button" className="shuffle-all cabine-shuffle" onClick={()=>{setAvatar(a=>randomAvatar(a));setFeedback('Traits mélangés');}}><Shuffle size={16}/><span>Mélanger les traits</span></button>
        <div className="cabine-feedback" role="status">{feedback&&feedback!==caption?feedback:''}</div>
       </aside>
       <div className="profile-controls cabine-library">
        <div className="cabine-toolbar fitting-tools">
         <div className="cabine-search"><Search size={18} aria-hidden="true"/>
          <input type="search" aria-label="Rechercher un objet" placeholder="Rechercher…" value={query} onChange={e=>setQuery(e.currentTarget.value)} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault();}}/>
          {query&&<button type="button" aria-label="Effacer la recherche" onClick={e=>{setQuery('');e.currentTarget.parentElement?.querySelector('input')?.focus();}}><X size={16}/></button>}
         </div>
         <nav className="cabine-families" aria-label="Familles du vestiaire">
          {families.map(entry=><button type="button" key={entry.label} aria-pressed={entry===family&&!searching} onClick={()=>changeCategory(entry.categories[0]==='costume'&&ownershipFilter==='owned'?null:entry.categories[0])}><entry.icon size={17} aria-hidden="true"/><span>{entry.label}</span></button>)}
         </nav>
         {(category!=='favorites'||searching)&&<div className="cabine-options">
          {!searching&&<label className="cabine-select"><span className="sr-only">Catégorie</span>
           <select aria-label="Catégorie" value={category} onChange={e=>changeCategory(e.currentTarget.value as Category)}>
            {family.categories.map(key=><option key={key} value={key}>{categories[key]}</option>)}
           </select></label>}
          <label className="cabine-select"><span className="sr-only">Possession</span>
           <select aria-label="Possession" value={ownershipFilter} onChange={e=>setOwnershipFilter(e.currentTarget.value as typeof ownershipFilter)}>
            <option value="owned">Mes articles</option><option value="all">Tous</option><option value="unowned">À débloquer</option>
           </select></label>
         </div>}
        </div>
        <div ref={results} className="cabine-results fitting-catalog" role="region" aria-label="Objets du vestiaire" tabIndex={0}>
         {!searching&&category==='favorites'?<OutfitFavorites avatar={avatar} owned={wallet?.owned} onEquip={a=>wear(a,'')}/>:<>
          <h3 className="sr-only" aria-live="polite">{searching?'Résultats':categories[category]} ({shown.length})</h3>
          <div className="cabine-results-head">
           {!searching&&groupPart&&ownershipFilter!=='unowned'&&<button type="button" className="cabine-random" aria-label={'Choisir au hasard · '+groupPart.label} onClick={()=>{const next=shufflePart(avatar,groupPart.key);wear(next,groupPart.options[next[groupPart.key]]);}}><Shuffle size={16}/></button>}
           {!searching&&category==='color'&&ownershipFilter!=='unowned'&&<button type="button" className="cabine-random" aria-label="Couleur aléatoire" onClick={()=>{const next=shuffleColor(avatar);wear(next,colorNames[next.color]);}}><Shuffle size={16}/></button>}
           {!searching&&remove&&(remove.slot!=='facewear'||avatar.facewear)&&<button type="button" className="wardrobe-none" aria-pressed={!avatar[remove.slot]} onClick={()=>wear(removeItem(avatar,remove.slot),remove.label)}>{remove.label}</button>}
          </div>
          {!searching&&avatar.costume&&hiddenByCostume.has(category)&&<div className="cabine-fit-note"><span>Caché par le costume.</span> <button type="button" onClick={()=>wear(removeItem(avatar,'costume'),'Sans costume')}>Retirer le costume</button></div>}
          {!searching&&avatar.facewear&&hiddenByMask.has(category)&&<div className="cabine-fit-note"><span>Caché par le masque.</span> <button type="button" onClick={()=>wear(removeItem(avatar,'facewear'),'Masque retiré')}>Retirer le masque</button></div>}
          {shown.length>0&&<div className={!searching&&category==='color'?'color-swatches cabine-swatches':'wardrobe-options cabine-cards'}>{shown.map(renderPiece)}</div>}
          {!searching&&category==='color'&&ownershipFilter!=='unowned'&&<label className="wardrobe-custom-color"><input type="color" value={avatar.color} onChange={e=>{const color=e.currentTarget.value;wear({...avatar,color},colorNames[color]||color);}}/>Couleur libre <small>{colorNames[avatar.color]||avatar.color}</small></label>}
          {shown.length===0&&<div className="cabine-empty">
           <p>{!wallet&&!walletError&&ownershipFilter!=='all'?'Chargement…':searching?'Aucun résultat.':ownershipFilter==='owned'?'Aucun article possédé.':'Aucun article à débloquer.'}</p>
           {wallet&&!searching&&category==='costume'&&ownershipFilter==='owned'&&<button type="button" onClick={()=>changeCategory('outfit')}>Essayer les vêtements</button>}
           {matches.length>0&&ownershipFilter!=='all'?<button type="button" onClick={offerAll}>Tout voir</button>:searching&&<button type="button" onClick={()=>setQuery('')}>Effacer la recherche</button>}
          </div>}
         </>}
        </div>
       </div>
      </div>}
     </section>
     <section id="store-panel" role="tabpanel" aria-labelledby="store-tab" hidden={tab!=='shop'}><CosmeticShop visible={tab==='shop'} avatar={avatar} wallet={wallet} onWallet={setWallet} onCharacter={returnToWardrobe} focusId={focusId} embedded/></section>
    </fieldset>
    {error&&<div className="notice error" role="alert">{error}</div>}
    <div className="profile-bottom cabine-footer">
     {inRoom&&<p className="cabine-room-note">La partie continue.</p>}
     {inline&&onCancel&&<button type="button" className="cabine-cancel" disabled={saving} onClick={onCancel}>Annuler</button>}
     {tab==='avatar'
      ? <button type="submit" className="primary" disabled={saving||!!unowned}><Check size={18} aria-hidden="true"/>{saving?'Enregistrement…':quickStart?'Enregistrer et jouer':'Enregistrer'}</button>
      : <button type="button" className="primary" onClick={()=>returnToWardrobe()}><Shirt size={18} aria-hidden="true"/>Retour au vestiaire</button>}
    </div>
   </form>
  </div>
 </div>;
}
