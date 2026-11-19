import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {renderPuppet,puppetPose,costumePlacement} from '../scripts/puppet-render.mjs';
const art=JSON.parse(readFileSync('lib/costume-mask-assets.json','utf8'))[0];
const approval=JSON.parse(readFileSync('docs/foxmage-darkarmy-approved.json','utf8'));
const file=readFileSync('public'+art.url);
assert.equal(createHash('sha256').update(file).digest('hex'),approval.assetSha256,'Only the approved integrated composition may ship');
assert.equal(costumePlacement(93,96).url,art.url);
assert.notEqual(costumePlacement(93).url,art.url);
assert.notEqual(costumePlacement(93,94).url,art.url);
assert.notEqual(costumePlacement(93,95).url,art.url);
assert.notEqual(costumePlacement(25,96).url,art.url);
const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
assert.ok(data.filter((v,i)=>i%4===3&&v===0).length>info.width*info.height*.15,'Transparent character cutout, without card or background');
assert.ok(data[(Math.floor(info.height*.45)*info.width+Math.floor(info.width*.5))*4+3]>250,'Mask face remains opaque');
const base={shape:0,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#80baff',costume:93,facewear:96};
const pose=puppetPose(0,0,'idle',0,0,false),raster=svg=>sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
for(const size of [64,180,320]){
 const svg=renderPuppet(base,pose,'approved','idle',size,'uniform');
 assert.match(svg,/data-integrated-facewear="96"/);
 assert.ok(!svg.includes('class="puppet-cosmetic puppet-facewear"')&&!svg.includes('class="puppet-hood-lining"'),'Do not add a second mask or a dark ring');
 const image=svg.match(/<image class="puppet-costume"[^>]*x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"/).slice(1).map(Number);
 assert.ok(Math.abs(image[2]/image[3]-art.width/art.height)<1e-10,'The complete approved mask/hood relationship must scale uniformly');
 const reference=await raster(svg);
 for(const extra of [{shape:5,color:'#ff8eb2'},{shape:2,premiumFace:81,hair:7,nose:5}]){
  assert.deepEqual(await raster(renderPuppet({...base,...extra},pose,'approved','idle',size,'uniform')),reference,'Underlying face must not change the approved mask fit');
 }
}
assert.ok(!renderPuppet({...base,facewear:undefined},pose).includes('data-integrated-facewear="96"'),'Removing the mask restores the unmasked costume');
assert.ok(!renderPuppet({...base,costume:undefined},pose).includes('data-integrated-facewear="96"'),'The mask remains a separate wearable item');
console.log('Passed approved Rune/Dark Army composition: asset provenance, exact equipment pairing, no second mask/ring, original proportions, and stable appearance at 64/180/320px.');
