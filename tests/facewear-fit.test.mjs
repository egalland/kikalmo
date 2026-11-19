import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {renderPuppet,puppetPose,costumePlacement} from '../scripts/puppet-render.mjs';
const costumes=JSON.parse(readFileSync('lib/costume-assets.json','utf8'));
const assets=JSON.parse(readFileSync('lib/accessory-assets.json','utf8'));
const maskAsset=id=>assets.find(a=>a.key===({94:'anonymous',95:'fsociety',96:'darkarmy'}[id]));
function maskImage(svg){return svg.slice(svg.indexOf('class="puppet-cosmetic puppet-facewear"')).match(/<image [^>]*x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"/).slice(1).map(Number);}
function originalRatio(svg,id){const image=maskImage(svg),asset=maskAsset(id);assert.ok(Math.abs(image[2]/image[3]-asset.width/asset.height)<1e-10,'Mask stretched: '+id);assert.ok(svg.slice(svg.indexOf('class="puppet-cosmetic puppet-facewear"')).includes('preserveAspectRatio="xMidYMid meet"'),'Native mask proportions must be preserved');}
const frame=puppetPose(0,0,'idle',0,0,false);
const base={shape:0,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#80baff'};
function ancestors(svg){
 const tags=/<\/?([\w:-]+)\b[^>]*>/g,stack=[];let tag;
 while((tag=tags.exec(svg))){
  if(tag[0][1]==='/'){stack.pop();continue;}
  if(tag[0].includes('class="puppet-cosmetic puppet-facewear"'))return stack;
  if(!tag[0].endsWith('/>'))stack.push(tag[0]);
 }
 throw new Error('Mask missing');
}
// A solid test head makes skin leakage measurable even in SVG renderers that
// do not implement the CSS colour filter used by the browser's felt avatars.
function testHead(svg,color,costume){
 const tags=/<\/?g\b[^>]*>/g;let tag,start,end,depth=0;
 while((tag=tags.exec(svg))){
  if(start===undefined){if(!tag[0].includes('data-costume-face-fit='))continue;start=tag.index;depth=1;continue;}
  depth+=tag[0][1]==='/'?-1:1;
  if(!depth){end=tags.lastIndex;break;}
 }
 assert.ok(start!==undefined&&end!==undefined,'Costumed head group missing');
 const rect=`<rect x="${128-costume.faceWidth/2-2}" y="${122-costume.faceHeight/2-2}" width="${costume.faceWidth+4}" height="${costume.faceHeight+4}" fill="${color}"/>`;
 return svg.slice(0,start)+rect+svg.slice(end);
}
const raster=svg=>sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
let worstLeak=0;
for(const asset of costumes){
 const costume=costumePlacement(asset.id),bareSvg=renderPuppet({...base,costume:asset.id},frame,'hood-fit','idle',256,'uniform');
 const root=bareSvg.match(/^<svg[^>]*>/)[0],viewport=root.match(/viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/).slice(1).map(Number);
 const scale=Math.min(256/viewport[2],256/viewport[3]),dx=(256-viewport[2]*scale)/2,dy=(256-viewport[3]*scale)/2;
 const px=x=>Math.round(dx+(x-viewport[0])*scale),py=y=>Math.round(dy+(y-viewport[1])*scale);
 const art=(await sharp('public'+asset.url).png().toBuffer()).toString('base64');
 const surface=await raster(root+`<image href="data:image/png;base64,${art}" x="${costume.x}" y="${costume.y}" width="${costume.renderWidth}" height="${costume.renderHeight}"/>`+'</svg>');
 const bare=await raster(bareSvg),core=[];
 for(let y=py(122-costume.faceHeight/2)+2;y<py(122+costume.faceHeight/2)-2;y++)for(let x=px(128-costume.faceWidth/2)+2;x<px(128+costume.faceWidth/2)-2;x++){
  let inside=true;
  for(let sy=-2;sy<=2&&inside;sy++)for(let sx=-2;sx<=2;sx++)if(surface[((y+sy)*256+x+sx)*4+3]>8){inside=false;break;}
  if(inside)core.push(y*256+x);
 }
 assert.ok(core.length>300,'A real visible face opening is required');
 for(const facewear of [94,95,96]){
  const svg=renderPuppet({...base,facewear,costume:asset.id},frame,'hood-fit','idle',256,'uniform');
  if(costumePlacement(asset.id,facewear)?.integratedFacewear){
   assert.match(svg,/data-integrated-facewear="96"/);
   assert.ok(!svg.includes('class="puppet-cosmetic puppet-facewear"')&&!svg.includes('class="puppet-hood-lining"'),'Approved composition must not receive another mask or padding ring');
   continue;
  }
  originalRatio(svg,facewear);
  assert.match(svg,/class="puppet-hood-lining"/,'Space around a portrait mask belongs to the hood lining');
  assert.ok(ancestors(svg).some(t=>/\smask="url\(#[^"]+-face-window\)"/.test(t)),'Mask must remain under the hood');
  assert.ok(svg.indexOf('class="puppet-cosmetic puppet-facewear"')<svg.indexOf('class="puppet-costume"'),'Hood must be drawn over the mask');
  const actual=await raster(svg);
  let surfaceChanges=0;
  for(let i=0;i<surface.length;i+=4)if(surface[i+3]===255&&[0,1,2].some(c=>Math.abs(actual[i+c]-bare[i+c])>1))surfaceChanges++;
  assert.equal(surfaceChanges,0,'Mask paints over the costume: '+facewear+'/'+asset.id);
  const blue=await raster(testHead(svg,'#00aaff',costume)),pink=await raster(testHead(svg,'#ff00aa',costume));
  const leak=core.filter(i=>[0,1,2].some(c=>Math.abs(blue[i*4+c]-pink[i*4+c])>4)).length/core.length;
  worstLeak=Math.max(worstLeak,leak);
  assert.ok(leak<.001,'Skin halo in the hood: '+facewear+'/'+asset.id+' ('+(leak*100).toFixed(3)+'%)');
  const image=maskImage(svg);
  for(const [x,y] of [[.30,.37],[.70,.37],[.50,.70]]){
   const i=(py(image[1]+y*image[3])*256+px(image[0]+x*image[2]))*4;
   assert.ok(surface[i+3]<32,'Hood hides an eye or the mouth: '+facewear+'/'+asset.id);
  }
 }
}
for(const facewear of [94,95,96])for(const extra of [...Array.from({length:6},(_,shape)=>({shape})),...[80,81,82,83].map(premiumFace=>({premiumFace}))]){
 const svg=renderPuppet({...base,...extra,facewear},frame,'mask-proportions','idle',256,'uniform');
 originalRatio(svg,facewear);
 assert.ok(!ancestors(svg).some(tag=>{const scale=tag.match(/scale\(([\d.]+) ([\d.]+)\)/);return scale&&scale[1]!==scale[2];}),'A head-form transform must not stretch the mask');
 assert.ok(!svg.includes('class="puppet-hood-lining"'),'Lining is reserved for costumes');
}
console.log('Passed original mask proportions on '+costumes.length+' costumes and 30 bare/premium heads, visible features, intact hoods and no skin halo (worst '+(worstLeak*100).toFixed(3)+'%).');
