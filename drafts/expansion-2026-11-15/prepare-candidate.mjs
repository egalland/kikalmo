import {readFileSync,writeFileSync,mkdirSync,cpSync,existsSync,symlinkSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,dirname,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const root=fileURLToPath(new URL('.',import.meta.url)),repo=fileURLToPath(new URL('../../',import.meta.url));
const targetArg=process.argv.indexOf('--target'),target=resolve(targetArg<0?join(repo,'.sites-runtime/expansion-candidate'):process.argv[targetArg+1]);
if(target===resolve(repo)&&!process.argv.includes('--approved-by-emmanuel'))throw Error('Live integration requires Emmanuel’s explicit approval of the presented visuals (AGENTS.md).');
const partial=process.argv.includes('--partial'),briefs=JSON.parse(readFileSync(root+'briefs.json','utf8'));
const measured=JSON.parse(readFileSync(root+'costume-fits.json','utf8'));
const metadata=briefs.items.flatMap(item=>{try{return [JSON.parse(readFileSync(root+'metadata/'+item.id+'.json','utf8'))];}catch{return [];}});
if(!partial&&metadata.length!==73)throw Error('The complete collection requires45 costumes and28 separate accessories');
const ids=new Set(metadata.map(x=>x.id)),items=briefs.items.filter(x=>ids.has(x.id));
if(target!==resolve(repo)){
 mkdirSync(target,{recursive:true});
 for(const name of execFileSync('git',['ls-files','-z'],{cwd:repo,encoding:'utf8'}).split('\0').filter(Boolean)){
  if(name.startsWith('drafts/'))continue;
  const output=join(target,name);mkdirSync(dirname(output),{recursive:true});cpSync(join(repo,name),output);
 }
 if(!existsSync(join(target,'node_modules')))symlinkSync(join(repo,'node_modules'),join(target,'node_modules'),'dir');
}
const load=p=>readFileSync(join(repo,p),'utf8'),save=(p,value)=>{mkdirSync(dirname(join(target,p)),{recursive:true});writeFileSync(join(target,p),value);};
const replace=(text,needle,value)=>{if(!text.includes(needle))throw Error('Source anchor missing: '+needle.slice(0,90));return text.replace(needle,value);};
const palette=['#477e8b','#b48c55','#438f91','#a47a4e','#c09c48','#687f8a','#bb654e','#815ca7','#755064','#5a9d9c','#9c738d','#a14c63','#d3af43','#567e77'];
const familyIndex=new Map(briefs.families.map((f,i)=>[f.key,i]));
const rows=items.map(item=>({id:item.id,name:item.name,kind:item.type==='costume'?'costume':item.placement==='headwear'?'collectionHeadwear':'collectionAdornment',asset:item.key,color:palette[familyIndex.get(item.family)??3],currency:'room',price:item.price}));
const details=Object.fromEntries(items.map(item=>[item.id,{title:item.title,description:item.description??(item.type==='costume'?`${item.name} : une tenue de laine brodée de la collection « ${item.title} ».`:item.placement==='headwear'?'Coiffe indépendante à associer aux autres équipements de votre personnage.':item.placement==='companion'?'Petit compagnon indépendant qui accompagne votre personnage.':'Broche indépendante à associer à vos vêtements et costumes.'),...(item.effect?{effect:item.effect}:{})}]));
let cosmetics=load('lib/cosmetics.ts');
const existingIds=[...cosmetics.matchAll(/\bid\s*:\s*(\d+)|"id"\s*:\s*(\d+)/g)].map(m=>Number(m[1]??m[2]));
if(rows.some(r=>existingIds.includes(r.id)))throw Error('A new catalogue ID is already in use; reconcile before activation.');
cosmetics=replace(cosmetics,'\n] as const;','\n'+rows.map(r=>' '+JSON.stringify(r)+',').join('\n')+'\n] as const;');
cosmetics=replace(cosmetics,'export const ULTIMATE_IDS:number[]=[90,91,92,93];','export const ULTIMATE_IDS:number[]=[90,91,92,93,162,163,164];');
cosmetics=replace(cosmetics,"export const COSMETIC_DETAILS:Record<number,{title:string;description:string;effect?:string}>={","export const COSMETIC_DETAILS:Record<number,{title:string;description:string;effect?:string}>={\n"+Object.entries(details).map(([id,d])=>' '+id+':'+JSON.stringify(d)+',').join('\n'));
save('lib/cosmetics.ts',cosmetics);
let profile=load('lib/profile.ts');profile=replace(profile,"if(id>=94&&id<=96)return 'facewear';","if(id>=120&&id<=164)return 'costume';if(id>=200&&id<=227)return id%2===0?'headwear':'adornment';if(id>=94&&id<=96)return 'facewear';");save('lib/profile.ts',profile);
const costumeAssets=JSON.parse(load('lib/costume-assets.json'));
for(const a of measured.filter(a=>ids.has(a.id))){
 const scale=Math.min(460/a.bounds.height,480/a.bounds.width),x=128-(a.face.x+a.face.width/2)*scale,y=122-(a.face.y+a.face.height/2)*scale;
 const {draftPath,type,bytes,sourceFile,promptSha256,...asset}=a;asset.url='/puppets/costumes/'+a.key+'.webp';asset.stage={x:x+(a.bounds.x+a.bounds.width/2)*scale-250,y:y+(a.bounds.y+a.bounds.height/2)*scale-240,width:500,height:480};costumeAssets.push(asset);
 save('public'+asset.url,readFileSync(root+a.draftPath));
}
save('lib/costume-assets.json',JSON.stringify(costumeAssets,null,2)+'\n');
let costumes=load('lib/costumes.ts');costumes=costumes.replace(/export const COSTUME_IDS=\[[^\]]+\]/,'export const COSTUME_IDS='+JSON.stringify(costumeAssets.map(a=>a.id)));save('lib/costumes.ts',costumes);
const accessoryAssets=items.filter(i=>i.type==='accessory').map(item=>{
 const a=metadata.find(a=>a.id===item.id);if(item.placement==='headwear'&&!a.headContact)throw Error('Missing scalp contact for '+item.key);
 const asset={...a,sourceWidth:a.width,sourceHeight:a.height,placement:item.placement,rearVeil:!!a.rearVeil,headContact:a.headContact??null,url:'/puppets/accessories-v2/'+a.key+'.webp'};
 save('public'+asset.url,readFileSync(root+a.draftPath));return asset;
});
save('lib/collection-accessories.json',JSON.stringify(accessoryAssets,null,2)+'\n');
for(const name of ['CollectionArt.tsx','CollectionEffects.tsx'])save('app/components/'+name,readFileSync(root+'integration/'+name+'.template','utf8'));
let art=load('app/components/CosmeticArt.tsx');
art="import CollectionArt,{collectionAccessoryBounds,type Costume as CollectionCostume} from './CollectionArt';\n"+art;
art=replace(art,' const item=COSMETICS.find(c=>c.id===id),asset=item&&assets.find(a=>a.key===item.kind);'," const custom=collectionAccessoryBounds(id,shape,body,form);if(custom)return custom;\n const item=COSMETICS.find(c=>c.id===id),asset=item&&assets.find(a=>a.key===item.kind);");
art=replace(art,"offsetY=0,layer='all',costumeFace,faceForm}","offsetY=0,layer='all',costumeFace,faceForm,costume}");
art=replace(art,'faceForm?:FaceForm}){','faceForm?:FaceForm;costume?:CollectionCostume}){');
art=replace(art," const item=COSMETICS.find(c=>c.id===id);if(!item", " if(id!==undefined&&id>=200&&id<=227)return <CollectionArt id={id} shape={shape} body={body} faceForm={faceForm} costume={costume} layer={layer}/>;\n const item=COSMETICS.find(c=>c.id===id);if(!item");save('app/components/CosmeticArt.tsx',art);
let avatar=load('app/components/Avatar.tsx');
avatar=replace(avatar,"'use client';","'use client';\nimport {collectionAccessoryBounds,collectionRearHeadwear} from './CollectionArt';\nimport CollectionEffects,{CollectionCostumeSprite} from './CollectionEffects';");
avatar=replace(avatar,'[90,91,92,93].includes(a.costume)','[90,91,92,93,162,163,164].includes(a.costume)');
avatar=replace(avatar,' const headphones=[11,12].includes(a.headwear||0);',' const collectionRear=collectionRearHeadwear(a.headwear);\n const headphones=[11,12].includes(a.headwear||0);');
avatar=replace(avatar,'{headphones&&<CosmeticArt id={a.headwear}',"{collectionRear&&<CosmeticArt id={a.headwear} shape={a.shape} body={frame.body} faceForm={premiumFace} layer=\"rear\"/>}\n  {headphones&&<CosmeticArt id={a.headwear}");
avatar=replace(avatar,'{!rear&&!headphones&&<CosmeticArt id={a.headwear} shape={a.shape} body={frame.body} faceForm={premiumFace}/>}',"{!rear&&!headphones&&<CosmeticArt id={a.headwear} shape={a.shape} body={frame.body} faceForm={premiumFace} layer={collectionRear?'front':'all'}/>}");
avatar=replace(avatar," const viewport=sizing==='uniform'?uniformAvatarStage(a,costume,adornmentOffset,maskBounds,headBounds):stage;"," const adornmentBounds=collectionAccessoryBounds(a.adornment,a.shape,frame.body,undefined,costume);\n const viewport=sizing==='uniform'?uniformAvatarStage(a,costume,adornmentOffset,maskBounds,headBounds,adornmentBounds):stage;");
avatar=replace(avatar,'   {ultimate&&<>','   <CollectionEffects costume={costume} id={id} expression={expression}/>\n   {ultimate&&<>');
avatar=replace(avatar,'   <image className="puppet-costume" data-costume={costume.id} data-integrated-facewear={costume.integratedFacewear} href={costume.url} x={costume.x} y={costume.y} width={costume.renderWidth} height={costume.renderHeight}/>','   {costume.id>=162?<CollectionCostumeSprite costume={costume} id={id}/>:<image className="puppet-costume" data-costume={costume.id} data-integrated-facewear={costume.integratedFacewear} href={costume.url} x={costume.x} y={costume.y} width={costume.renderWidth} height={costume.renderHeight}/>}');
avatar=replace(avatar,'<CosmeticArt id={a.adornment} shape={a.shape} body={frame.body} offsetY={adornmentOffset}/>','<CosmeticArt id={a.adornment} shape={a.shape} body={frame.body} offsetY={adornmentOffset} costume={costume}/>');save('app/components/Avatar.tsx',avatar);
let sizing=load('lib/avatar-sizing.ts');sizing=replace(sizing,'headwear?:{x:number;y:number;width:number;height:number}){','headwear?:{x:number;y:number;width:number;height:number},adornment?:{x:number;y:number;width:number;height:number}){');sizing=replace(sizing,' if(a.adornment)add(table.shop', ' if(adornment)add([adornment.x,adornment.y,adornment.width,adornment.height]);else if(a.adornment)add(table.shop');save('lib/avatar-sizing.ts',sizing);
save('app/avatar-catalog.css',load('app/avatar-catalog.css')+'\n'+readFileSync(root+'integration/collection-effects.css','utf8'));
save('.expansion-candidate.json',JSON.stringify({status:'visual-approval-pending',items:items.map(x=>x.id),costumes:costumeAssets.length,accessories:accessoryAssets.length},null,2)+'\n');
console.log(JSON.stringify({target,costumes:measured.length,accessories:accessoryAssets.length,productionCatalogueUnchanged:target!==resolve(repo)}));
