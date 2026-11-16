// Technical import: split complete cells, register whole poses and repack; no part-cutout animation.
import sharp from 'sharp';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {basename} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
const [key,mode,path]=process.argv.slice(2),job=JSON.parse(readFileSync(root+'briefs.json','utf8')).jobs.find(x=>x.key===key&&x.mode===mode);
if(!job||!path)throw Error('Usage: package-atlas.mjs key idle|reaction source.png');
const raw=readFileSync(path),source=await sharp(raw).metadata(),cols=4,rows=2,cw=Math.floor(source.width/cols),ch=Math.floor(source.height/rows),size=384;
if(cw<180||ch<180)throw Error('Atlas resolution too small');
const reference=job.original,refScale=320/Math.max(reference.width,reference.height),ox=(size-reference.width*refScale)/2,oy=(size-reference.height*refScale)/2;
const targetFace={cx:ox+(reference.face.x+reference.face.width/2)*refScale,cy:oy+(reference.face.y+reference.face.height/2)*refScale,height:reference.face.height*refScale};
async function measure(input,faceRequired=true){
 const {data,info}=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true}),w=info.width,h=info.height;
 let l=w,t=h,r=-1,b=-1,clear=0;for(let i=0;i<w*h;i++){const a=data[i*4+3];if(a<16)clear++;if(a>8){const x=i%w,y=Math.floor(i/w);l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}}
 if(clear<w*h*.18||r<0)throw Error('Missing real transparent background');
 if(l<2||t<2||r>w-3||b>h-3)throw Error('A complete pose clips its cell boundary');
 const bounds={x:l,y:t,width:r-l+1,height:b-t+1};let face;
 if(faceRequired){
  const seen=new Uint8Array(w*h),q=new Int32Array(w*h),holes=[];
  for(let seed=0;seed<w*h;seed++){if(seen[seed]||data[seed*4+3]>=20)continue;let first=0,last=1,x0=w,y0=h,x1=-1,y1=-1,border=false;q[0]=seed;seen[seed]=1;
   while(first<last){const i=q[first++],x=i%w,y=Math.floor(i/w);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);if(!x||!y||x===w-1||y===h-1)border=true;for(const n of [x?i-1:-1,x<w-1?i+1:-1,y?i-w:-1,y<h-1?i+w:-1])if(n>=0&&!seen[n]&&data[n*4+3]<20){seen[n]=1;q[last++]=n;}}
   if(!border&&last>1200&&(x0+x1)/2>w*.25&&(x0+x1)/2<w*.75&&(y0+y1)/2<h*.65)holes.push({x:x0,y:y0,width:x1-x0+1,height:y1-y0+1,pixels:last});
  }
  face=holes.sort((a,b)=>b.pixels-a.pixels)[0];if(!face)throw Error('Frame has no enclosed transparent face aperture');
 }
 return {width:w,height:h,bounds,face};
}
const frames=[],composites=[];
for(let frame=0;frame<8;frame++){
 const cell=await sharp(raw).extract({left:frame%4*cw,top:Math.floor(frame/4)*ch,width:cw,height:ch}).png().toBuffer(),m=await measure(cell,key!=='foxmageoni');
 const s=m.face?targetFace.height/m.face.height:reference.bounds.height*refScale/m.bounds.height;
 const cx=m.face?m.face.x+m.face.width/2:m.bounds.x+m.bounds.width/2,cy=m.face?m.face.y+m.face.height/2:m.bounds.y+m.bounds.height/2;
 const tx=m.face?targetFace.cx:ox+(reference.bounds.x+reference.bounds.width/2)*refScale,ty=m.face?targetFace.cy:oy+(reference.bounds.y+reference.bounds.height/2)*refScale;
 const left=Math.round(tx-cx*s),top=Math.round(ty-cy*s),rw=Math.round(cw*s),rh=Math.round(ch*s);
 const transformed={x:left+m.bounds.x*s,y:top+m.bounds.y*s,width:m.bounds.width*s,height:m.bounds.height*s};
 if(transformed.x<2||transformed.y<2||transformed.x+transformed.width>size-2||transformed.y+transformed.height>size-2)throw Error('Frame'+frame+' cannot register without clipping; keep a fixed head/body scale and modest motion');
 const scaled=await sharp(cell).resize(rw,rh,{fit:'fill'}).png().toBuffer(),sx=Math.max(0,-left),sy=Math.max(0,-top),cropWidth=Math.min(rw-sx,size-Math.max(0,left)),cropHeight=Math.min(rh-sy,size-Math.max(0,top));
 const piece=await sharp(scaled).extract({left:sx,top:sy,width:cropWidth,height:cropHeight}).png().toBuffer();
 const registered=await sharp({create:{width:size,height:size,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite([{input:piece,left:Math.max(0,left),top:Math.max(0,top)}]).png().toBuffer();
 const checked=await measure(registered,key!=='foxmageoni');frames.push({index:frame,...checked});composites.push({input:registered,left:frame%4*size,top:Math.floor(frame/4)*size});
}
const atlas=await sharp({create:{width:size*4,height:size*2,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(composites).webp({quality:94,alphaQuality:100,effort:5}).toBuffer();
const bounds={x:Math.min(...frames.map(f=>f.bounds.x)),y:Math.min(...frames.map(f=>f.bounds.y)),width:0,height:0};bounds.width=Math.max(...frames.map(f=>f.bounds.x+f.bounds.width))-bounds.x;bounds.height=Math.max(...frames.map(f=>f.bounds.y+f.bounds.height))-bounds.y;
const metadata={id:job.id,key,mode,...(reference.integratedFacewear?{integratedFacewear:reference.integratedFacewear}:{}),url:'/puppets/ultimate-sprites/'+key+'-'+mode+'.webp',columns:4,rows:2,frameCount:8,frameWidth:size,frameHeight:size,width:size*4,height:size*2,registration:{referenceScale:refScale,offsetX:ox,offsetY:oy},bounds,frames,sourceFile:basename(path),sourceSha256:createHash('sha256').update(raw).digest('hex'),atlasSha256:createHash('sha256').update(atlas).digest('hex'),bytes:atlas.length};
mkdirSync(root+'atlases',{recursive:true});mkdirSync(root+'metadata',{recursive:true});writeFileSync(root+'atlases/'+key+'-'+mode+'.webp',atlas);writeFileSync(root+'metadata/'+key+'-'+mode+'.json',JSON.stringify(metadata,null,2)+'\n');
console.log(JSON.stringify({key,mode,frames:8,bytes:atlas.length,bounds}));
