import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {renderPuppet,puppetPose} from '../scripts/puppet-render.mjs';

const shapes=JSON.parse(readFileSync('lib/puppet-morphologies.json','utf8')).shapes;
const base={hair:0,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#f8d779'};
const root='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 336" width="256" height="336">';
const pixels=svg=>sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
const native=svg=>svg.replace(/^<svg[^>]*>/,root);
let contacts=0,eyeChecks=0;
for(let shape=0;shape<6;shape++)for(let body=0;body<3;body++){
 const m=shapes[shape*3+body],frame={...puppetPose(0,0,'idle',0,0,false),body};
 const plain=await pixels(native(renderPuppet({...base,shape},frame,'plain')));
 for(const extra of [{premiumHair:33},{premiumHair:34},{premiumHair:35},...[1,3,4,5,7,17,21,42,45,58,59,60,62,63,64,65].map(headwear=>({headwear}))]){
  const label=JSON.stringify({shape,body,...extra}),svg=native(renderPuppet({...base,shape,...extra},frame,'contact'));
  const actual=await pixels(svg);
  // Compare the actual composited eye pixels, not just placement numbers.
  let changes=0;
  for(let y=99;y<=116;y++)for(let x=102;x<=153;x++){
   const i=(y*256+x)*4;
   if([0,1,2].some(c=>Math.abs(actual[i+c]-plain[i+c])>12))changes++;
  }
  assert.ok(changes<8,'Headwear crosses the eyes: '+label+' ('+changes+' pixels)');eyeChecks++;
  const layer=extra.premiumHair?svg.match(/<svg class="puppet-layer puppet-hair premium-hair"[^>]*>[\s\S]*?<\/svg>/)?.[0]:[...svg.matchAll(/<g class="puppet-cosmetic"[^>]*>[\s\S]*?<\/g>/g)].at(-1)?.[0];
  assert.ok(layer,'A real textured layer is required: '+label);
  const isolated=await pixels(root+layer+'</svg>');
  // The centre of the cap/hair must overlap the scalp by several pixels.
  // Merely touching its top edge recreates the original floating-wig defect.
  let contact=0,total=0;
  for(let x=114;x<=141;x++)for(let y=m.tops[x]+4;y<=m.tops[x]+12;y++){
   total++;if(isolated[(y*256+x)*4+3]>128)contact++;
  }
  assert.ok(contact/total>.8,'Hair/hat floats above the scalp: '+label+' ('+contact+'/'+total+')');contacts++;
  if(extra.premiumHair===34){
   let bottom=-1;for(let y=0;y<336;y++)for(let x=0;x<256;x++)if(isolated[(y*256+x)*4+3]>128)bottom=Math.max(bottom,y);
   assert.ok(Math.abs(bottom-(m.chin+24))<=3,'Braids must reach the collar on narrow and broad faces: '+label);
  }
 }
}
console.log('Passed scalp contact and unobstructed eyes: '+contacts+' textured combinations across six shapes and three poses; braid tips reach every collar.');
