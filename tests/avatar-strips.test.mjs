import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
const manifest=JSON.parse(readFileSync('public/puppets/strips-v1/manifest.json','utf8'));
test('All cropped animation strips preserve visible pixels, alpha and native dimensions',async()=>{
 assert.equal(manifest.length,54);
 for(const strip of manifest){
  const original=await sharp('public/puppets/v2/'+strip.source).extract({left:strip.left,top:strip.top,width:strip.width,height:strip.height}).ensureAlpha().raw().toBuffer();
  const {data,info}=await sharp('public/puppets/strips-v1/'+strip.file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,strip.width);assert.equal(info.height,strip.height);
  for(let i=0;i<data.length;i+=4){
   assert.equal(data[i+3],original[i+3],strip.file+' alpha');
   if(data[i+3]>0)assert.ok(data[i]===original[i]&&data[i+1]===original[i+1]&&data[i+2]===original[i+2],strip.file+' visible RGB');
  }
 }
});
test('A character downloads a fraction of the three full atlases',()=>{
 const before=['heads.webp','hair.webp','outfits.webp'].reduce((n,f)=>n+readFileSync('public/puppets/v2/'+f).length,0);
 for(let shape=0;shape<6;shape++)for(let hair=0;hair<6;hair++)for(let outfit=0;outfit<6;outfit++){
  const names=[`heads-${shape}.webp`,`hair-${hair}-${shape}.webp`,`outfits-${outfit}.webp`];
  const after=manifest.filter(s=>names.includes(s.file)).reduce((n,s)=>n+s.bytes,0);
  assert.ok(after<before*.15,'Every appearance transfers at least 85% less for head, hair and outfit');
 }
});
