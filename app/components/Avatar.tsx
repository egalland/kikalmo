'use client';
import {collectionAccessoryBounds,collectionRearHeadwear} from './CollectionArt';
import CollectionEffects,{CollectionCostumeSprite} from './CollectionEffects';
import {uniformAvatarStage} from '../../lib/avatar-sizing';
import hairstyles from '../../lib/hair-assets.json';
import CosmeticArt,{cosmeticHeadBounds} from './CosmeticArt';
import {COSMETICS} from '../../lib/cosmetics';
import {costumePlacement,costumeIdentityFit,costumeFeaturesTransform} from '../../lib/costumes';
import {facewearPlacement} from '../../lib/facewear';
import {useId,useSyncExternalStore} from 'react';
import {cleanAvatar,PREMIUM_FACE_FORMS,type Avatar as AvatarData} from '../../lib/profile';
import {feltColor,puppetPose,EXPRESSION_LABELS} from '../../lib/puppet';
import {puppetPlacement} from '../../lib/puppet-registration';
import {morphology,outfitPlacement,accessoryTarget,premiumHairPlacement,PUPPET_STAGE} from '../../lib/puppet-morphology';

const listeners=new Set<()=>void>();let timer:ReturnType<typeof setInterval>|undefined;let time=0;let motion:MediaQueryList|undefined;
const zero=()=>0;const read=()=>time;const noSubscribe=()=>()=>{};
function updateClock(){if(timer){clearInterval(timer);timer=undefined;}if(listeners.size&&!document.hidden&&!motion?.matches){time=performance.now();timer=setInterval(()=>{time=performance.now();listeners.forEach(f=>f());},100);}else if(motion?.matches){time=0;listeners.forEach(f=>f());}}
function subscribe(listener:()=>void){listeners.add(listener);if(listeners.size===1){motion=window.matchMedia('(prefers-reduced-motion: reduce)');document.addEventListener('visibilitychange',updateClock);motion.addEventListener('change',updateClock);updateClock();}return()=>{listeners.delete(listener);if(!listeners.size){if(timer)clearInterval(timer);timer=undefined;document.removeEventListener('visibilitychange',updateClock);motion?.removeEventListener('change',updateClock);}};}
export default function Avatar({value,className='',label,animated=true,effectsMotion=animated,emotion,sizing='uniform'}:{value?:AvatarData;className?:string;label?:string;animated?:boolean;effectsMotion?:boolean;emotion?:string;sizing?:'uniform'|'standard'}){
 const a=cleanAvatar(value),id=useId();const tick=useSyncExternalStore(animated?subscribe:noSubscribe,animated?read:zero,zero);const seed=Array.from(id).reduce((sum,c)=>sum+c.charCodeAt(0),a.shape*11+a.hair*7);const expression=emotion||'idle';const frame=puppetPose(a.premiumEyes===36?0:a.premiumEyes===37?2:a.premiumEyes===38?1:a.eyes,a.mouth,expression,tick,seed,animated&&tick>0);
 return <PuppetArt value={a} frame={frame} id={id} className={className} label={label} expression={expression} effectsMotion={effectsMotion} sizing={sizing}/>;
}
export function PuppetArt({value,frame,id,className='',label,expression='idle',effectsMotion=false,sizing='standard'}:{value:AvatarData;frame:ReturnType<typeof puppetPose>;id:string;className?:string;label?:string;expression?:string;effectsMotion?:boolean;sizing?:'uniform'|'standard'}){
 const a=cleanAvatar(value),ultimate=!!a.costume&&[90,91,92,93,162,163,164].includes(a.costume),color=feltColor(a.color),m=morphology(a.shape,frame.body),outfit=outfitPlacement(a.shape,frame.body),costume=costumePlacement(a.costume,a.facewear),stage=costume?(ultimate?{x:costume.stage.x-24,y:costume.stage.y-24,width:548,height:528}:costume.stage):(a.headwear||a.adornment||a.premiumHair)?{...PUPPET_STAGE,y:-128,height:464}:a.hair===7?{...PUPPET_STAGE,y:-128,height:464}:PUPPET_STAGE;
 // Keep atlas coordinates intact while fetching only this character's animation strip.
 const art=(name:string,file:string,col:number,row:number,columns:number,rows:number,x=0,y=0,scaleX=1,scaleY=1,tint=false)=>{
  const strip=file==='heads'?{file:`heads-${row}`,x:0,y:row*256,width:768,height:256}:file==='hair'?{file:`hair-${col}-${Math.floor(row/3)}`,x:col*256,y:Math.floor(row/3)*768,width:256,height:768}:file==='outfits'?{file:`outfits-${col}`,x:col*256,y:0,width:256,height:256}:null;
  return <svg key={name} className={'puppet-layer puppet-'+name} aria-hidden="true" x={x} y={y} width={256*scaleX} height={256*scaleY} viewBox={`${col*256} ${row*256} 256 256`} overflow="hidden" preserveAspectRatio="none" style={tint?{filter:color}:undefined}><image href={strip?'/puppets/strips-v1/'+strip.file+'.webp':'/puppets/v2/'+file+'.webp'} x={strip?.x||0} y={strip?.y||0} width={strip?.width||columns*256} height={strip?.height||rows*256}/></svg>;
 };
 const face=(name:string,col:number,row:number)=>{const {x,y,scaleX,scaleY,crop}=puppetPlacement(name,col,row,a.shape,frame);return <svg key={name} className={'puppet-layer puppet-'+name} aria-hidden="true" x={x+crop.x*scaleX} y={y+crop.y*scaleY} width={crop.width*scaleX} height={crop.height*scaleY} viewBox={`${col*256+crop.x} ${row*256+crop.y} ${crop.width} ${crop.height}`} overflow="hidden" preserveAspectRatio="none" style={{filter:color}}><image href={'/puppets/'+name+'.webp?v=5'} width="1024" height="1536"/></svg>;};
 const accessory=()=>{const p=puppetPlacement('accessory',a.accessory,1,a.shape,frame),t=accessoryTarget(a.accessory,a.shape,frame.body);
  if(a.accessory===4){const diameter=21,spread=Math.max(30,Math.min(42,m.cheek.width*.29)),half=p.crop.width/2;return <g className="puppet-layer puppet-accessory" data-default-accessory="4" opacity=".65">{[-1,1].map((side,i)=><svg key={side} x={128+side*spread-diameter/2} y={t.y-diameter/2} width={diameter} height={diameter} viewBox={`${a.accessory*256+p.crop.x+i*half} ${256+p.crop.y} ${half} ${p.crop.height}`} preserveAspectRatio="xMidYMid meet" overflow="hidden"><image href="/puppets/parts.webp?v=5" width="1792" height="768"/></svg>)}</g>;}
  const scale=Math.min(t.width/(p.crop.width-4),t.height/(p.crop.height-4));return <svg className="puppet-layer puppet-accessory" data-default-accessory={a.accessory} aria-hidden="true" x={t.x-p.crop.width*scale/2} y={t.y-p.crop.height*scale/2} width={p.crop.width*scale} height={p.crop.height*scale} viewBox={`${a.accessory*256+p.crop.x} ${256+p.crop.y} ${p.crop.width} ${p.crop.height}`} preserveAspectRatio="xMidYMid meet" overflow="hidden"><image href="/puppets/parts.webp?v=5" width="1792" height="768"/></svg>;};
 const premiumFace=a.premiumFace?PREMIUM_FACE_FORMS[a.premiumFace]:undefined;
 const fit=costumeIdentityFit(costume,m,premiumFace);
 const collectionRear=collectionRearHeadwear(a.headwear);
 const headphones=[11,12].includes(a.headwear||0);
 const rear=[9,10,61].includes(a.headwear||0),cap=[1,2,3,4,5,6,7,8,21,22,42,45,58,59,60,62,63,64,65].includes(a.headwear||0);
 const shortHairUnderCap=cap&&a.premiumHair!==34&&(!!a.premiumHair||a.hair!==5);
 const hairAsset=hairstyles.find(h=>h.key===(a.premiumHair===34?'braids':'afro'));
 const hairFit=hairAsset?premiumHairPlacement(a.shape,frame.body,hairAsset):undefined;
 const hair=()=>a.premiumHair&&hairAsset&&hairFit?<svg className="puppet-layer puppet-hair premium-hair" {...hairFit} viewBox={`0 0 ${hairAsset.width} ${hairAsset.height}`} preserveAspectRatio="none" style={a.premiumHair===35?{filter:'grayscale(1) brightness(2.2) contrast(.6)'}:undefined}><image href={hairAsset.url} width={hairAsset.width} height={hairAsset.height}/></svg>:a.hair===7?<svg className="puppet-layer puppet-hair" aria-hidden="true" x="0" y="-128" width="256" height="384" viewBox={`${frame.body*256} ${a.shape*384} 256 384`} overflow="hidden"><image href={"/puppets/strips-v1/tuft-"+a.shape+".webp"} x="0" y={a.shape*384} width="768" height="384"/></svg>:a.hair>0?art('hair','hair',a.hair-1,a.shape*3+frame.body,6,18,0,-48):null;
 const iris=a.premiumEyes===36?[.08,.43,.52]:a.premiumEyes===37?[.43,.16,.56]:[.1,.4,.23];
 const headTransform=premiumFace?`translate(128 ${m.chin}) scale(${premiumFace.scaleX} ${premiumFace.scaleY}) translate(-128 ${-m.chin})`:undefined;
 const featuresTransform=costumeFeaturesTransform(costume,fit,a.accessory);
 const identity=<g className="puppet-identity" data-face-shape={a.shape}>
  {art('neck','neck',0,0,1,1,0,m.chin-10-198,1,1,true)}
  {art('outfit','outfits',a.outfit,0,6,1,outfit.x,outfit.y,outfit.scaleX)}
  {a.accessory===6&&accessory()}
  {collectionRear&&<CosmeticArt id={a.headwear} shape={a.shape} body={frame.body} faceForm={premiumFace} layer="rear"/>}
  {headphones&&<CosmeticArt id={a.headwear} shape={a.shape} body={frame.body} layer="rear" faceForm={premiumFace}/>}
  {rear&&<CosmeticArt id={a.headwear} shape={a.shape} body={frame.body} faceForm={premiumFace}/>}
  <g data-premium-face={a.premiumFace} transform={headTransform}>
  {art('body','heads',frame.body,a.shape,3,6,0,0,1,1,true)}
  {a.fabric&&<g className="puppet-fabric" data-fabric={a.fabric} mask={'url(#'+id+'-fabric-face)'}><rect x="0" y="0" width="256" height="256" fill={COSMETICS.find(c=>c.id===a.fabric)?.color||'#51406e'} opacity=".45"/><rect x="0" y="0" width="256" height="256" fill={'url(#'+id+'-fabric-knit)'} opacity=".65"/></g>}
  <g className="puppet-facial-features" transform={featuresTransform} visibility={a.facewear?'hidden':undefined}>
  {a.accessory===4&&accessory()}
  <g filter={a.premiumEyes?'url(#'+id+'-iris)':undefined}>{face('eyes',frame.eyes,frame.eyesRow)}</g>{face('mouth',frame.mouth,frame.mouthRow)}
  {[1,2,5].includes(a.accessory)&&accessory()}
  {a.nose>0&&art('nose','noses',a.nose-1,0,6,1)}
  </g>
  <g mask={shortHairUnderCap?'url(#'+id+'-hat-hair-shape)':undefined}><g transform={cap?`translate(128 ${m.forehead+16}) scale(.88 .86) translate(-128 ${-m.forehead-16})`:undefined} clipPath={cap&&!shortHairUnderCap?'url(#'+id+'-hat-hair)':undefined}>{hair()}</g></g>
  </g>
  {!costume&&<CosmeticArt id={a.facewear} shape={a.shape} body={frame.body} faceForm={premiumFace}/>}
  <g>
  {headphones&&<CosmeticArt id={a.headwear} shape={a.shape} body={frame.body} layer="front" faceForm={premiumFace}/>}
  {!rear&&!headphones&&<CosmeticArt id={a.headwear} shape={a.shape} body={frame.body} faceForm={premiumFace} layer={collectionRear?'front':'all'}/>}
  <g transform={headTransform}>{a.accessory===3&&accessory()}</g>
  </g>
 </g>;
 const adornmentOffset=costume&&a.adornment&&[13,14,15,16,43,44,46,66,67,68,69,70,71].includes(a.adornment)?([15,16,43,69].includes(a.adornment)?122+costume.faceHeight/2+28-(m.chin+18):costume.y+(costume.bounds.y+costume.bounds.height*.79)*costume.scale-(m.chin+61)):0;
 const maskBounds=!costume?facewearPlacement(a.facewear,a.shape,frame.body,undefined,premiumFace):undefined;
 const headBounds=!costume?cosmeticHeadBounds(a.headwear,a.shape,frame.body,premiumFace):undefined;
 const adornmentBounds=collectionAccessoryBounds(a.adornment,a.shape,frame.body,undefined,costume);
 const viewport=sizing==='uniform'?uniformAvatarStage(a,costume,adornmentOffset,maskBounds,headBounds,adornmentBounds):stage;
 return <svg xmlns="http://www.w3.org/2000/svg" viewBox={`${viewport.x} ${viewport.y} ${viewport.width} ${viewport.height}`} data-sizing={sizing} width="256" height="256" preserveAspectRatio="xMidYMid meet" className={'cartoon-avatar felt-avatar '+className} role={label?'img':undefined} aria-label={label?(label+(EXPRESSION_LABELS[expression]?' — '+EXPRESSION_LABELS[expression]:'')):undefined} aria-hidden={label?undefined:true} data-puppet="felt" data-expression={expression} data-frames={`${frame.body},${frame.eyes},${frame.mouth}`} data-nose={a.nose} data-costume-slot={a.costume} data-premium-eyes={a.premiumEyes} data-ultimate={ultimate?a.costume:undefined} data-effects-motion={effectsMotion}>
  <defs>
   {a.fabric&&<><mask id={id+'-fabric-face'} maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256" style={{maskType:'alpha'}}>{art('fabric-mask','heads',frame.body,a.shape,3,6)}</mask><pattern id={id+'-fabric-knit'} width="44" height="44" patternUnits="userSpaceOnUse"><path d="M0 10l4 3 4-3m14 22l4 3 4-3" fill="none" stroke={a.fabric>=74?'#fff3da':a.fabric===48?'#f8cf80':'#c3b0d4'} strokeWidth="1.1"/><image href={a.fabric>=74?(['candycane','star','candycane','snowflake','gift','snowflake'][a.fabric-74]==='star'?'/puppets/accessories-v2/star.webp':'/puppets/christmas/'+['candycane','star','candycane','snowflake','gift','snowflake'][a.fabric-74]+'.webp'):a.fabric===48?'/puppets/accessories-v2/pumpkinpin.webp':'/puppets/accessories-v2/star.webp'} x="17" y="4" width="14" height="14"/></pattern></>}
   {shortHairUnderCap&&<mask id={id+'-hat-hair-shape'} maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="336" style={{maskType:'alpha'}}>{art('hat-hair-mask','heads',frame.body,a.shape,3,6)}</mask>}
   {cap&&!shortHairUnderCap&&<clipPath id={id+'-hat-hair'}><path d={`M-32 ${m.forehead+35} Q128 ${m.forehead-18} 288 ${m.forehead+35} V360 H-32Z`}/></clipPath>}
   {a.premiumEyes&&<filter id={id+'-iris'} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={`${1-iris[0]} 0 0 0 ${iris[0]} 0 ${1-iris[1]} 0 0 ${iris[1]} 0 0 ${1-iris[2]} 0 ${iris[2]} 0 0 0 1 0`}/></filter>}
  </defs>
  {costume?<g className={ultimate?"ultimate-costume-motion":undefined}>
   {!costume.integratedFacewear&&<>
   <defs><radialGradient id={id+'-hood-lining'} cx="50%" cy="58%" r="65%"><stop offset="0" stopColor="#49352a"/><stop offset=".65" stopColor="#30231c"/><stop offset="1" stopColor="#100d0b"/></radialGradient><filter id={id+'-face-alpha'} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1 1"/></filter>
    <mask id={id+'-face-window'} maskUnits="userSpaceOnUse" x={128-costume.faceWidth/2-1} y={122-costume.faceHeight/2-1} width={costume.faceWidth+2} height={costume.faceHeight+2} style={{maskType:'alpha'}}><image href={costume.url} x={costume.x} y={costume.y} width={costume.renderWidth} height={costume.renderHeight} filter={'url(#'+id+'-face-alpha)'}/></mask></defs>
   <defs><clipPath id={id+'-hood-face'}><rect x={fit!.clipX} y={fit!.clipY} width={fit!.clipWidth} height={fit!.clipHeight}/></clipPath></defs>
   <g mask={'url(#'+id+'-face-window)'}><g data-costume-face-fit={a.shape} transform={`translate(128 122) scale(${fit!.scale}) translate(${-fit!.centerX} ${-fit!.centerY})`}><g clipPath={'url(#'+id+'-hood-face)'}>

    {identity}
   </g></g>
    {a.facewear&&<rect className="puppet-hood-lining" x={128-costume.faceWidth/2-1} y={122-costume.faceHeight/2-1} width={costume.faceWidth+2} height={costume.faceHeight+2} fill={'url(#'+id+'-hood-lining)'}/>}
    <CosmeticArt id={a.facewear} shape={a.shape} body={frame.body} costumeFace={costume}/>
   </g>
   </>}
   {costume.id>=162?<CollectionCostumeSprite costume={costume} id={id}/>:<image className="puppet-costume" data-costume={costume.id} data-integrated-facewear={costume.integratedFacewear} href={costume.url} x={costume.x} y={costume.y} width={costume.renderWidth} height={costume.renderHeight}/>}
   <CollectionEffects costume={costume} id={id} expression={expression}/>
   {ultimate&&<>
    <defs>
     <mask id={id+'-costume-surface'} maskUnits="userSpaceOnUse" x={costume.x} y={costume.y} width={costume.renderWidth} height={costume.renderHeight} style={{maskType:'alpha'}}><image href={costume.url} x={costume.x} y={costume.y} width={costume.renderWidth} height={costume.renderHeight}/></mask>
     <filter id={id+'-rune-glow'} x="-100%" y="-100%" width="300%" height="300%"><feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="#58fff0" floodOpacity=".95"/></filter>
     <linearGradient id={id+'-costume-sheen'} x1="0" y1="0" x2="1" y2=".3"><stop offset="0" stopColor="#fff" stopOpacity="0"/><stop offset=".39" stopColor="#fff" stopOpacity="0"/><stop offset=".47" stopColor={a.costume===90?'#ffe8a5':a.costume===91?'#d6c9ff':'#bfffee'} stopOpacity=".3"/><stop offset=".5" stopColor="#fff9e9" stopOpacity=".75"/><stop offset=".53" stopColor="#fff" stopOpacity=".15"/><stop offset=".61" stopColor="#fff" stopOpacity="0"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></linearGradient>
    </defs>
    <g className="ultimate-surface-effects" data-ultimate-layer="surface" mask={'url(#'+id+'-costume-surface)'} aria-hidden="true">
     {a.costume!==93&&<rect className="ultimate-sheen" x={costume.x} y={costume.y} width={costume.renderWidth} height={costume.renderHeight} fill={'url(#'+id+'-costume-sheen)'}/>}
     {(a.costume===93?[[.5,.19],[.5,.67],[.4,.69],[.6,.69],[.5,.9]]:[[.31,.24],[.68,.26],[.23,.61],[.77,.64],[.36,.8],[.62,.85]]).map(([px,py],i)=>{const x=costume.x+(costume.bounds.x+costume.bounds.width*px)*costume.scale,y=costume.y+(costume.bounds.y+costume.bounds.height*py)*costume.scale;return <path key={i} className="ultimate-glint" style={{animationDelay:`${-i*.73}s`}} d={`M${x} ${y-7}q1 6 7 7q-6 1-7 7q-1-6-7-7q6-1 7-7Z`} fill={a.costume===90?'#fff0b3':a.costume===91?'#e5d9ff':'#dbfff4'} opacity=".3"/>;})}
     {a.costume===93&&[[.52,.08],[.39,.14],[.68,.13],[.26,.31],[.74,.31],[.28,.71],[.75,.73],[.34,.82],[.52,.84],[.65,.92],[.23,.9],[.81,.85]].map(([px,py],i)=>{const x=costume.x+(costume.bounds.x+costume.bounds.width*px)*costume.scale,y=costume.y+(costume.bounds.y+costume.bounds.height*py)*costume.scale;const sigils=['M0-10V10M0-9L7-3 0 3M-6 0L0 6','M-6-8L0-11 6-8 0-4ZM0-4V10M-5 3L0 7 5 3','M-6-8V8M6-8V8M-6-4L6 3M-6 3L6-4','M0-10L7 0 0 10-7 0ZM0-4V4M-3 0H3'];return <path key={'rune-'+i} className="foxmage-rune" data-rune={i} transform={`translate(${x} ${y}) rotate(${(i%3-1)*12}) scale(1.2)`} filter={'url(#'+id+'-rune-glow)'} style={{animationDelay:`${-i*.61}s`}} d={sigils[i%sigils.length]} fill="none" stroke={i%2?'#fff1b8':'#d8fff9'} strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" opacity=".9"/>;})}
    </g>
   </>}

  </g>:identity}
  <CosmeticArt id={a.adornment} shape={a.shape} body={frame.body} offsetY={adornmentOffset} costume={costume}/>
 </svg>;
}
