import assert from 'node:assert/strict';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
import {cosmeticsURI} from './economy-modules.mjs';
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
const runtime=uri("export const jsx=(type,props)=>({type,props});export const jsxs=jsx;export const Fragment='fragment';");
const profileURI=uri(compile(readFileSync('lib/profile.ts','utf8')));
let source=compile(readFileSync('app/components/ProfileEditor.tsx','utf8')).replaceAll('"react/jsx-runtime"',JSON.stringify(runtime)).replace(/import \{[^}]+\} from 'react';/,"const useState=(v)=>globalThis.wardrobeTest.state(v),useRef=v=>({current:v}),useEffect=()=>{};").replace("'../../lib/profile'",JSON.stringify(profileURI)).replace("'../../lib/cosmetics'",JSON.stringify(cosmeticsURI)).replace("import Avatar from './Avatar';","const Avatar='avatar';").replace("import OutfitFavorites from './OutfitFavorites';","const OutfitFavorites='favorites';").replace("import CosmeticShop from './CosmeticShop';","const CosmeticShop='shop';").replace(/import \{[^}]+\} from '\.\/Currency';/,"const CurrencyAmount='currency';").replace(/import \{[^}]+\} from 'lucide-react';/,"const Bookmark='icon',LayoutGrid='icon',Palette='icon',Drama='icon',Smile='icon',Scissors='icon',Eye='icon',Droplet='icon',MessageCircle='icon',Glasses='icon',Shirt='icon',Crown='icon',Sparkles='icon',Layers='icon',ArrowRight='icon',Check='icon',LockKeyhole='icon',Shuffle='icon',X='icon';");
source=source.replace("'../../lib/player-badges'",JSON.stringify(uri(compile(readFileSync('lib/player-badges.ts','utf8')))));
const {default:Editor}=await import(uri(source)),{DEFAULT_AVATAR}=await import(profileURI);
const flatten=n=>Array.isArray(n)?n.flatMap(flatten):n&&typeof n==='object'?[n,...flatten(n.props?.children)]:[];
const text=n=>Array.isArray(n)?n.map(text).join(''):n&&typeof n==='object'?text(n.props?.children):String(n??'');
const values=[],oldNow=Date.now;let cursor=0,tree;
try{
 Date.now=()=>Date.parse('2026-11-02T12:00:00+01:00');
 globalThis.wardrobeTest={state(init){const i=cursor++;if(!(i in values))values[i]=init;return [values[i],v=>values[i]=typeof v==='function'?v(values[i]):v];}};
 const render=()=>{cursor=0;tree=Editor({initial:{version:1,name:'Test',avatar:DEFAULT_AVATAR},inRoom:false,onSave:async()=>{}});return flatten(tree);};
 render();values[2]={room:100,daily:10,owned:[11,39]};render();
 const cards=()=>flatten(tree).filter(n=>n.type==='button'&&n.props['aria-label']?.includes(' : '));
 const button=label=>flatten(tree).find(n=>n.type==='button'&&(text(n)===label||n.props['aria-label']===label));
 const future=()=>cards().find(n=>n.props['aria-label'].startsWith('Père Noël en cachemire :'));
 assert.equal(cards().length,1,'Only owned costumes shown initially');button('Tous').props.onClick();render();const costumeCount=cards().length;assert.ok(costumeCount>50);assert.equal(future().props.disabled,true);assert.ok(text(future()).includes('15 novembre'));
 const original=JSON.stringify(values[6]);future().props.onClick();assert.equal(JSON.stringify(values[6]),original);assert.equal(values[3],'avatar','Future lock never opens shop');
 button('Possédés').props.onClick();render();assert.equal(cards().length,1);assert.ok(cards().every(n=>!n.props.disabled));
 button('Non possédés').props.onClick();render();assert.equal(cards().length,costumeCount-1);assert.ok(cards().every(n=>n.props.className.includes('locked')));assert.equal(future().props.disabled,true);
 const badgeCostumes=(await import(cosmeticsURI)).BADGE_COSTUMES.filter(costume=>costume.badge!=='oeuf-365');
 assert.equal(badgeCostumes.length,8);
 for(const costume of badgeCostumes){
  const card=cards().find(option=>option.props['aria-label'].startsWith(costume.name+' :'));
  assert.ok(card?.props.disabled);
  assert.doesNotMatch(text(card),/Hors saison|Boutique|Code cadeau/);
 }
 for(const [name,goal] of [
  ['Le Peinard des salons','500 parties de Kikalmo terminées'],
  ['Le Pisteur de voyelles','2\u202f000 bonnes réponses dans Kikalmo'],
  ['Le Triomphateur','50 premières places au Mot du jour'],
 ]){
  const card=cards().find(option=>option.props['aria-label'].startsWith(name+' :'));
  assert.ok(card.props['aria-label'].includes('Diamant · '+goal));
  assert.ok(text(card).includes(goal));
 }
 button('Tous').props.onClick();render();assert.equal(cards().length,costumeCount);
 Date.now=()=>Date.parse('2027-01-20T12:00:00+01:00');render();assert.ok(text(future()).includes('Hors saison'));assert.equal(future().props.disabled,true);
 values[2].owned.push(234);render();
 const exclusive=cards().find(n=>n.props['aria-label'].startsWith('Maître des paquets :'));exclusive.props.onClick();assert.equal(values[6].costume,234);
 values[2].owned.push(245);render();
 const peinard=cards().find(option=>option.props['aria-label']==='Le Peinard des salons : équiper');
 assert.equal(peinard.props.disabled,false);peinard.props.onClick();assert.equal(values[6].costume,245);
 const ownedPumpkin=cards().find(n=>n.props['aria-label'].startsWith('Citrouille des veillées :'));assert.equal(ownedPumpkin.props.disabled,false);ownedPumpkin.props.onClick();assert.equal(values[6].costume,39,'Previously purchased costume remains equipable outside the season');
 values[2]={room:0,daily:0,owned:[]};button('Possédés').props.onClick();render();assert.equal(cards().length,0);assert.ok(text(tree).includes('Aucun article possédé'));
 button('Tous').props.onClick();values[2]={room:0,daily:0,owned:[],catalogue:{90:{price:1,currency:'room',mode:'coupon',message:'À gagner au tournoi.'}}};render();const giftSkin=()=>cards().find(n=>n.props['aria-label'].startsWith('Phénix solaire :'));assert.equal(giftSkin().props.disabled,true);assert.ok(text(giftSkin()).includes('À gagner au tournoi.'));values[2].owned=[90];render();assert.equal(giftSkin().props.disabled,false);giftSkin().props.onClick();assert.equal(values[6].costume,90);
 // Collection choices must show the actual equipped costume and accessories, just like base choices.
 button('Tous').props.onClick();values[6]={...DEFAULT_AVATAR,costume:93,headwear:11,adornment:15,fabric:48,premiumHair:34};render();
 button('Yeux').props.onClick();render();
 const lagon=cards().find(n=>n.props['aria-label'].startsWith('Regards lagon :'));
 const lagonPreview=flatten(lagon).find(n=>n.type==='avatar');
 assert.deepEqual(lagonPreview.props.value,{...values[6],premiumEyes:36});
 assert.equal(lagonPreview.props.effectsMotion,true,'Runes must pulse even when sprite animation is disabled in collection cards');
 assert.equal(lagonPreview.props.animated,false);
 const baseEyes=flatten(tree).find(n=>n.type==='button'&&n.props.title==='Endormis');
 assert.equal(flatten(baseEyes).find(n=>n.type==='avatar').props.value.costume,93);
 assert.equal(flatten(tree).find(n=>n.props.role==='dialog').props.tabIndex,-1,'Dialog receives initial focus without opening a text keyboard');
 button('Tout').props.onClick();render();
 assert.ok(button('Miel')&&button('Sans costume')&&flatten(tree).some(n=>n.props?.title==='Endormis'));
 button('Favoris').props.onClick();render();assert.ok(flatten(tree).some(n=>n.type==='favorites'));assert.ok(!button('Possédés'));
 button('Couleurs').props.onClick();render();assert.ok(!button('Sans costume'));
 button('Lavande').props.onClick();render();assert.equal(button('Lavande').props['aria-pressed'],true);
 flatten(tree).find(n=>n.props?.type==='color').props.onChange({currentTarget:{value:'#217d75'}});render();assert.equal(values[6].color,'#217d75');
 console.log('Passed full wardrobe catalogue, upcoming/expired locks, three ownership filters, empty collections, no future purchase/equip and retained seasonal ownership.');
}finally{Date.now=oldNow;delete globalThis.wardrobeTest;}
