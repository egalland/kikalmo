import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {renderPuppet,renderPuppetMarkup,cosmeticHeadBounds} from '../scripts/puppet-render.mjs';
const morph=JSON.parse(readFileSync('lib/puppet-morphologies.json','utf8')).shapes;
const assets=JSON.parse(readFileSync('lib/accessory-assets.json','utf8'));
const hats=[[1,'beret',292,20],[3,'beanie',500,24],[5,'top',380,20],[7,'pirate',260,20],[21,'wizard',425,20],[42,'witch',360,20],[58,'santahat',340,24],[60,'elfhat',355,24]];
let fittings=0;
for(let shape=0;shape<6;shape++)for(let body=0;body<3;body++)for(const [id,key,band,depth] of hats)for(const form of [undefined,{scaleX:1.2,scaleY:.88},{scaleX:.81,scaleY:1.08}]){
 const m=morph[shape*3+body],a=assets.find(a=>a.key===key),b=cosmeticHeadBounds(id,shape,body,form);
 const contact=b.y+band*b.width/a.width,target=m.chin+(Math.min(m.forehead+depth,80)-m.chin)*(form?.scaleY??1);
 assert.ok(Math.abs(contact-target)<1e-8,`Band must rest on upper scalp: ${id}/${shape}/${body}`);
 if(key==='santahat'||key==='elfhat')assert.ok(Math.abs(b.x+(key==='santahat'?168:200)*b.width/a.width-128)<1e-8,'Asymmetric band stays centred on the head');
 assert.ok(b.width>60&&b.height>25&&Object.values(b).every(Number.isFinite));fittings++;
}
// Render real source art and verify it cannot cover the central eyes/bridge.
for(const headwear of [1,3,5,7,21,42,58,60])for(const shape of [0,5]){
 const frame={body:1,eyes:0,mouth:0,eyesRow:0,mouthRow:0};
 const svg=renderPuppet({shape,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#f8d779',headwear},frame,'hat-seat');
 const hat=svg.match(new RegExp('<g class="puppet-cosmetic"[^>]*data-cosmetic="'+headwear+'"[\\s\\S]*?</g>'))?.[0];assert.ok(hat);
 const isolated=svg.replace(/(<svg\b[^>]*>)[\s\S]*<\/svg>$/,(_,start)=>start+hat+'</svg>');
 const {data,info}=await sharp(Buffer.from(isolated)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const scale=256/464,dx=(256-280*scale)/2;
 for(let y=98;y<=138;y++)for(let x=92;x<=164;x++){
  const px=Math.round(dx+(x+12)*scale),py=Math.round((y+128)*scale);
  assert.ok(data[(py*info.width+px)*4+3]<8,`Hat ${headwear} crosses eye/nose region on head ${shape}`);
 }
}
console.log(`Passed ${fittings} scalp registrations across six shapes, three poses and premium forms; 16 real hat renders leave the eyes and nose clear.`);

// Crowns surround the skull: their rear rim must precede the head, and their
// curved front lip must follow it. Distinct clipping IDs prevent cross-avatar leaks.
for(const headwear of [17,18,64,210,226])for(let shape=0;shape<6;shape++)for(let body=0;body<3;body++){
 const svg=renderPuppetMarkup({shape,hair:1,headwear},{body,eyes:0,mouth:0,eyesRow:0,mouthRow:0},'crown-seat');
 assert.ok(svg.indexOf('data-crown-layer="rear"')<svg.indexOf('puppet-body'));
 assert.ok(svg.indexOf('data-crown-layer="front"')>svg.indexOf('puppet-body'));
 const ids=[...svg.matchAll(/<clipPath id="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(ids).size,ids.length,'Each crown layer needs its own curved clip');
 assert.match(svg,/data-hair-under-headwear="covered"/);
}
console.log('Passed 90 crown/head poses: curved rear/front layers surround the skull, isolated clip IDs, no short-hair tuft.');
