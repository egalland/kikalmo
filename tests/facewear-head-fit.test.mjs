import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderPuppet} from '../scripts/puppet-render.mjs';
const morphs=JSON.parse(readFileSync('lib/puppet-morphologies.json','utf8')).shapes;
const assets=JSON.parse(readFileSync('lib/accessory-assets.json','utf8'));
const forms={80:{shape:0,scaleX:1.2,scaleY:.88},81:{shape:2,scaleX:.81,scaleY:1.08},82:{shape:3,scaleX:1.16,scaleY:1.03},83:{shape:1,scaleX:1.16,scaleY:.92}};
const base={shape:0,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:5,color:'#8fe1dd',headwear:5};
let checked=0;
for(const facewear of [94,95,96])for(const option of [...Array.from({length:6},(_,shape)=>({shape,scaleX:1,scaleY:1})),...Object.entries(forms).map(([premiumFace,f])=>({...f,premiumFace:Number(premiumFace)}))])for(let body=0;body<3;body++){
 const frame={body,eyes:0,mouth:0,eyesRow:0,mouthRow:0},svg=renderPuppet({...base,shape:option.shape,premiumFace:option.premiumFace,facewear},frame,'head-mask');
 const image=svg.slice(svg.indexOf('class="puppet-cosmetic puppet-facewear"')).match(/<image [^>]*x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"/).slice(1).map(Number);
 const [x,y,width,height]=image,m=morphs[option.shape*3+body],asset=assets.find(a=>a.key===({94:'anonymous',95:'fsociety',96:'darkarmy'}[facewear]));
 assert.ok(Math.abs(width/height-asset.width/asset.height)<1e-10,'Preserve the approved mask proportions');
 assert.ok(height<=(m.chin-m.forehead)*option.scaleY*1.07,'Horns and chin must not enlarge the bare head: '+facewear+'/'+option.shape);
 assert.ok(width<=Math.max(m.brow.width,m.cheek.width,m.jaw.width)*option.scaleX*1.15,'No oversized face plate');
 assert.ok(y+height<=m.chin+5*option.scaleY,'Keep the mask off the collar and bow tie');
 assert.ok(x+width/2>120&&x+width/2<136,'Mask remains centred across the head poses');
 assert.ok(svg.indexOf('data-cosmetic="'+facewear+'"')<svg.indexOf('data-cosmetic="5"'),'Top hat stays in front of the mask');
 checked++;
}
console.log('Passed full-mask head fit: '+checked+' mask/head/pose combinations, original aspect ratios, collar clearance and hat layering.');
