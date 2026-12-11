import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {COSMETICS} from '../lib/cosmetics.ts';
import {renderPuppet,renderPuppetMarkup,puppetPose,costumePlacement} from '../scripts/puppet-render.mjs';
const assets=JSON.parse(readFileSync('lib/costume-assets.json','utf8'));
const costumeKeys=COSMETICS.filter(item=>item.kind==='costume').map(item=>[item.id,item.asset]);
const byId=([left],[right])=>left-right;
assert.deepEqual(assets.map(asset=>[asset.id,asset.key]).sort(byId),costumeKeys.sort(byId));
assert.equal(assets.find(a=>a.id===165)?.key,'morgath');
assert.equal(assets.find(a=>a.id===166)?.key,'grognonbust');
let rendered=0;
for(const asset of assets){
 const {data,info}=await sharp('public'+asset.url).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 if((asset.id>=50&&asset.id<=57)||asset.id===166)assert.ok(asset.face.height/asset.bounds.height>=.27,asset.key+' must retain the autumn bust face-to-torso proportion');
 assert.equal(info.width,asset.width);assert.equal(info.height,asset.height);
 const cx=Math.round(asset.face.x+asset.face.width/2),cy=Math.round(asset.face.y+asset.face.height/2);
 assert.ok(data[(cy*info.width+cx)*4+3]<16,asset.key+' must preserve a truly transparent face opening');
 assert.ok(data[3]<4,asset.key+' must preserve exterior alpha');
 const placement=costumePlacement(asset.id),stage=placement.stage,size=160,scale=Math.min(size/stage.width,size/stage.height),px=Math.round((size-stage.width*scale)/2+(128-stage.x)*scale),py=Math.round((size-stage.height*scale)/2+(122-stage.y)*scale);
 for(let shape=0;shape<6;shape++){
  const a={shape,hair:7,eyes:shape%6,nose:shape+1,mouth:shape%6,accessory:6,outfit:5,color:'#f8d779',cosmetic:asset.id};
  const svg=renderPuppet(a,puppetPose(a.eyes,a.mouth,'idle',0,0,false),'costume-'+asset.id+'-'+shape,'idle',size);
  assert.match(svg,/data-costume=/);assert.ok(svg.includes('puppet-identity'));assert.ok(svg.includes('puppet-layer puppet-outfit'));assert.ok(svg.includes('puppet-layer puppet-hair'));assert.ok(svg.includes('face-window'));assert.ok(svg.includes('puppet-accessory'));
  const pixels=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
  assert.ok(pixels[(py*size+px)*4+3]>220,asset.key+': shape '+shape+' must fill the face aperture');
  // Nothing touches the canvas edge: large fins, antennae, shoulder pads and hems remain visible.
  for(let n=0;n<size;n++)for(const i of [n,(size-1)*size+n,n*size,n*size+size-1])assert.ok(pixels[i*4+3]<4,asset.key+' clips at the viewport edge');
  rendered++;
 }
 const placed=costumePlacement(asset.id);
 assert.ok(Math.abs(placed.bounds.height*placed.scale-460)<.01,asset.key+' must match Halloween visible height');
 assert.ok(Math.abs((placed.y+placed.bounds.y*placed.scale+230)-(placed.stage.y+240))<.01,asset.key+' must be vertically centred');
 const avatar={shape:0,hair:7,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#f8d779',cosmetic:asset.id};
 const idle=await sharp(Buffer.from(renderPuppet(avatar,puppetPose(0,0,'idle',0,0,false),'expressions','idle',size))).raw().toBuffer();
 const win=await sharp(Buffer.from(renderPuppet(avatar,puppetPose(0,0,'victory',0,0,false),'expressions','victory',size))).raw().toBuffer();
 assert.notDeepEqual(idle,win,asset.key+' must retain actual facial expression changes');
}
console.log('Passed costumes: '+assets.length+' genuine-alpha assets, '+rendered+' rendered morphology fittings, complete unclipped silhouettes, masked original identity and preserved animated expressions.');
for(let costume=25;costume<=32;costume++)for(let shape=0;shape<6;shape++){
 const a={shape,hair:5,eyes:0,nose:1,mouth:0,accessory:1,outfit:0,color:'#f8d779',costume,headwear:7,adornment:15};
 const svg=renderPuppet(a,puppetPose(0,0,'idle',0,0,false),'layered-'+costume+'-'+shape);
 assert.ok(svg.indexOf('puppet-hair')<svg.indexOf('puppet-costume'),'Hair remains inside helmet');assert.ok(svg.indexOf('puppet-accessory')<svg.indexOf('puppet-costume'),'Facial accessories remain inside helmet');assert.ok(svg.indexOf('data-cosmetic="15"')>svg.indexOf('puppet-costume'),'Bow must be in front of costume');assert.ok(svg.includes('data-cosmetic="7"'),'Headwear remains part of underlying identity');
}
console.log('Passed 48 combined costumes: headwear, hair and glasses retained underneath, bow above the costume.');

// Keep badge outfits distinct from ultimates and preserve the approved matte costumes.
const rest=puppetPose(0,0,'idle',0,0,false);
for(let costume=240;costume<=247;costume++){
 const value={costume},markup=(time,motion)=>renderPuppetMarkup(value,rest,'badge','idle',180,'uniform',time,motion);
 const still=markup(700,false);
 assert.ok(still.includes('data-costume="'+costume+'"'));
 assert.doesNotMatch(still,/data-ultimate=|data-badge-effects=|\/badge-sprites\//);
 const seen=new Set(),tracks=new Set();
 for(let time=100;time<=7000;time+=80){
  const svg=markup(time,true);
  if(costume===245||costume===247){
   assert.doesNotMatch(svg,/data-badge-effects=|\/badge-sprites\//);
   continue;
  }
  assert.ok(svg.includes('data-badge-effects="'+costume+'"'));
  for(const [,name,frame] of svg.matchAll(/data-badge-track="([^"]+)" data-badge-frame="(\d+)"/g)){
   assert.ok(Number(frame)<40);
   tracks.add(name);seen.add(frame);
  }
 }
 if(costume===246)assert.deepEqual([...tracks],['voyelles-retrouvees']);
 if(costume<=244)assert.equal(tracks.size,2);
 if(tracks.size)assert.ok(seen.size>20,'Insufficient animated poses for costume '+costume);
}
