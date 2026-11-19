import sharp from 'sharp';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base='public/puppets/v2',out='public/puppets/strips-v1';
mkdirSync(out,{recursive:true});
const report=[];
async function strip(file,name,left,top,width,height){
 const source=readFileSync(`${base}/${file}.webp`);
 const data=await sharp(source).extract({left,top,width,height}).webp({lossless:true,effort:6}).toBuffer();
 writeFileSync(`${out}/${name}.webp`,data);
 report.push({file:`${name}.webp`,source:`${file}.webp`,left,top,width,height,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')});
}
for(let shape=0;shape<6;shape++){
 await strip('heads',`heads-${shape}`,0,shape*256,768,256);
 for(let hair=0;hair<6;hair++)await strip('hair',`hair-${hair}-${shape}`,hair*256,shape*768,256,768);
 await strip('tuft',`tuft-${shape}`,0,shape*384,768,384);
}
for(let outfit=0;outfit<6;outfit++)await strip('outfits',`outfits-${outfit}`,outfit*256,0,256,256);
writeFileSync(`${out}/manifest.json`,JSON.stringify(report,null,2)+'\n');
console.log(`Generated ${report.length} lossless strips; original atlases preserved.`);
const bySource={};for(const row of report)(bySource[row.source]??=[]).push(row.bytes);
for(const [source,bytes]of Object.entries(bySource))console.log(`${source}: original ${readFileSync(`${base}/${source}`).length} bytes; median strip ${bytes.sort((a,b)=>a-b)[Math.floor(bytes.length/2)]} bytes`);
