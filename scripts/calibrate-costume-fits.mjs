// Measure the actual transparent aperture; preserve every approved art pixel.
import sharp from 'sharp';
import {readFileSync,writeFileSync} from 'node:fs';
const assets=JSON.parse(readFileSync('lib/costume-assets.json','utf8'));
const accessories=JSON.parse(readFileSync('lib/accessory-assets.json','utf8'));
const masks=[['94','anonymous',.5,.5,1,1],['95','fsociety',.5,.5,1,1],['96','darkarmy',.5,.59,.78,.82]];
const maskSamples={};
for(const [id,key,cx,cy,pw,ph] of masks){
 const asset=accessories.find(a=>a.key===key),{data,info}=await sharp('public'+asset.url).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const w=info.width,h=info.height,seen=new Uint8Array(w*h),q=new Int32Array(w*h);let first=0,last=0;
 const visit=i=>{if(!seen[i]&&data[i*4+3]<24){seen[i]=1;q[last++]=i;}};
 for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x);}for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1);}
 while(first<last){const i=q[first++],x=i%w,y=Math.floor(i/w);for(const j of [x?i-1:-1,x<w-1?i+1:-1,y?i-w:-1,y<h-1?i+w:-1])if(j>=0)visit(j);}
 const points=[];
 // Enclosed transparent eye and mouth pixels, excluding accidental tiny holes.
 for(let y=Math.floor(h*.28);y<h*.82;y+=5)for(let x=Math.floor(w*.16);x<w*.84;x+=5){const i=y*w+x;if(!seen[i]&&data[i*4+3]<24)points.push([x-cx*w,y-cy*h]);}
 for(const [x,y] of [[.3,.37],[.7,.37],[.5,.7]])points.push([(x-cx)*w,(y-cy)*h]);
 maskSamples[id]={...asset,cx,cy,pw,ph,points};
}
function rectPoints(rects){const points=[];for(const [x,y,w,h] of rects)for(let yy=y;yy<=y+h;yy+=Math.min(8,h))for(let xx=x;xx<=x+w;xx+=Math.min(8,w))points.push([xx,yy]);return points;}
const features=rectPoints([[-54,-44,108,42],[-50,13,100,41],[-23,-28,46,49]]);
const glasses=[...features,...rectPoints([[-79,-57,158,74]])];
for(const a of assets){
 const {data,info}=await sharp('public'+a.url).ensureAlpha().raw().toBuffer({resolveWithObject:true}),w=info.width,h=info.height;
 const clear=(x,y)=>{x=Math.round(x);y=Math.round(y);return x>=0&&x<w&&y>=0&&y<h&&data[(y*w+x)*4+3]<40;};
 function fit(points,maxScale,centerY=.51){
  let best;
  for(const dy of [0,-.025,.025,-.05,.05,-.075,.075])for(const dx of [0,-.02,.02]){
   const cx=a.face.x+a.face.width*(.5+dx),cy=a.face.y+a.face.height*(centerY+dy);
   for(let step=0;step<46;step++){
    const s=maxScale*(1-step*.012);
    if(points.every(([x,y])=>clear(cx+x*s,cy+y*s))){const score=s/maxScale-Math.abs(dx)*.12-Math.abs(dy)*.08;if(!best||score>best.score)best={x:cx,y:cy,s,score};break;}
   }
  }
  if(!best)throw Error('No safe facial layout for '+a.key);
  return [best.x,best.y,best.s].map(n=>Math.round(n*10000)/10000);
 }
 const normal=fit(features,Math.min(a.face.width/116,a.face.height/126));
 const spectacles=fit(glasses,Math.min(a.face.width/164,a.face.height/126));
 const layouts={};
 for(const [id] of masks){const m=maskSamples[id];const [cx,cy,s]=fit(m.points,Math.min(a.face.width/(m.width*m.pw),a.face.height*1.1/(m.height*m.ph)),.5);layouts[id]=[cx-m.cx*m.width*s,cy-m.cy*m.height*s,s].map(n=>Math.round(n*10000)/10000);}
 a.layout={features:normal,glasses:spectacles,masks:layouts};
 console.log(a.key+': facial scale '+normal[2]+', spectacles '+spectacles[2]);
}
writeFileSync('lib/costume-assets.json',JSON.stringify(assets,null,2)+'\n');
console.log('Calibrated '+assets.length+' real apertures, '+assets.length*3+' mask placements and native/glasses facial layouts.');
