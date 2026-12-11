import ts from 'typescript';
import {readFileSync,readdirSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import sharp from 'sharp';
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
const profile=uri(compile(readFileSync('lib/profile.ts','utf8')));
const puppet=uri(compile(readFileSync('lib/puppet.ts','utf8')));
const geometry=uri(compile(readFileSync('lib/puppet-registration.ts','utf8').replace("import registration from './puppet-registration.json';",'const registration='+readFileSync('lib/puppet-registration.json','utf8')+';')));
const morph=uri(compile(readFileSync('lib/puppet-morphology.ts','utf8').replace("import morphologies from './puppet-morphologies.json';",'const morphologies='+readFileSync('lib/puppet-morphologies.json','utf8')+';')));
const cosmetics=uri(compile(readFileSync('lib/cosmetics.ts','utf8')));
const facewear=uri(compile(readFileSync('lib/facewear.ts','utf8').replace("import assets from './accessory-assets.json';",'const assets='+readFileSync('lib/accessory-assets.json','utf8')+';').replace("'./cosmetics'",JSON.stringify(cosmetics)).replace("'./puppet-morphology'",JSON.stringify(morph))));
const crownLayers=uri(compile(readFileSync('app/components/CrownLayers.tsx','utf8')).replaceAll('"react/jsx-runtime"',JSON.stringify(import.meta.resolve('react/jsx-runtime'))).replace("'react'",JSON.stringify(import.meta.resolve('react'))));
const collectionArt=uri(compile(readFileSync('app/components/CollectionArt.tsx','utf8').replace("import assets from '../../lib/collection-accessories.json';",'const assets='+readFileSync('lib/collection-accessories.json','utf8')+';')).replaceAll('"react/jsx-runtime"',JSON.stringify(import.meta.resolve('react/jsx-runtime'))).replace("'../../lib/puppet-morphology'",JSON.stringify(morph)).replace("'./CrownLayers'",JSON.stringify(crownLayers)));
const collectionEffects=uri(compile(readFileSync('app/components/CollectionEffects.tsx','utf8').replace("import accessories from '../../lib/collection-accessories.json';",'const accessories='+readFileSync('lib/collection-accessories.json','utf8')+';')).replaceAll('"react/jsx-runtime"',JSON.stringify(import.meta.resolve('react/jsx-runtime'))));
const cosmeticArt=uri(compile(readFileSync('app/components/CosmeticArt.tsx','utf8').replace("import assets from '../../lib/accessory-assets.json';",'const assets='+readFileSync('lib/accessory-assets.json','utf8')+';')).replaceAll('"react/jsx-runtime"',JSON.stringify(import.meta.resolve('react/jsx-runtime'))).replace("'./CollectionArt'",JSON.stringify(collectionArt)).replace("'../../lib/cosmetics'",JSON.stringify(cosmetics)).replace("'../../lib/puppet-morphology'",JSON.stringify(morph)).replace("'../../lib/facewear'",JSON.stringify(facewear)).replace("'./CrownLayers'",JSON.stringify(crownLayers)));
const costumes=uri(compile(readFileSync('lib/costumes.ts','utf8').replace("import assets from './costume-assets.json';",'const assets='+readFileSync('lib/costume-assets.json','utf8')+';').replace("import maskAssets from './costume-mask-assets.json';",'const maskAssets='+readFileSync('lib/costume-mask-assets.json','utf8')+';')));
const timingModel=uri(compile(readFileSync('lib/ultimate-timing.ts','utf8')));
const badgeSheets=JSON.parse(readFileSync('lib/badge-costume-sprites.json','utf8'));
const badgeEffects=uri(compile(readFileSync('app/components/BadgeCostumeEffects.tsx','utf8')
 .replace("import sheets from '../../lib/badge-costume-sprites.json';",'const sheets='+JSON.stringify(badgeSheets)+';'))
 .replace("'../../lib/ultimate-timing'",JSON.stringify(timingModel))
 .replaceAll('"react/jsx-runtime"',JSON.stringify(import.meta.resolve('react/jsx-runtime'))));
const volcanoModel=uri(compile(readFileSync('lib/morgath.ts','utf8')).replace("'./ultimate-timing'",JSON.stringify(timingModel)));
const spriteModel=uri(compile(readFileSync('lib/ultimate-sprites.ts','utf8')).replace("'./morgath'",JSON.stringify(volcanoModel)).replace("'./ultimate-timing'",JSON.stringify(timingModel)));
const spriteArt=uri(compile(readFileSync('app/components/UltimateSprite.tsx','utf8')).replaceAll('"react/jsx-runtime"',JSON.stringify(import.meta.resolve('react/jsx-runtime'))));
const sizing=uri(compile(readFileSync('lib/avatar-sizing.ts','utf8').replace("'./profile'",JSON.stringify(profile)).replace("import framing from './avatar-framing.json';",'const framing='+readFileSync('lib/avatar-framing.json','utf8')+';')));
let source=compile(readFileSync('app/components/Avatar.tsx','utf8').replace("import hairstyles from '../../lib/hair-assets.json';",'const hairstyles='+readFileSync('lib/hair-assets.json','utf8')+';')).replace("'../../lib/costumes'",JSON.stringify(costumes)).replace("'./CosmeticArt'",JSON.stringify(cosmeticArt));
source=source.replace("'./CollectionArt'",JSON.stringify(collectionArt)).replace("'./CollectionEffects'",JSON.stringify(collectionEffects));
const sceneModule=name=>uri(compile(readFileSync('app/components/'+name+'.tsx','utf8')).replaceAll('"react/jsx-runtime"',JSON.stringify(import.meta.resolve('react/jsx-runtime'))));
source=source.replace("'./CostumeBeard'",JSON.stringify(sceneModule('CostumeBeard')));
source=source.replace("'./BadgeCostumeEffects'",JSON.stringify(badgeEffects));


source=source.replace("'./UltimateSprite'",JSON.stringify(spriteArt)).replace("'../../lib/ultimate-sprites'",JSON.stringify(spriteModel));
source=source.replace("'../../lib/avatar-sizing'",JSON.stringify(sizing));
source=source.replace("'../../lib/facewear'",JSON.stringify(facewear));
source=source.replace("'../../lib/cosmetics'",JSON.stringify(cosmetics));
source=source.replaceAll('"react/jsx-runtime"',JSON.stringify(import.meta.resolve('react/jsx-runtime'))).replace("'react'",JSON.stringify(import.meta.resolve('react'))).replace("'../../lib/profile'",JSON.stringify(profile)).replace("'../../lib/puppet'",JSON.stringify(puppet)).replace("'../../lib/puppet-registration'",JSON.stringify(geometry)).replace("'../../lib/puppet-morphology'",JSON.stringify(morph));
const {PuppetArt,default:Avatar}=await import(uri(source));
export {Avatar};
export const {costumePlacement,costumeIdentityFit,costumeFeaturesTransform}=await import(costumes);
export const {cosmeticHeadBounds}=await import(cosmeticArt);
export const {puppetPose}=await import(puppet);
export const {ultimateSpritePose,spriteUrls,ULTIMATE_SPRITE_IDS}=await import(spriteModel);
const assets={};for(const name of ['body','eyes','mouth','parts'])assets[name]=(await sharp('public/puppets/'+name+'.webp').png().toBuffer()).toString('base64');
const v2={};for(const name of ['heads','outfits','noses','neck','hair','tuft'])v2[name]=(await sharp('public/puppets/v2/'+name+'.webp').png().toBuffer()).toString('base64');
const costumeImages={};for(const a of [...JSON.parse(readFileSync('lib/costume-assets.json','utf8')),...JSON.parse(readFileSync('lib/costume-mask-assets.json','utf8'))])costumeImages[a.key]=(await sharp('public'+a.url).png().toBuffer()).toString('base64');
const accessoryImages={};for(const a of [...JSON.parse(readFileSync('lib/accessory-assets.json','utf8')),...JSON.parse(readFileSync('lib/collection-accessories.json','utf8'))]){const pixels=(await sharp('public'+a.url).png().toBuffer()).toString('base64');accessoryImages[a.key]=pixels;accessoryImages[a.url.split('/').at(-1).replace(/\.webp$/,'')]=pixels;}
const hairImages={};for(const a of JSON.parse(readFileSync('lib/hair-assets.json','utf8')))hairImages[a.key]=(await sharp('public'+a.url).png().toBuffer()).toString('base64');
const strips={};for(const name of readdirSync('public/puppets/strips-v1').filter(n=>n.endsWith('.webp')))strips[name.slice(0,-5)]=(await sharp('public/puppets/strips-v1/'+name).png().toBuffer()).toString('base64');
const giftImages={};
for(const part of ['base','lid'])giftImages[part]=(await sharp('public/seasonal/wool-gift-'+part+'.webp').png().toBuffer()).toString('base64');
const spriteImages={};for(const url of new Set([...ULTIMATE_SPRITE_IDS.flatMap(spriteUrls),...Object.values(badgeSheets).map(sheet=>sheet.url)]))spriteImages[url]=(await sharp('public'+url).png().toBuffer()).toString('base64');
export function renderPuppetMarkup(value,frame,id='qa',expression='idle',size=256,sizing='standard',motionTime=0,effectsMotion=false){return renderToStaticMarkup(createElement(PuppetArt,{value,frame,id,expression,sizing,motionTime,effectsMotion,label:'Avatar de contrôle'})).replace('width="256" height="256"',`width="${size}" height="${size}"`);}
export function renderPuppet(value,frame,id='qa',expression='idle',size=256,sizing='standard',motionTime=0,effectsMotion=false){
 const svg=renderPuppetMarkup(value,frame,id,expression,size,sizing,motionTime,effectsMotion);
 return svg.replaceAll(/href="\/seasonal\/wool-gift-(base|lid)\.webp"/g,(_,part)=>'href="data:image/png;base64,'+giftImages[part]+'"')
  .replaceAll(/href="\/puppets\/strips-v1\/([a-z0-9-]+)\.webp"/g,(_,name)=>'href="data:image/png;base64,'+strips[name]+'"').replaceAll(/href="\/puppets\/hair-shop\/([a-z]+)\.webp"/g,(_,name)=>'href="data:image/png;base64,'+hairImages[name]+'"').replaceAll(/href="\/puppets\/accessories-v2\/([a-z0-9-]+)\.webp"/g,(_,name)=>'href="data:image/png;base64,'+accessoryImages[name]+'"').replaceAll(/href="\/puppets\/christmas\/([a-z]+)\.webp"/g,(_,name)=>'href="data:image/png;base64,'+accessoryImages[name]+'"').replaceAll(/href="\/puppets\/costumes\/([a-z0-9-]+)\.webp"/g,(_,name)=>'href="data:image/png;base64,'+costumeImages[name]+'"').replaceAll(/href="\/puppets\/(?:ultimate-sprites|badge-sprites)\/([a-z0-9-]+)\.webp"/g,url=>'href="data:image/png;base64,'+spriteImages[url.slice(6,-1)]+'"').replaceAll(/href="\/puppets\/v2\/([a-z]+)\.webp"/g,(_,name)=>'href="data:image/png;base64,'+v2[name]+'"').replaceAll(/href="\/puppets\/([a-z]+)\.webp\?v=\d+"/g,(_,name)=>'href="data:image/png;base64,'+assets[name]+'"');
}
