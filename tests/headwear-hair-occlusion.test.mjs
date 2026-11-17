import assert from 'node:assert/strict';
import sharp from 'sharp';
import {renderPuppet,renderPuppetMarkup} from '../scripts/puppet-render.mjs';
const frame={body:0,eyes:0,mouth:0,eyesRow:1,mouthRow:0};
const base={shape:0,hair:1,eyes:1,nose:3,mouth:0,accessory:5,outfit:2,color:'#c8b9ff'};
const hats=[1,2,3,4,5,6,7,8,17,18,21,22,42,45,58,59,60,62,63,64,65,210,222,226];
let cases=0;
for(const headwear of hats)for(let shape=0;shape<6;shape++)for(const hair of [1,2,3,4,6,7]){
 const svg=renderPuppetMarkup({...base,shape,hair,headwear},frame,'occlusion','idle',256,'uniform');
 assert.match(svg,/data-hair-under-headwear="covered"/);
 assert.doesNotMatch(svg,/class="puppet-layer puppet-hair/,'Short hair and a native bonnet must stay inside the cover');cases++;
}
for(const headwear of [3,5,17])for(const shape of [0,5]){
 const render=hair=>sharp(Buffer.from(renderPuppet({...base,shape,hair,headwear},frame,'screenshot-fit','idle',256,'uniform'))).ensureAlpha().raw().toBuffer();
 assert.deepEqual(await render(1),await render(0),'The screenshot’s short red hairstyle must not leave a floating tuft behind the band');
 for(const extra of [{hair:5},{premiumHair:34}]){
  const svg=renderPuppetMarkup({...base,shape,headwear,...extra},frame,'long-fit');
  assert.match(svg,/data-hair-under-headwear="lengths"/);assert.match(svg,/clip-path="url\(#long-fit-hat-hair\)"/);assert.match(svg,/class="puppet-layer puppet-hair/,'Long hair lengths remain present');
 }
}
for(const headwear of [19,20]){
 const svg=renderPuppetMarkup({...base,headwear},frame,'halo');assert.match(svg,/class="puppet-layer puppet-hair/);assert.doesNotMatch(svg,/data-hair-under-headwear="covered"/,'A halo must retain the full hairstyle');
}
console.log(`Passed ${cases} hair/cap combinations, six exact red-hair preview raster comparisons, long-hair preservation and both halos.`);
