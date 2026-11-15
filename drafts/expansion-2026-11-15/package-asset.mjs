import sharp from 'sharp';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {basename} from 'node:path';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('.',import.meta.url));
const [idArg,sourcePath]=process.argv.slice(2),id=Number(idArg);
const item=JSON.parse(readFileSync(root+'briefs.json','utf8')).items.find(x=>x.id===id);
if(!item||!sourcePath)throw Error('Usage: node package-asset.mjs <ID> <imagegen source PNG>');
const raw=readFileSync(sourcePath),limit=item.type==='costume'?1024:640;
const webp=await sharp(raw).resize({width:limit,height:limit,fit:'inside',withoutEnlargement:true}).webp({quality:92,alphaQuality:100,effort:4}).toBuffer();
const {data,info}=await sharp(webp).ensureAlpha().raw().toBuffer({resolveWithObject:true});
const {width:w,height:h,channels:c}=info,alpha=i=>data[i*c+3];
let x0=w,y0=h,x1=-1,y1=-1,transparent=0;
for(let i=0;i<w*h;i++){if(alpha(i)<16)transparent++;if(alpha(i)>128){const x=i%w,y=Math.floor(i/w);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}}
if(transparent<w*h*.12)throw Error(item.key+': transparent background missing');
if(x0<2||y0<2||x1>=w-2||y1>=h-2)throw Error(item.key+': artwork touches canvas edge');
const bounds={x:x0,y:y0,width:x1-x0+1,height:y1-y0+1};
let face;
if(item.type==='costume'){
 const seen=new Uint8Array(w*h),queue=new Int32Array(w*h),components=[];
 for(let seed=0;seed<w*h;seed++){
  if(seen[seed]||alpha(seed)>=16)continue;
  let head=0,tail=1,l=w,t=h,r=-1,b=-1,border=false;queue[0]=seed;seen[seed]=1;
  while(head<tail){const i=queue[head++],x=i%w,y=Math.floor(i/w);l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);if(x===0||y===0||x===w-1||y===h-1)border=true;
   for(const n of [x>0?i-1:-1,x<w-1?i+1:-1,y>0?i-w:-1,y<h-1?i+w:-1])if(n>=0&&!seen[n]&&alpha(n)<16){seen[n]=1;queue[tail++]=n;}
  }
  if(!border&&tail>5000){const cx=(l+r)/2,cy=(t+b)/2;if(cx>w*.25&&cx<w*.75&&cy<h*.68)components.push({x:l,y:t,width:r-l+1,height:b-t+1,pixels:tail,seed:[seed%w,Math.floor(seed/w)]});}
 }
 face=components.sort((a,b)=>b.pixels-a.pixels)[0];
 if(!face)throw Error(item.key+': no enclosed transparent face aperture; regenerate with a true alpha hole');
 if(face.width<w*.20||face.height<h*.17)throw Error(item.key+': face opening too small');
}
const folder=item.type==='costume'?'costumes':'accessories',path=root+'assets/'+folder+'/'+item.key+'.webp';
mkdirSync(root+'metadata',{recursive:true});writeFileSync(path,webp);
const metadata={id:item.id,key:item.key,type:item.type,url:'/puppets/expansion/'+folder+'/'+item.key+'.webp',draftPath:'assets/'+folder+'/'+item.key+'.webp',width:w,height:h,bounds,...(face?{face}:{}),sourceSha256:createHash('sha256').update(raw).digest('hex'),sourceFile:basename(sourcePath),promptSha256:createHash('sha256').update(item.prompt).digest('hex'),bytes:webp.length};
writeFileSync(root+'metadata/'+id+'.json',JSON.stringify(metadata,null,2)+'\n');
console.log(JSON.stringify({id:item.id,key:item.key,path,width:w,height:h,face:face?{width:face.width,height:face.height}:null,bytes:webp.length}));
