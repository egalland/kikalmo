import assert from 'node:assert/strict';
import sharp from 'sharp';
import {readFileSync} from 'node:fs';
import {renderPuppet,puppetPose} from '../scripts/puppet-render.mjs';
for(const costume of [90,91,92,93]){
 const avatar={shape:0,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#f8d779',costume};
 const svg=renderPuppet(avatar,puppetPose(0,0,'idle',0,0,false),'surface-'+costume,'idle',200);
 assert.doesNotMatch(svg,/ultimate-(aura|orbit|ember|veil|crystal|heart)/);
 if(costume===93){assert.doesNotMatch(svg,/class="ultimate-sheen"/);assert.equal((svg.match(/class="foxmage-rune"/g)||[]).length,12);assert.equal((svg.match(/class="ultimate-glint"/g)||[]).length,5);}
 assert.match(svg,/ultimate-costume-motion/);assert.match(svg,/data-ultimate-layer="surface"/);
 const plain=svg.replace(/<g class="ultimate-surface-effects"[\s\S]*?<\/g>/,'');
 const garment=svg.match(/<image class="puppet-costume"[^>]+>(?:<\/image>)?/)[0];
 const alphaSvg=svg.replace(/(<svg\b[^>]*>)[\s\S]*<\/svg>$/,(_,start)=>start+garment+'</svg>');
 const [full,before,mask]=await Promise.all([svg,plain,alphaSvg].map(s=>sharp(Buffer.from(s)).ensureAlpha().raw().toBuffer()));
 let changed=0;
 for(let i=0;i<full.length;i+=4){if([0,1,2,3].some(c=>Math.abs(full[i+c]-before[i+c])>3)){changed++;assert.ok(mask[i+3]>0,'Shine must remain on the garment, never on the face or outside it');}}
 assert.ok(changed>30,'Surface shine must actually alter visible fabric');
}
const css=readFileSync('app/avatar-catalog.css','utf8');
assert.match(css,/@media\(prefers-reduced-motion:reduce\).*ultimate-costume-motion/);
assert.match(css,/data-effects-motion=true/);
console.log('Passed ultimate surfaces: no external aura; visible shine is restricted to garment alpha on all three costumes, with motion preference guards.');
