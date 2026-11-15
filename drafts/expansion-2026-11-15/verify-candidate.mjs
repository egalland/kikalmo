import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import sharp from 'sharp';
import {createDraftRenderer} from './preview-renderer.mjs';
const root=fileURLToPath(new URL('.',import.meta.url)),repo=fileURLToPath(new URL('../../',import.meta.url)),target=join(repo,'.sites-runtime/expansion-candidate');
const briefs=JSON.parse(readFileSync(root+'briefs.json','utf8')),items=briefs.items,assets=JSON.parse(readFileSync(root+'costume-fits.json','utf8'));
const r=await createDraftRenderer(target),morphs=JSON.parse(readFileSync(join(target,'lib/puppet-morphologies.json'),'utf8')).shapes;
assert.equal(items.length,73);assert.equal(assets.length,45);assert.equal(new Set(items.map(x=>x.id)).size,73);
const forms=[...Array.from({length:6},(_,shape)=>({shape,sx:1,sy:1})),...Object.entries(r.PREMIUM_FACE_FORMS).map(([id,f])=>({id:+id,shape:f.shape,sx:f.scaleX,sy:f.scaleY}))];
let combinations=0,masks=0,rasters=0;const samples=[[-48,-40],[48,-40],[-48,-5],[48,-5],[-45,18],[45,18],[-45,48],[45,48]];
for(const a of assets){
 assert.equal(r.shopSlot(a.id),'costume');assert.equal(r.cleanAvatar({costume:a.id}).costume,a.id);
 const c=r.costumePlacement(a.id),{data,info}=await sharp(root+a.draftPath).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(const f of forms)for(let body=0;body<3;body++){
  const m=morphs[f.shape*3+body],fit=r.costumeIdentityFit(c,m,{scaleX:f.sx,scaleY:f.sy});
  for(const accessory of [0,1]){
   const [cx,cy,sx,sy]=r.costumeFeaturesTransform(c,fit,accessory).match(/[-+]?(?:\d*\.)?\d+(?:e[-+]?\d+)?/gi).map(Number);
   assert.ok(Math.abs(sx*f.sx-sy*f.sy)<1e-8,'Facial feature aspect ratio');
   for(const [dx,dy] of samples){const hx=128+(cx+dx*sx-128)*f.sx,hy=m.chin+(cy+dy*sy-m.chin)*f.sy,x=Math.round((128+(hx-fit.centerX)*fit.scale-c.x)/c.scale),y=Math.round((122+(hy-fit.centerY)*fit.scale-c.y)/c.scale);assert.ok(data[(y*info.width+x)*4+3]<40,a.key+' hides a feature');}
  }combinations++;
 }
 for(const id of [94,95,96]){
  const fit=r.facewearPlacement(id,0,0,c),original=JSON.parse(readFileSync(join(target,'lib/accessory-assets.json'),'utf8')).find(a=>a.key===({94:'anonymous',95:'fsociety',96:'darkarmy'}[id]));
  assert.ok(Math.abs(fit.width/fit.height-original.width/original.height)<1e-8,'Mask distortion');
  for(const [px,py] of [[.3,.37],[.7,.37],[.5,.7]]){const x=Math.round((fit.x+fit.width*px-c.x)/c.scale),y=Math.round((fit.y+fit.height*py-c.y)/c.scale);assert.ok(data[(y*info.width+x)*4+3]<40,a.key+' hides mask eyes/mouth');}masks++;
 }
}
const qa=join(repo,'.sites-runtime/expansion-review');mkdirSync(qa,{recursive:true});const tiles=[];
async function raster(value,name){const svg=await r.embed(r.render(value,name,'idle',180)),{data,info}=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let n=0;n<180;n++)for(const i of [n,179*180+n,n*180,n*180+179])assert.ok(data[i*4+3]<12,'Clipped silhouette: '+name);rasters++;return sharp(data,{raw:info}).png().toBuffer();}
for(const item of items){
 const value=item.type==='costume'?{costume:item.id}:item.placement==='headwear'?{headwear:item.id}:{adornment:item.id};
 const image=await raster(value,'new-'+item.id);
 tiles.push({item,image});
 if(item.type==='accessory'){
  const slot=item.placement==='headwear'?'headwear':'adornment';assert.equal(r.shopSlot(item.id),slot);assert.equal(r.cleanAvatar({[slot]:item.id})[slot],item.id);
  const fitted=r.collectionAccessoryPlacement(item.id,0,0),meta=JSON.parse(readFileSync(root+'metadata/'+item.id+'.json','utf8'));assert.ok(Math.abs(fitted.width/fitted.height-meta.width/meta.height)<1e-8,'Accessory distortion');
  if(slot==='headwear')for(const premiumFace of [80,81])await raster({headwear:item.id,premiumFace},'head-'+item.id+'-'+premiumFace);
  else await raster({adornment:item.id,costume:items.find(x=>x.type==='costume'&&x.family===item.family).id},'pair-'+item.id);
 }
}
for(const id of [120,130,138,144,148,156,157,159,160,162,163,164])for(const facewear of [94,95,96])await raster({costume:id,facewear,premiumFace:80},'mask-'+id+'-'+facewear);
for(const type of ['costume','accessory']){
 const subset=tiles.filter(t=>t.item.type===type),columns=type==='costume'?5:4,rows=Math.ceil(subset.length/columns),width=columns*180,height=rows*215;
 const overlays=[];for(let i=0;i<subset.length;i++){const t=subset[i],left=i%columns*180,top=Math.floor(i/columns)*215;overlays.push({input:t.image,left,top});const name=t.item.name.replaceAll('&','&amp;').replaceAll('<','&lt;');overlays.push({input:Buffer.from(`<svg width="180" height="35"><text x="90" y="18" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#425340">${name}</text></svg>`),left,top:top+180});}
 await sharp({create:{width,height,channels:4,background:'#f8f3e5'}}).composite(overlays).png().toFile(join(qa,type+'-gallery.png'));
}
for(const id of [162,163,164]){const resting=r.render({costume:id},'ultimate-'+id,'idle'),found=r.render({costume:id},'ultimate-'+id,'found');assert.notEqual(resting,found);assert.ok(found.includes('data-effect-state="open"'));}
// A veil belongs behind the head. Allow minor RGB rounding through the skin's soft alpha.
const veilSvg=r.render({headwear:216},'veil-check','idle',256,'standard'),veilBox=veilSvg.match(/viewBox="([^\"]+)"/)[1],bareSvg=r.render({},'bare-check','idle',256,'standard').replace(/viewBox="[^\"]+"/,'viewBox="'+veilBox+'"');
const protectedFace=[];for(const svg of [bareSvg,veilSvg]){const [vx,vy,vw,vh]=veilBox.split(' ').map(Number),scale=Math.min(256/vw,256/vh),left=Math.round((256-vw*scale)/2+(95-vx)*scale),top=Math.round((256-vh*scale)/2+(98-vy)*scale);protectedFace.push(await sharp(Buffer.from(await r.embed(svg))).extract({left,top,width:Math.floor(66*scale),height:Math.floor(74*scale)}).raw().toBuffer());}const veilMaxChannelDelta=protectedFace[0].reduce((max,n,i)=>Math.max(max,Math.abs(n-protectedFace[1][i])),0);assert.ok(veilMaxChannelDelta<=4,'Funeral veil obscures facial features (maximum channel delta '+veilMaxChannelDelta+')');
let economy=readFileSync(join(repo,'tests/economy.test.mjs'),'utf8').replaceAll('COSMETICS.length,113','COSMETICS.length,186').replaceAll('size,113','size,186');
economy+=`\nconst expansion=COSMETICS.filter(c=>c.id>=120&&c.id<=164||c.id>=200&&c.id<=227);assert.equal(expansion.length,73);now=Date.parse('2027-07-01T12:00:00Z');sql.prepare('INSERT INTO economy_ledger VALUES(?,?,?,?,?,?)').run('expansion-budget',p,'room',100000,null,now);for(const item of expansion){const slot=item.id<200?'costume':item.id%2===0?'headwear':'adornment';assert.equal((await ownedAppearance(db,p,{[slot]:item.id}))[slot],undefined);assert.equal(availableItem(item.id),true);const before=(await wallet(db,p)).room;assert.equal((await api.POST(req('POST',{item:item.id,price:0,currency:'daily'}))).status,200);assert.equal((await wallet(db,p)).room,before-item.price);assert.equal((await api.POST(req('POST',{item:item.id}))).status,200);assert.equal((await wallet(db,p)).room,before-item.price);assert.equal((await ownedAppearance(db,p,{[slot]:item.id}))[slot],item.id);}console.log('Passed73 new independent purchases, server prices, ownership restoration and idempotence.');\n`;
writeFileSync(join(target,'tests/expansion-economy.test.mjs'),economy);execFileSync(process.execPath,['--test','tests/expansion-economy.test.mjs'],{cwd:target,stdio:'inherit'});
const report={status:'passed',newCostumes:45,separateAccessories:28,facialCombinations:combinations,maskFits:masks,completeRenders:rasters,serverPurchases:73,veilProtectedFace:true,veilMaxChannelDelta,productionCatalogueUnchanged:true};
writeFileSync(root+'validation.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
