import assert from 'node:assert/strict';
import sharp from 'sharp';
import {readFileSync} from 'node:fs';
import {renderPuppet,puppetPose} from '../scripts/puppet-render.mjs';
const morph=JSON.parse(readFileSync('lib/puppet-morphologies.json','utf8'));
let covered=0;
for(let shape=0;shape<6;shape++)for(const headwear of [11,12]){
 const a={shape,hair:shape%2?5:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:5,color:'#80baff',headwear};
 const svg=renderPuppet(a,puppetPose(0,0,'idle',0,0,false),'headset-'+shape+'-'+headwear,'idle',232);
 assert.ok(svg.indexOf('data-headphone-layer="rear"')<svg.indexOf('puppet-layer puppet-body'));
 assert.ok(svg.indexOf('data-headphone-layer="front"')>svg.indexOf('puppet-layer puppet-hair'));
 const front=svg.match(/<g class="puppet-cosmetic"[^>]*data-headphone-layer="front"[^>]*>[\s\S]*?<\/g>/)?.[0];assert.ok(front);
 const isolated=svg.replace(/(<svg\b[^>]*>)[\s\S]*<\/svg>$/,(_,start)=>start+front+'</svg>');
 const [full,cups]=await Promise.all([sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer(),sharp(Buffer.from(isolated)).ensureAlpha().raw().toBuffer()]);
 for(let i=0;i<cups.length;i+=4)if(cups[i+3]>250){for(let c=0;c<3;c++)assert.ok(Math.abs(full[i+c]-cups[i+c])<6,'Ears or hair cover a foreground headphone cushion');covered++;}
}
assert.ok(covered>300,'Must sample real headset cushion pixels');
for(let shape=0;shape<6;shape++)for(const costume of [25,26,27,39,40,41,50,51,52,53,54,55,56,57]){
 const a={shape,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:5,color:'#80baff',costume};
 const svg=renderPuppet(a,puppetPose(0,0,'idle',0,0,false),'hood-'+shape+'-'+costume);
 assert.match(svg,/data-costume-face-fit/);assert.match(svg,/-hood-face/);assert.doesNotMatch(svg,/puppet-helmet-lining/,'No dark oversized lining around a floating head');
 const rect=svg.match(/<clipPath id="[^"]+-hood-face"><rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/);assert.ok(rect);
 const m=morph.shapes[shape*3];assert.ok(Number(rect[1])>m.bounds.left+13,'Ear centres must stay under the hood');assert.ok(Number(rect[1])+Number(rect[3])<m.bounds.left+m.bounds.width-13);
}
console.log('Passed avatar layering: '+covered+' foreground cushion pixels across both headsets and six shapes; 84 fitted costume faces exclude ears and dark floating-head lining.');
