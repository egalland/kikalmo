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
 const svg=renderPuppet({...base,facewear,costume},frame,'under-costume','idle',256,'uniform');
 const ancestors=maskAncestors(svg);
 assert.ok(ancestors.some(t=>/\smask="url\(#[^"]+-face-window\)"/.test(t)),'Mask must stay inside the hood opening: '+facewear+'/'+costume);
 assert.ok(svg.indexOf('class="puppet-cosmetic puppet-facewear"')<svg.indexOf('class="puppet-costume"'),'Hood, fur and hat must be drawn over the mask');
 const root=svg.match(/^<svg[^>]*>/)[0],layer=maskLayer(svg);
 const reference=await sharp(Buffer.from(root+layer+'</svg>')).ensureAlpha().raw().toBuffer();
 const actual=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
 const bare=await sharp(Buffer.from(renderPuppet({...base,costume},frame,'under-costume','idle',256,'uniform'))).ensureAlpha().raw().toBuffer();
 const costumeImage=svg.match(/<image class="puppet-costume"[^>]*>(?:<\/image>)?/)[0];
 const surface=await sharp(Buffer.from(root+costumeImage+'</svg>')).ensureAlpha().raw().toBuffer();
 let opaque=0,covered=0,surfaceChanges=0;
 for(let i=0;i<reference.length;i+=4){
  if(surface[i+3]===255&&[0,1,2].some(c=>Math.abs(actual[i+c]-bare[i+c])>1))surfaceChanges++;
  if(reference[i+3]!==255)continue;opaque++;
  if(Math.max(...[0,1,2].map(c=>Math.abs(reference[i+c]-actual[i+c])))>3)covered++;
 }
 assert.ok(opaque>400,'Mask must remain visible at avatar scale');
 assert.equal(surfaceChanges,0,'Mask must not overwrite the costume, hat or fur: '+facewear+'/'+costume);
 assert.ok(covered/opaque<.05,'Mask is too large for the hood opening: '+facewear+'/'+costume+' ('+covered+'/'+opaque+')');
}
console.log('Passed facewear layering: all three masks fit inside four hoods, including the fox mage; costume surfaces stay intact and at least 95% of each mask remains visible.');
