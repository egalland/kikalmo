import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {renderPuppet,costumePlacement,costumeIdentityFit,costumeFeaturesTransform,cosmeticHeadBounds} from '../scripts/puppet-render.mjs';
const assets=JSON.parse(readFileSync('lib/costume-assets.json','utf8'));
const morphs=JSON.parse(readFileSync('lib/puppet-morphologies.json','utf8')).shapes;
const forms=[...Array.from({length:6},(_,shape)=>({shape,sx:1,sy:1})),{shape:0,sx:1.2,sy:.88,id:80},{shape:2,sx:.81,sy:1.08,id:81},{shape:3,sx:1.16,sy:1.03,id:82},{shape:1,sx:1.16,sy:.92,id:83}];
const samples=[[-48,-40],[48,-40],[-48,-5],[48,-5],[-45,18],[45,18],[-45,48],[45,48]];
let combinations=0;
for(const a of assets){
 const c=costumePlacement(a.id),{data,info}=await sharp('public'+a.url).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(const option of forms)for(let body=0;body<3;body++){
  const m=morphs[option.shape*3+body],form={scaleX:option.sx,scaleY:option.sy},fit=costumeIdentityFit(c,m,form);
  for(const accessory of [0,1]){
   const values=costumeFeaturesTransform(c,fit,accessory).match(/[-+]?(?:\d*\.)?\d+(?:e[-+]?\d+)?/gi).map(Number),[cx,cy,sx,sy]=values;
   assert.ok(Math.abs(sx*option.sx-sy*option.sy)<1e-8,'Facial features must retain their native proportions after head-form fitting');
   for(const [dx,dy] of samples){
    const hx=128+(cx+dx*sx-128)*option.sx,hy=m.chin+(cy+dy*sy-m.chin)*option.sy;
    const wx=128+(hx-fit.centerX)*fit.scale,wy=122+(hy-fit.centerY)*fit.scale;
    const x=Math.round((wx-c.x)/c.scale),y=Math.round((wy-c.y)/c.scale);
    assert.ok(x>=0&&x<info.width&&y>=0&&y<info.height&&data[(y*info.width+x)*4+3]<40,`${a.key}: head ${option.shape}/${body}/${option.id||0} hides a facial feature`);
   }
  }
  combinations++;
 }
}
const headwear=[1,3,5,7,9,11,17,19,21,42,58,60,61];
for(const f of forms)for(let body=0;body<3;body++)for(const id of headwear){const b=cosmeticHeadBounds(id,f.shape,body,{scaleX:f.sx,scaleY:f.sy});assert.ok(b&&Object.values(b).every(Number.isFinite)&&b.width>0&&b.height>0,'Invalid equipment bounds');}
let rasters=0;
for(const f of forms.filter(f=>f.id===80||f.id===81))for(const headwear of [3,5,7,11,42,58])for(const facewear of [94,95,96]){
 const avatar={shape:f.shape,premiumFace:f.id,hair:7,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#f8d779',headwear,facewear};
 const svg=renderPuppet(avatar,{body:1,eyes:0,mouth:0,eyesRow:0,mouthRow:0},'equipment-regression','idle',160,'uniform');
 const {data}=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(let n=0;n<160;n++)for(const i of [n,159*160+n,n*160,n*160+159])assert.ok(data[i*4+3]<8,'Headwear or mask clipped on '+JSON.stringify(avatar));
 rasters++;
}
for(const f of forms.filter(f=>f.id)){const svg=renderPuppet({shape:f.shape,premiumFace:f.id,costume:104,hair:0,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#f8d779'},{body:0,eyes:0,mouth:0,eyesRow:0,mouthRow:0},'premium-costume');assert.ok(svg.includes(`scale(${f.sx} ${f.sy})`),'A costume must retain the selected premium face form');}
console.log(`Passed ${combinations} costume/head-form/pose combinations, native facial proportions, 390 equipment bounds and ${rasters} extreme-head mask/hat rasters.`);
