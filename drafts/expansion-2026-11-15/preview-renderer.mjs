import ts from 'typescript';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import sharp from 'sharp';
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
export async function createDraftRenderer(target){
 const read=p=>readFileSync(join(target,p),'utf8');
 const module=(s,imports={})=>{let out=compile(s);for(const [name,value] of Object.entries(imports))out=out.replaceAll("'"+name+"'",JSON.stringify(value)).replaceAll('"'+name+'"',JSON.stringify(value));return uri(out.replaceAll('"react/jsx-runtime"',JSON.stringify(import.meta.resolve('react/jsx-runtime'))).replaceAll("'react'",JSON.stringify(import.meta.resolve('react'))));};
 const profile=module(read('lib/profile.ts')),puppet=module(read('lib/puppet.ts'));
 const morph=module(read('lib/puppet-morphology.ts').replace("import morphologies from './puppet-morphologies.json';",'const morphologies='+read('lib/puppet-morphologies.json')+';'));
 const geometry=module(read('lib/puppet-registration.ts').replace("import registration from './puppet-registration.json';",'const registration='+read('lib/puppet-registration.json')+';'));
 const cosmetics=module(read('lib/cosmetics.ts'));
 const facewear=module(read('lib/facewear.ts').replace("import assets from './accessory-assets.json';",'const assets='+read('lib/accessory-assets.json')+';'),{'./cosmetics':cosmetics,'./puppet-morphology':morph});
 const costumes=module(read('lib/costumes.ts').replace("import assets from './costume-assets.json';",'const assets='+read('lib/costume-assets.json')+';').replace("import maskAssets from './costume-mask-assets.json';",'const maskAssets='+read('lib/costume-mask-assets.json')+';'));
 const collectionArt=module(read('app/components/CollectionArt.tsx').replace("import assets from '../../lib/collection-accessories.json';",'const assets='+read('lib/collection-accessories.json')+';'),{'../../lib/puppet-morphology':morph});
 const effects=module(read('app/components/CollectionEffects.tsx').replace("import accessories from '../../lib/collection-accessories.json';",'const accessories='+read('lib/collection-accessories.json')+';'));
 const art=module(read('app/components/CosmeticArt.tsx').replace("import assets from '../../lib/accessory-assets.json';",'const assets='+read('lib/accessory-assets.json')+';'),{'./CollectionArt':collectionArt,'../../lib/cosmetics':cosmetics,'../../lib/puppet-morphology':morph,'../../lib/facewear':facewear});
 const sizing=module(read('lib/avatar-sizing.ts').replace("import framing from './avatar-framing.json';",'const framing='+read('lib/avatar-framing.json')+';'),{'./profile':profile});
 const avatar=module(read('app/components/Avatar.tsx').replace("import hairstyles from '../../lib/hair-assets.json';",'const hairstyles='+read('lib/hair-assets.json')+';'),{'../../lib/avatar-sizing':sizing,'../../lib/costumes':costumes,'./CosmeticArt':art,'./CollectionArt':collectionArt,'./CollectionEffects':effects,'../../lib/facewear':facewear,'../../lib/cosmetics':cosmetics,'../../lib/profile':profile,'../../lib/puppet':puppet,'../../lib/puppet-registration':geometry,'../../lib/puppet-morphology':morph});
 const {PuppetArt}=await import(avatar),{puppetPose}=await import(puppet),base={shape:0,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#f8d779'};
 const render=(value,id='draft',expression='idle',size=256,sizing='uniform')=>renderToStaticMarkup(createElement(PuppetArt,{value:{...base,...value},frame:puppetPose(0,0,expression,0,0,false),id,expression,effectsMotion:true,sizing,label:'Aperçu du personnage'})).replace('width="256" height="256"',`width="${size}" height="${size}"`);
 const pngCache=new Map();
 async function embed(svg){
  const paths=[...new Set([...svg.matchAll(/href="(\/[^\"]+)"/g)].map(m=>m[1]))];
  for(const url of paths){const path=url.split('?')[0];if(!pngCache.has(path))pngCache.set(path,(await sharp(join(target,'public',path)).png().toBuffer()).toString('base64'));svg=svg.replaceAll('href="'+url+'"','href="data:image/png;base64,'+pngCache.get(path)+'"');}
  return svg;
 }
 const model=await import(costumes),equipment=await import(collectionArt),faces=await import(facewear),identity=await import(profile);
 return {render,embed,puppetPose,base,...model,...equipment,...faces,...identity};
}
