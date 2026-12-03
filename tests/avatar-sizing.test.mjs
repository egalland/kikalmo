import assert from 'node:assert/strict';
import sharp from 'sharp';
import {readFile} from 'node:fs/promises';
import {renderPuppet,puppetPose} from '../scripts/puppet-render.mjs';
const base={shape:0,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#8fe1dd'};
const costumeIds=JSON.parse(await readFile(new URL('../lib/costume-assets.json',import.meta.url),'utf8')).map(c=>c.id);
const cases=[{},...Array.from({length:6},(_,shape)=>({shape})),...Array.from({length:8},(_,hair)=>({hair})),...[1,3,5,7,9,11,17,19,21,42,58,61].map(headwear=>({headwear})),...[33,34,35].map(premiumHair=>({premiumHair})),...[80,81,82,83].map(premiumFace=>({premiumFace})),...costumeIds.map(costume=>({costume})),{headwear:11,adornment:23,hair:7,accessory:6},{costume:93,adornment:15}];
cases.push(...[94,95,96].flatMap(facewear=>Array.from({length:6},(_,shape)=>({facewear,shape}))),{facewear:96,headwear:11},{facewear:94,costume:25},{facewear:95,costume:93});
cases.push(...[94,95,96].flatMap(facewear=>[80,81,82,83].map(premiumFace=>({facewear,premiumFace}))),...[94,95,96].flatMap(facewear=>[25,39,50,90,91,92,93].map(costume=>({facewear,costume}))));
const measures=[];
for(const [i,extra] of cases.entries()){
 const svg=renderPuppet({...base,...extra},puppetPose(0,0,'idle',0,0,false),'uniform-'+i,'idle',180,'uniform');
 assert.match(svg,/data-sizing="uniform"/);
 const {data,info}=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true});let top=info.height,bottom=-1,left=info.width,right=-1;
 for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){if(data[(y*info.width+x)*4+3]<24)continue;top=Math.min(top,y);bottom=Math.max(bottom,y);left=Math.min(left,x);right=Math.max(right,x);}
 assert.ok(top>=2&&left>=2&&bottom<178&&right<178,'Uniform framing clips '+JSON.stringify(extra));
 measures.push({extra,height:bottom-top+1});
}
const shortest=measures.reduce((a,b)=>a.height<=b.height?a:b);
const tallest=measures.reduce((a,b)=>a.height>=b.height?a:b);
assert.ok(tallest.height-shortest.height<=8,'Visible silhouettes must stay within 8px at 180px: '+JSON.stringify({shortest,tallest}));
console.log('Passed uniform avatar silhouettes: '+cases.length+' variants, complete outlines, shared scale and padding.');
