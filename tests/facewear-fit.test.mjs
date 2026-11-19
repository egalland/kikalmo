import assert from 'node:assert/strict';
import sharp from 'sharp';
import {renderPuppet,puppetPose} from '../scripts/puppet-render.mjs';

const frame=puppetPose(0,0,'idle',0,0,false);
const base={shape:0,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#8fe1dd'};
// Extract the rendered mask, including its dark interior, without its ancestors.
function maskLayer(svg){
 const start=svg.indexOf('<g class="puppet-cosmetic puppet-facewear"');
 assert.ok(start>=0,'An equipped mask must render');
 return svg.slice(start,svg.indexOf('</g>',start)+4);
}
function maskAncestors(svg){
 const tags=/<\/?([\w:-]+)\b[^>]*>/g,stack=[];let tag;
 while((tag=tags.exec(svg))){
  if(tag[0][1]==='/'){stack.pop();continue;}
  if(tag[0].includes('class="puppet-cosmetic puppet-facewear"'))return stack;
  if(!tag[0].endsWith('/>'))stack.push(tag[0]);
 }
 throw new Error('Mask layer missing');
}
for(const facewear of [94,95,96])for(const costume of [25,39,50,93]){
 const svg=renderPuppet({...base,facewear,costume},frame,'over-costume','idle',256,'uniform');
 const ancestors=maskAncestors(svg);
 assert.ok(!ancestors.some(t=>/\s(?:mask|clip-path)=/.test(t)),'Mask must sit outside hood cutouts: '+facewear+'/'+costume);
 assert.ok(svg.indexOf('class="puppet-costume"')<svg.indexOf('class="puppet-cosmetic puppet-facewear"'),'Mask must be drawn after the costume');
 const root=svg.match(/^<svg[^>]*>/)[0],layer=maskLayer(svg);
 const reference=await sharp(Buffer.from(root+layer+'</svg>')).ensureAlpha().raw().toBuffer();
 const actual=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
 let opaque=0,covered=0;
 for(let i=0;i<reference.length;i+=4){
  if(reference[i+3]!==255)continue;opaque++;
  if(Math.max(...[0,1,2].map(c=>Math.abs(reference[i+c]-actual[i+c])))>3)covered++;
 }
 assert.ok(opaque>400,'Mask must remain visible at avatar scale');
 assert.ok(covered/opaque<.002,'Costume covers mask pixels: '+facewear+'/'+costume+' ('+covered+'/'+opaque+')');
}
console.log('Passed facewear layering: all three masks stay in front of four different hoods, including the fox mage; opaque mask pixels remain intact.');
