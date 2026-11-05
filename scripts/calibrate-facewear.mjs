// Fit the opaque face plate to each real hood opening, preserving eyes and mouth.
import {readFileSync,writeFileSync} from 'node:fs';
import sharp from 'sharp';
const path='lib/facewear-registration.json',registration=JSON.parse(readFileSync(path,'utf8'));
const costumes=JSON.parse(readFileSync('lib/costume-assets.json','utf8'));
const assets=JSON.parse(readFileSync('lib/accessory-assets.json','utf8')).filter(a=>registration.plates[a.key]);
const size=200,openings=[];
for(const c of costumes){
 const rgba=await sharp('public'+c.url).extract({left:c.face.x,top:c.face.y,width:c.face.width,height:c.face.height}).resize(size,size,{fit:'fill'}).ensureAlpha().raw().toBuffer();
 const pixels=[];
 for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
  let inside=true;
  for(let dy=-1;dy<=1&&inside;dy++)for(let dx=-1;dx<=1;dx++)if(rgba[((y+dy)*size+x+dx)*4+3]>8){inside=false;break;}
  if(inside)pixels.push(y*size+x);
 }
 openings.push({id:c.id,rgba,pixels});
}
registration.costumes={};
for(const a of assets){
 const plate=registration.plates[a.key],src=(await sharp('public'+a.url).png().toBuffer()).toString('base64'),best=new Map();
 for(let ix=0;ix<=15;ix++)for(let iy=0;iy<=12;iy++)for(const dy of a.key==='darkarmy'?[0,.04,.08]:[0]){
  const sx=1+ix*.04,sy=1+iy*.04,width=sx/plate.width,height=sy/plate.height;
  const x=.5-(plate.x+plate.width/2)*width,y=.5-sy/2-plate.y*height+dy;
  const score=sx*sy+(sx-sy)**2+dy*2;
  const eligible=openings.filter(o=>score<(best.get(o.id)?.score??Infinity));if(!eligible.length)continue;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" width="${size}" height="${size}"><ellipse cx="${x+width/2}" cy="${y+height*.54}" rx="${width*.33}" ry="${height*.36}" fill="#171411"/><image href="data:image/png;base64,${src}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="none"/></svg>`;
  const rgba=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
  for(const o of eligible){
   const features=[[.30,.37],[.70,.37],[.50,.70]].every(([px,py])=>{
    const cx=Math.round((x+px*width)*size),cy=Math.round((y+py*height)*size);
    return cx>1&&cx<size-2&&cy>1&&cy<size-2&&o.rgba[(cy*size+cx)*4+3]<8;
   });
   if(!features)continue;
   const leak=o.pixels.filter(i=>rgba[i*4+3]<250).length/o.pixels.length;
   if(leak>.0002)continue;
   best.set(o.id,{score,box:[x,y,width,height].map(v=>Math.round(v*1e6)/1e6),leak});
  }
 }
 for(const o of openings){
  const fit=best.get(o.id);if(!fit)throw new Error('No face-covering fit for '+a.key+'/'+o.id);
  (registration.costumes[o.id]??={})[a.key]=fit.box;
 }
 console.log('Calibrated '+a.key+' against '+openings.length+' costume openings.');
}
writeFileSync(path,JSON.stringify(registration)+'\n');
