import assert from 'node:assert/strict';
import sharp from 'sharp';
import {readFileSync} from 'node:fs';
import {renderPuppet,renderPuppetMarkup,puppetPose,costumePlacement,costumeIdentityFit,costumeFeaturesTransform,spriteProfile,ultimateSpritePose,spriteFrameIndex,phoenixFlight,ultimateMotion} from '../scripts/puppet-render.mjs';
const manifest=JSON.parse(readFileSync('lib/ultimate-sprites.json','utf8')),morphs=JSON.parse(readFileSync('lib/puppet-morphologies.json','utf8')).shapes;
assert.equal(manifest.atlases.length,16);assert.equal(manifest.profiles.length,8);assert.equal(new Set(manifest.atlases.map(a=>a.id)).size,7);
const forms=[...Array.from({length:6},(_,shape)=>({shape,sx:1,sy:1})),{shape:0,sx:1.2,sy:.88,id:80},{shape:2,sx:.81,sy:1.08,id:81},{shape:3,sx:1.16,sy:1.03,id:82},{shape:1,sx:1.16,sy:.92,id:83}];
const base={shape:0,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#f8d779'},landmarks=[[-48,-40],[48,-40],[-48,-5],[48,-5],[-45,18],[45,18],[-45,48],[45,48]],maskAssets=JSON.parse(readFileSync('lib/accessory-assets.json','utf8'));
let frames=0,combinations=0,masks=0,rasters=0;
async function raster(svg,label){const {data,info}=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let n=0;n<info.width;n++)for(const p of [n,(info.height-1)*info.width+n,n*info.width,n*info.width+info.width-1])assert.ok(data[p*4+3]<12,label+' clips at the frame edge');rasters++;return data;}
for(const a of manifest.atlases){
 assert.equal(a.frameCount,8);assert.equal(a.width,a.columns*a.frameWidth);assert.equal(a.height,a.rows*a.frameHeight);
 const {data,info}=await sharp('public'+a.url).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.equal(info.width,a.width);assert.equal(info.height,a.height);
 const costume=spriteProfile(costumePlacement(a.id,a.integratedFacewear)),profile=manifest.profiles.find(p=>p.key===a.key),timeFor=f=>(a.mode==='idle'?f*260:[0,420,840,1360,2210,2970,3570,4020][f])+1,expression=a.mode==='idle'?'idle':'victory';
 const clear=(f,rx,ry)=>{const x=Math.round(rx*a.registration.referenceScale+a.registration.offsetX)+f%4*a.frameWidth,y=Math.round(ry*a.registration.referenceScale+a.registration.offsetY)+Math.floor(f/4)*a.frameHeight;return x>=0&&y>=0&&x<info.width&&y<info.height&&data[(y*info.width+x)*4+3]<40;};
 for(let f=0;f<8;f++){
  const pose=ultimateSpritePose(costume,timeFor(f),expression,true);assert.equal(pose.frame,f);assert.equal(pose.atlas.key,a.key);assert.equal(pose.atlas.mode,a.mode);
  const avatar={...base,costume:a.id,...(a.integratedFacewear?{facewear:a.integratedFacewear}:{})},svg=renderPuppet(avatar,puppetPose(0,0,expression,0,0,false),'atlas-'+a.key+'-'+a.mode+'-'+f,expression,180,'uniform',timeFor(f),true);
  assert.doesNotMatch(svg,/collection-moving-part|clock-door|ultimate-costume-motion|ultimate-sheen|ultimate-surface-effects/);
  assert.ok([...svg.matchAll(/data-sprite-frame="(\d+)"/g)].every(m=>+m[1]===f),'The silhouette mask and complete pose must use the same frame');
  assert.match(svg,/class="puppet-costume ultimate-sprite"/);assert.doesNotMatch(svg,/data:image\/png;base64,undefined/);await raster(svg,a.key+' '+a.mode+' '+f);frames++;
  if(a.integratedFacewear){assert.match(svg,/data-integrated-facewear="96"/);assert.doesNotMatch(svg,/puppet-cosmetic puppet-facewear/);continue;}
  for(const form of forms)for(let body=0;body<3;body++){
   const m=morphs[form.shape*3+body],fit=costumeIdentityFit(costume,m,{scaleX:form.sx,scaleY:form.sy});
   for(const accessory of [0,1]){
    const [cx,cy,sx,sy]=costumeFeaturesTransform(costume,fit,accessory).match(/[-+]?(?:\d*\.)?\d+(?:e[-+]?\d+)?/gi).map(Number);
    assert.ok(Math.abs(sx*form.sx-sy*form.sy)<1e-8,'Facial features distorted');
    for(const [dx,dy] of landmarks){const hx=128+(cx+dx*sx-128)*form.sx,hy=m.chin+(cy+dy*sy-m.chin)*form.sy,wx=128+(hx-fit.centerX)*fit.scale,wy=122+(hy-fit.centerY)*fit.scale;assert.ok(clear(f,(wx-costume.x)/costume.scale,(wy-costume.y)/costume.scale),a.key+' hides a feature in frame'+f);}
   }combinations++;
  }
  for(const mask of [94,95,96]){
   const key={94:'anonymous',95:'fsociety',96:'darkarmy'}[mask],asset=maskAssets.find(x=>x.key===key),[x,y,s]=profile.layout.masks[String(mask)];
   for(const [px,py] of [[.3,.37],[.7,.37],[.5,.7]])assert.ok(clear(f,x+asset.width*s*px,y+asset.height*s*py),a.key+' obscures mask features in frame'+f);masks++;
   if(f===0||f===4){const masked=renderPuppet({...avatar,premiumFace:80,facewear:mask},puppetPose(0,0,expression,0,0,false),'sprite-mask-'+a.key+'-'+mask+'-'+f,expression,180,'uniform',timeFor(f),true);await raster(masked,a.key+' mask'+mask);}
  }
 }
}
for(const id of [90,91,92,93,162,163,164]){
 const c=costumePlacement(id);assert.equal(ultimateSpritePose(c,500,'victory',false),undefined);
 const still=renderPuppet({...base,costume:id},puppetPose(0,0,'idle',0,0,false),'still-'+id,'idle',180,'uniform',500,false);assert.doesNotMatch(still,/data-sprite-frame/);assert.match(still,/class="puppet-costume"/);
}
assert.equal(spriteFrameIndex(NaN),0);assert.equal(spriteFrameIndex(-100),0);assert.equal(spriteFrameIndex(0),0);assert.equal(spriteFrameIndex(125),1);assert.equal(spriteFrameIndex(1000),0);
assert.equal(ultimateSpritePose(spriteProfile(costumePlacement(162)),4200,'found',true).frame,7,'Hold the completed reaction before returning to idle');
assert.equal(ultimateSpritePose(spriteProfile(costumePlacement(162)),4500,'found',true).atlas.mode,'idle','A solved word must not open the clock repeatedly for the rest of the round');
assert.equal(ultimateSpritePose(spriteProfile(costumePlacement(162)),12600,'victory',true).atlas.mode,'reaction','A podium can replay its celebration after a short rest');
const ids=[90,91,92,93,162,163,164,233,234],poseAtRest=puppetPose(0,0,'idle',0,0,false);
assert.equal(phoenixFlight(undefined),undefined);
assert.ok(phoenixFlight(.105).y>0&&phoenixFlight(.46).y<-60,'The phoenix crouches before leaving the ground');
assert.ok(phoenixFlight(.46).spread>.99&&phoenixFlight(.97).spread===0);
assert.equal([.37,.58,.78].filter(t=>phoenixFlight(t).stroke>.6).length,3,'Three distinct downstrokes');
const signatures=new Set();
for(const id of ids){
 const duration=id>=233?7200:4400;
 const samples=Array.from({length:61},(_,i)=>ultimateMotion(id,duration*i/60,i/60));
 assert.ok(samples.every(t=>!/(NaN|Infinity)/.test(t)),'Finite motion for '+id);
 assert.equal(samples.at(-1),ultimateMotion(id,duration,0),'No jump at the end of scene '+id);
 signatures.add(samples.join('|'));
 const still=renderPuppetMarkup({...base,costume:id},poseAtRest,'static-'+id,'preview',180,'uniform',duration/2,false);
 assert.doesNotMatch(still,/data-phoenix-wings|ultimate-story-prop|wool-gift-lid|data-sprite-frame/);
}
assert.equal(signatures.size,ids.length,'Each costume has its own choreography');
// Sample between atlas changes as well. Only the moving vector layers are
// needed here, so the per-frame check above remains the sole atlas decode.
for(const sizing of ['uniform','standard']){
 for(let t=100;t<4400;t+=50){
  const svg=renderPuppetMarkup({...base,costume:90},poseAtRest,'flight','preview',180,sizing,t,true);
  if(t>1200&&t<3400)assert.match(svg,/data-phoenix-wings/);
  await raster(svg.replace(/<image\b[^>]*\/>/g,''),'flight '+sizing+' at '+t);
 }
}
const abyss=spriteProfile(costumePlacement(163));
assert.equal(ultimateSpritePose(abyss,3000,'idle',true).atlas.mode,'idle');
assert.equal(ultimateSpritePose(abyss,2601,'idle',true).frame,2,'Breathing continues beyond the first eight poses');
assert.equal(ultimateSpritePose(abyss,4400+2601,'found',true).frame,2,'Breathing resumes after a single celebration');
assert.equal(ultimateSpritePose(abyss,0,'preview',true).atlas.mode,'reaction','The shop can replay the gesture immediately');
assert.equal(ultimateSpritePose(abyss,12500,'idle',true).frame,ultimateSpritePose(abyss,12499,'idle',true).frame,'A loop boundary must not reset an ongoing idle cycle');
const grip=ultimateSpritePose(abyss,5250,'idle',true);
assert.equal(grip.frame,3);
assert.ok(grip.prop.opacity>.9&&grip.prop.x>=53&&grip.prop.x<=60&&grip.prop.stretch<.9,'The jellyfish meets the raised tentacle during the hold');
assert.equal(ultimateSpritePose(abyss,8000,'idle',true).prop,undefined,'Release the jellyfish before the rest');
const css=readFileSync('app/avatar-catalog.css','utf8'),avatar=readFileSync('app/components/Avatar.tsx','utf8');assert.doesNotMatch(css,/collection-moving-part|clock-door|costume-sheen|costume-rock|costume-drape|foxmage-sway|collection-mask-turn/);assert.match(avatar,/prefers-reduced-motion: reduce/);assert.match(avatar,/IntersectionObserver/);assert.match(avatar,/document.hidden/);
console.log(JSON.stringify({completeSpriteFrames:frames,headFormPoseCombinations:combinations,maskFits:masks,completeRasters:rasters,staticFallback:true,noAnimatedCutouts:true}));
