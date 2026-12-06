import assert from 'node:assert/strict';
import sharp from 'sharp';
import {readFileSync} from 'node:fs';
import {renderPuppet,puppetPose,costumePlacement} from '../scripts/puppet-render.mjs';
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
for(let shape=0;shape<6;shape++)for(const costume of [25,26,27,39,40,41,50,51,52,53,54,55,56,57,166]){
 const a={shape,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:5,color:'#80baff',costume};
 const svg=renderPuppet(a,puppetPose(0,0,'idle',0,0,false),'hood-'+shape+'-'+costume);
 assert.match(svg,/data-costume-face-fit/);assert.match(svg,/-hood-face/);assert.doesNotMatch(svg,/puppet-helmet-lining/,'No dark oversized lining around a floating head');
 const rect=svg.match(/<clipPath id="[^"]+-hood-face"><rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/);assert.ok(rect);
 const m=morph.shapes[shape*3];assert.ok(Number(rect[1])>m.bounds.left+13,'Ear centres must stay under the hood');assert.ok(Number(rect[1])+Number(rect[3])<m.bounds.left+m.bounds.width-13);
}
console.log('Passed avatar layering: '+covered+' foreground cushion pixels across both headsets and six shapes; 90 fitted costume faces exclude ears and dark floating-head lining.');

// The narrow temples of the pear-shaped faces must fill the whole hood, even without hair.
const hood=costumePlacement(166);
const x0=Math.round(128-hood.stage.x-hood.faceWidth/2);
const y0=Math.round(122-hood.stage.y+(hood.stage.width-hood.stage.height)/2-hood.faceHeight/2);
for(const premiumFace of [undefined,82])for(let body=0;body<3;body++){
 const avatar={shape:3,premiumFace,hair:0,eyes:1,nose:2,mouth:3,accessory:0,outfit:0,color:'#d8fc70',costume:166};
 const frame={...puppetPose(1,3,'idle',0,0,false),body};
 const svg=renderPuppet(avatar,frame,'grognon-fit','idle',hood.stage.width);
 const pixels=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
 for(let y=y0;y<y0+hood.faceHeight;y++)for(let x=x0;x<x0+hood.faceWidth;x++){
  assert.ok(pixels[(y*hood.stage.width+x)*4+3]>150,'Gap in the Christmas hood at '+x+','+y);
 }
}
