import sharp from 'sharp';
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url)),briefs=JSON.parse(readFileSync(root+'briefs.json','utf8'));
const partial=process.argv.includes('--partial');
const atlasData=briefs.jobs.flatMap(job=>{const path=root+'metadata/'+job.key+'-'+job.mode+'.json';if(!existsSync(path)){if(partial)return [];throw Error('Missing '+job.key+' '+job.mode);}return [JSON.parse(readFileSync(path,'utf8'))];});
const originals=briefs.jobs.filter(j=>j.mode==='idle').map(j=>j.original),accessories=JSON.parse(readFileSync('lib/accessory-assets.json','utf8'));
const masks=[['94','anonymous',.5,.5,1,1],['95','fsociety',.5,.5,1,1],['96','darkarmy',.5,.59,.78,.82]],maskSamples={};
for(const [id,key,cx,cy,pw,ph] of masks){const a=accessories.find(a=>a.key===key),{data,info}=await sharp('public'+a.url).ensureAlpha().raw().toBuffer({resolveWithObject:true}),w=info.width,h=info.height,seen=new Uint8Array(w*h),q=new Int32Array(w*h);let first=0,last=0;const visit=i=>{if(!seen[i]&&data[i*4+3]<24){seen[i]=1;q[last++]=i;}};for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x);}for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1);}while(first<last){const i=q[first++],x=i%w,y=Math.floor(i/w);for(const n of [x?i-1:-1,x<w-1?i+1:-1,y?i-w:-1,y<h-1?i+w:-1])if(n>=0)visit(n);}const points=[];for(let y=Math.floor(h*.28);y<h*.82;y+=5)for(let x=Math.floor(w*.16);x<w*.84;x+=5)if(!seen[y*w+x]&&data[(y*w+x)*4+3]<24)points.push([x-cx*w,y-cy*h]);for(const [x,y] of [[.3,.37],[.7,.37],[.5,.7]])points.push([(x-cx)*w,(y-cy)*h]);maskSamples[id]={...a,cx,cy,pw,ph,points};}
function points(rects){const out=[];for(const [x,y,w,h] of rects)for(let yy=y;yy<=y+h;yy+=Math.min(8,h))for(let xx=x;xx<=x+w;xx+=Math.min(8,w))out.push([xx,yy]);return out;}
const features=points([[-54,-44,108,42],[-50,13,100,41],[-23,-28,46,49]]),glasses=[...features,...points([[-79,-57,158,74]])],profiles=[];
mkdirSync('public/puppets/ultimate-sprites',{recursive:true});
for(const original of originals){
 const loops=atlasData.filter(a=>a.key===original.key);if(loops.length!==2){if(partial)continue;throw Error('Two loops required for '+original.key);}
 const rasters=[];for(const a of loops){copyFileSync(root+'atlases/'+a.key+'-'+a.mode+'.webp','public'+a.url);rasters.push({a,...await sharp(root+'atlases/'+a.key+'-'+a.mode+'.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true})});}
 const base=await sharp('public'+original.url).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const allBounds=[original.bounds,...loops.flatMap(a=>a.frames.map(f=>({x:(f.bounds.x-a.registration.offsetX)/a.registration.referenceScale,y:(f.bounds.y-a.registration.offsetY)/a.registration.referenceScale,width:f.bounds.width/a.registration.referenceScale,height:f.bounds.height/a.registration.referenceScale})))];
 const left=Math.min(...allBounds.map(b=>b.x)),top=Math.min(...allBounds.map(b=>b.y)),right=Math.max(...allBounds.map(b=>b.x+b.width)),bottom=Math.max(...allBounds.map(b=>b.y+b.height));
 const profile={id:original.id,key:original.key,...(original.integratedFacewear?{integratedFacewear:original.integratedFacewear}:{}),bounds:{x:left,y:top,width:right-left,height:bottom-top},faceWidth:original.face.width,faceHeight:original.face.height};
 if(!original.integratedFacewear){
  const centerX=original.face.x+original.face.width/2,centerY=original.face.y+original.face.height/2;
  for(const a of loops)for(const f of a.frames){const face=f.face,s=a.registration.referenceScale,x=(face.x-a.registration.offsetX)/s,y=(face.y-a.registration.offsetY)/s;profile.faceWidth=Math.max(profile.faceWidth,2*Math.max(centerX-x,x+face.width/s-centerX));profile.faceHeight=Math.max(profile.faceHeight,2*Math.max(centerY-y,y+face.height/s-centerY));}
  const clear=(x,y)=>{const bx=Math.round(x),by=Math.round(y);if(bx<0||by<0||bx>=base.info.width||by>=base.info.height||base.data[(by*base.info.width+bx)*4+3]>=40)return false;for(const {a,data,info} of rasters){const px=Math.round(x*a.registration.referenceScale+a.registration.offsetX),py=Math.round(y*a.registration.referenceScale+a.registration.offsetY);if(px<0||py<0||px>=a.frameWidth||py>=a.frameHeight)return false;for(let f=0;f<8;f++)if(data[((Math.floor(f/4)*a.frameHeight+py)*info.width+(f%4*a.frameWidth+px))*4+3]>=40)return false;}return true;};
  function fit(samples,maxScale,at=.51){let best;for(const dy of [0,-.025,.025,-.05,.05,-.075,.075])for(const dx of [0,-.02,.02]){const x=original.face.x+original.face.width*(.5+dx),y=original.face.y+original.face.height*(at+dy);for(let step=0;step<56;step++){const s=maxScale*(1-step*.012);if(samples.every(([px,py])=>clear(x+px*s,y+py*s))){const score=s/maxScale-Math.abs(dx)*.12-Math.abs(dy)*.08;if(!best||score>best.score)best={x,y,s,score};break;}}}if(!best)throw Error('No stable facial fit across every pose: '+original.key);return [best.x,best.y,best.s];}
  const layout={features:fit(features,Math.min(original.face.width/116,original.face.height/126)),glasses:fit(glasses,Math.min(original.face.width/164,original.face.height/126)),masks:{}};
  for(const [id] of masks){const m=maskSamples[id],[cx,cy,s]=fit(m.points,Math.min(original.face.width/(m.width*m.pw),original.face.height*1.1/(m.height*m.ph)),.5);layout.masks[id]=[cx-m.cx*m.width*s,cy-m.cy*m.height*s,s];}profile.layout=layout;
 }
 profiles.push(profile);console.log(original.key+': common bounds '+Math.round(profile.bounds.width)+'x'+Math.round(profile.bounds.height)+', stable facial registration');
}
const installed=atlasData.filter(a=>profiles.some(p=>p.key===a.key)).map(a=>({id:a.id,key:a.key,mode:a.mode,...(a.integratedFacewear?{integratedFacewear:a.integratedFacewear}:{}),url:a.url,columns:a.columns,rows:a.rows,frameCount:a.frameCount,frameWidth:a.frameWidth,frameHeight:a.frameHeight,width:a.width,height:a.height,registration:a.registration,bounds:a.bounds,frames:a.frames}));
writeFileSync('lib/ultimate-sprites.json',JSON.stringify({version:1,atlases:installed,profiles},null,2)+'\n');
console.log(JSON.stringify({atlases:installed.length,profiles:profiles.length,completeFrames:installed.length*8}));
