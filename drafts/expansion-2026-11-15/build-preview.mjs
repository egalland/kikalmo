import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {createDraftRenderer} from './preview-renderer.mjs';
const root=fileURLToPath(new URL('.',import.meta.url)),repo=fileURLToPath(new URL('../../',import.meta.url)),target=join(repo,'.sites-runtime/expansion-candidate');
const briefs=JSON.parse(readFileSync(root+'briefs.json','utf8')),manifest=JSON.parse(readFileSync(join(target,'.expansion-candidate.json'),'utf8'));
const renderer=await createDraftRenderer(target),paths=new Set(),items=[];
const stash=svg=>svg.replace(/href="(\/[^\"]+)"/g,(_,url)=>{const path=url.split('?')[0];paths.add(path);return 'data-asset="'+path+'"';});
for(const item of briefs.items.filter(x=>manifest.items.includes(x.id))){
 const url='/puppets/'+(item.type==='costume'?'costumes/':'accessories-v2/')+item.key+'.webp';paths.add(url);
 const value=item.type==='costume'?{costume:item.id}:item.placement==='headwear'?{headwear:item.id}:{adornment:item.id};
 const previews={};for(const emotion of ['idle','found','victory'])previews[emotion]=stash(renderer.render(value,'preview-'+item.id+'-'+emotion,emotion));
 if(item.type==='costume')for(const mask of [94,95,96])previews['mask'+mask]=stash(renderer.render({...value,facewear:mask},'preview-'+item.id+'-'+mask));
 const {prompt,visual,...metadata}=item;items.push({...metadata,url,description:item.description??(item.type==='costume'?'Une nouvelle tenue de laine brodée, avec un visage qui reste personnalisable.':item.placement==='headwear'?'Une coiffe indépendante, à porter avec le visage et les autres équipements de votre choix.':item.placement==='companion'?'Un petit compagnon indépendant pour accompagner votre personnage.':'Une broche de laine indépendante pour compléter vos vêtements et costumes.'),previews});
}
const assets={};for(const path of [...paths].sort())assets[path]=readFileSync(join(target,'public',path)).toString('base64');
const safe=data=>JSON.stringify(data).replaceAll('<','\\u003c');
const html=readFileSync(root+'preview-template.html','utf8').replace('__AVATAR_CSS__',readFileSync(join(target,'app/avatar-catalog.css'),'utf8')).replace('__DATA__',safe({families:[...briefs.families,{key:'ultimes',title:'Les ultimes vivants'}],items})).replace('__ASSETS__',safe(assets));
writeFileSync(root+'Kikalmo-nouvelles-collections.html',html);writeFileSync(join(target,'public','collection-preview.html'),html);
console.log(JSON.stringify({file:root+'Kikalmo-nouvelles-collections.html',articles:items.length,embeddedTextures:paths.size,bytes:Buffer.byteLength(html)}));
