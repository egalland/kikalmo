import assert from 'node:assert/strict';
import sharp from 'sharp';
import {renderPuppet,puppetPose,costumePlacement} from '../scripts/puppet-render.mjs';
const c=costumePlacement(25),size=384,scale=Math.min(size/c.stage.width,size/c.stage.height);
let verified=0;
for(let shape=0;shape<6;shape++){
 const avatar={shape,hair:0,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#f8d779',costume:25};
 const svg=renderPuppet(avatar,puppetPose(0,0,'idle',0,0,false),'contour-'+shape,'idle',size);
 const plain=svg.replace(/<g mask="url\(#[^"]+-face-window\)">[\s\S]*?(?=<image class="puppet-costume")/,'');
 assert.notEqual(plain,svg,'The comparison must remove the fitted identity only');
 const [full,empty]=await Promise.all([svg,plain].map(s=>sharp(Buffer.from(s)).ensureAlpha().raw().toBuffer()));let changes=0;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4;if(![0,1,2,3].some(k=>Math.abs(full[i+k]-empty[i+k])>8))continue;
  const wx=(x-(size-c.stage.width*scale)/2)/scale+c.stage.x,wy=(y-(size-c.stage.height*scale)/2)/scale+c.stage.y;
  assert.ok(Math.abs(wx-128)<=c.faceWidth/2+4&&Math.abs(wy-122)<=c.faceHeight/2+4,'Skin or ears leak beyond the hood opening: '+shape+'/'+x+','+y);changes++;
 }
 assert.ok(changes>500,'All six face shapes must fill the opening instead of floating inside it');verified+=changes;
}
console.log('Passed fitted faces: '+verified+' changed pixels stay within the hood opening across six shapes; no external skin/ear leakage.');
