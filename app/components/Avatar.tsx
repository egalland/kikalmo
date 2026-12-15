'use client';
import {collectionAccessoryBounds,collectionRearHeadwear} from './CollectionArt';
import {BeardInfill,CostumeMoustache} from './CostumeBeard';
import UltimateSprite,{UltimateEffects} from './UltimateSprite';
import BadgeCostumeEffects,{badgeCostumeSheet} from './BadgeCostumeEffects';
import {spriteUrls,ultimateSpritePose,ULTIMATE_SPRITE_IDS} from '../../lib/ultimate-sprites';
import {uniformAvatarStage} from '../../lib/avatar-sizing';
import hairstyles from '../../lib/hair-assets.json';
import CosmeticArt,{cosmeticHeadBounds} from './CosmeticArt';
import {COSMETICS} from '../../lib/cosmetics';
import {costumeAsset,costumePlacement,costumeIdentityFit,costumeFeaturesTransform} from '../../lib/costumes';
import {facewearPlacement} from '../../lib/facewear';
import {useEffect,useId,useRef,useState,useSyncExternalStore,type Ref} from 'react';
import {cleanAvatar,PREMIUM_FACE_FORMS,type Avatar as AvatarData} from '../../lib/profile';
import {feltColor,puppetPose,EXPRESSION_LABELS} from '../../lib/puppet';
import {puppetPlacement} from '../../lib/puppet-registration';
import {morphology,outfitPlacement,accessoryTarget,premiumHairPlacement,PUPPET_STAGE} from '../../lib/puppet-morphology';

const zero=()=>0;
const noSubscribe=()=>()=>{};
function animationClock(fps:number){
 const listeners=new Set<()=>void>();
 let time=0,origin=0,slot=0,request=0,motion:MediaQueryList;
 const interval=1000/fps;
 function tick(now:number){
  // Quantize against one origin. A rounded 16.66 ms rAF interval
  // must not cause alternating dropped and duplicate exposures.
  const next=Math.floor((now-origin+.5)/interval);
  if(next>slot){
   slot=next;
   time=now;
   listeners.forEach(f=>f());
  }
  request=requestAnimationFrame(tick);
 }
 function update(){
  cancelAnimationFrame(request);
  if(motion.matches||document.hidden){time=0;listeners.forEach(f=>f());}
  else{
   time=origin=performance.now();
   slot=0;
   request=requestAnimationFrame(tick);
  }
 }
 function subscribe(listener:()=>void){
  listeners.add(listener);
  if(listeners.size===1){
   motion=window.matchMedia('(prefers-reduced-motion: reduce)');
   document.addEventListener('visibilitychange',update);
   motion.addEventListener('change',update);
   update();
  }
  return ()=>{
   listeners.delete(listener);
   if(!listeners.size){
    time=0;
    cancelAnimationFrame(request);
    document.removeEventListener('visibilitychange',update);
    motion.removeEventListener('change',update);
   }
  };
 }
 return {subscribe,read:()=>time};
}
// Keep ordinary portraits at their existing cadence even when a skin is moving.
const portraits=animationClock(10),ultimates=animationClock(30),volcanic=animationClock(60);
const decoded=new Map<string,Promise<void>>();
function preload(url:string){
 const cached=decoded.get(url);
 if(cached)return cached;
 const image=new Image();
 image.src=url;
 const loading=image.decode().catch(error=>{decoded.delete(url);throw error;});
 decoded.set(url,loading);
 return loading;
}
// The face mask always needs the still costume, even when effects are disabled.
function useCostumeImages(costumeId:number|undefined,url:string|undefined,animate:boolean){
 const [still,setStill]=useState<string>(),[sheets,setSheets]=useState<number>();
 useEffect(()=>{
  if(!url)return;
  let active=true;
  preload(url).then(()=>{if(active)setStill(url);}).catch(()=>{/* Leave the face hidden. */});
  return ()=>{active=false;};
 },[url]);
 useEffect(()=>{
  if(!costumeId||!animate)return;
  let active=true;
  const badgeSheet=badgeCostumeSheet(costumeId);
  Promise.all((badgeSheet?[badgeSheet]:spriteUrls(costumeId)).map(preload)).then(()=>{if(active)setSheets(costumeId);})
   .catch(()=>{/* Keep the still costume on network errors. */});
  return ()=>{active=false;};
 },[costumeId,animate]);
 const showFace=!url||still===url;
 return {ready:showFace&&!!costumeId&&sheets===costumeId,showFace};
}
function instanceSeed(id:string){
 let seed=2166136261;
 for(let i=0;i<id.length;i++)seed=Math.imul(seed^id.charCodeAt(i),16777619);
 return seed>>>0;
}
export default function Avatar({value,className='',label,animated=true,effectsMotion=animated,previewAnimation=false,emotion,sizing='uniform'}:{value?:AvatarData;className?:string;label?:string;animated?:boolean;effectsMotion?:boolean;previewAnimation?:boolean;emotion?:string;sizing?:'uniform'|'standard'}){
 const a=cleanAvatar(value),id=useId(),root=useRef<SVGSVGElement>(null),[visible,setVisible]=useState(false),ultimate=!!a.costume&&ULTIMATE_SPRITE_IDS.includes(a.costume);
 const animatedCostume=a.costume===248||ultimate||!!badgeCostumeSheet(a.costume);
 useEffect(()=>{
  if(!animatedCostume||!root.current||typeof IntersectionObserver==='undefined')return;
  const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));
  observer.observe(root.current);
  return()=>{observer.disconnect();setVisible(false);};
 },[animatedCostume]);
 const clock=animatedCostume&&effectsMotion?(a.costume===165?volcanic:ultimates):portraits;
 const moving=(!animatedCostume||visible||typeof IntersectionObserver==='undefined')&&(animated||effectsMotion&&animatedCostume);
 const tick=useSyncExternalStore(moving?clock.subscribe:noSubscribe,moving?clock.read:zero,zero);
 const seed=Array.from(id).reduce((sum,c)=>sum+c.charCodeAt(0),a.shape*11+a.hair*7),expression=emotion||'idle';
 const asset=animatedCostume?costumeAsset(a.costume,a.facewear):undefined;
 const images=useCostumeImages(asset?.id,asset?.url,effectsMotion&&moving&&tick>0);
 const play=effectsMotion&&moving&&tick>0&&(!animatedCostume||images.ready);
 const motionExpression=previewAnimation?'preview':expression;
 // Start the first gesture only once it can actually be drawn.
 const key=animatedCostume&&play?a.costume+'-'+motionExpression:'';
 const [gesture,setGesture]=useState({key,start:tick});
 if(gesture.key!==key)setGesture({key,start:tick});
 const motionTime=key&&gesture.key===key?Math.max(0,tick-gesture.start):0;
 const frame=puppetPose(a.premiumEyes===36?0:a.premiumEyes===37?2:a.premiumEyes===38?1:a.eyes,a.mouth,expression,tick,seed,animated&&tick>0);
 return <PuppetArt value={a} frame={frame} id={id} className={className} label={label} expression={motionExpression} effectsMotion={play} showFace={images.showFace} motionTime={motionTime} motionSeed={Math.floor(gesture.start*13)} sizing={sizing} rootRef={root}/>;
}
export function PuppetArt({value,frame:pose,id,className='',label,expression='idle',effectsMotion=false,showFace=true,motionTime=0,motionSeed=0,sizing='standard',rootRef}:{value:AvatarData;frame:ReturnType<typeof puppetPose>;id:string;className?:string;label?:string;expression?:string;effectsMotion?:boolean;showFace?:boolean;motionTime?:number;motionSeed?:number;sizing?:'uniform'|'standard';rootRef?:Ref<SVGSVGElement>}){
 const a=cleanAvatar(value),ultimate=!!a.costume&&ULTIMATE_SPRITE_IDS.includes(a.costume);
 const badgeSheet=badgeCostumeSheet(a.costume);
 // The costume has its own animated poses. Keep the head and attached
 // accessories registered to the same body while the eyes and mouth react.
 const frame=ultimate||badgeSheet?{...pose,body:0}:pose;
 const presetFilter=feltColor(a.color),color=presetFilter==='none'?'url(#'+id+'-yarn-tint)':presetFilter,m=morphology(a.shape,frame.body),outfit=outfitPlacement(a.shape,frame.body),costume=costumePlacement(a.costume,a.facewear);
 const sprite=ultimate&&effectsMotion?ultimateSpritePose(costume,motionTime,expression,effectsMotion,instanceSeed(id)^motionSeed):undefined;
 const stage=costume?(ultimate?{x:costume.stage.x-24,y:costume.stage.y-24,width:costume.stage.width+48,height:costume.stage.height+48}:costume.stage):(a.headwear||a.adornment||a.premiumHair)?{...PUPPET_STAGE,y:-128,height:464}:a.hair===7?{...PUPPET_STAGE,y:-128,height:464}:PUPPET_STAGE;
 // Keep tint filters inside the cropped SVG viewport so adjacent atlas frames stay hidden.
 // Keep atlas coordinates intact while fetching only this character's animation strip.
 const art=(name:string,file:string,col:number,row:number,columns:number,rows:number,x=0,y=0,scaleX=1,scaleY=1,tint=false)=>{
  const strip=file==='heads'?{file:`heads-${row}`,x:0,y:row*256,width:768,height:256}:file==='hair'?{file:`hair-${col}-${Math.floor(row/3)}`,x:col*256,y:Math.floor(row/3)*768,width:256,height:768}:file==='outfits'?{file:`outfits-${col}`,x:col*256,y:0,width:256,height:256}:null;
  return <svg key={name} className={'puppet-layer puppet-'+name} aria-hidden="true" x={x} y={y} width={256*scaleX} height={256*scaleY} viewBox={`${col*256} ${row*256} 256 256`} overflow="hidden" preserveAspectRatio="none"><image style={tint?{filter:color}:undefined} href={strip?'/puppets/strips-v1/'+strip.file+'.webp':'/puppets/v2/'+file+'.webp'} x={strip?.x||0} y={strip?.y||0} width={strip?.width||columns*256} height={strip?.height||rows*256}/></svg>;
 };
 const face=(name:string,col:number,row:number)=>{const {x,y,scaleX,scaleY,crop}=puppetPlacement(name,col,row,a.shape,frame);return <svg key={name} className={'puppet-layer puppet-'+name} aria-hidden="true" x={x+crop.x*scaleX} y={y+crop.y*scaleY} width={crop.width*scaleX} height={crop.height*scaleY} viewBox={`${col*256+crop.x} ${row*256+crop.y} ${crop.width} ${crop.height}`} overflow="hidden" preserveAspectRatio="none"><image style={{filter:color}} href={'/puppets/'+name+'.webp?v=5'} width="1024" height="1536"/></svg>;};
 const accessory=()=>{const p=puppetPlacement('accessory',a.accessory,1,a.shape,frame),t=accessoryTarget(a.accessory,a.shape,frame.body);
  if(a.accessory===4){const diameter=21,spread=Math.max(30,Math.min(42,m.cheek.width*.29)),half=p.crop.width/2;return <g className="puppet-layer puppet-accessory" data-default-accessory="4" opacity=".65">{[-1,1].map((side,i)=><svg key={side} x={128+side*spread-diameter/2} y={t.y-diameter/2} width={diameter} height={diameter} viewBox={`${a.accessory*256+p.crop.x+i*half} ${256+p.crop.y} ${half} ${p.crop.height}`} preserveAspectRatio="xMidYMid meet" overflow="hidden"><image href="/puppets/parts.webp?v=5" width="1792" height="768"/></svg>)}</g>;}
  const scale=Math.min(t.width/(p.crop.width-4),t.height/(p.crop.height-4));return <svg className="puppet-layer puppet-accessory" data-default-accessory={a.accessory} aria-hidden="true" x={t.x-p.crop.width*scale/2} y={t.y-p.crop.height*scale/2} width={p.crop.width*scale} height={p.crop.height*scale} viewBox={`${a.accessory*256+p.crop.x} ${256+p.crop.y} ${p.crop.width} ${p.crop.height}`} preserveAspectRatio="xMidYMid meet" overflow="hidden"><image href="/puppets/parts.webp?v=5" width="1792" height="768"/></svg>;};
 const premiumFace=a.premiumFace?PREMIUM_FACE_FORMS[a.premiumFace]:undefined;
 const fit=costumeIdentityFit(costume,m,premiumFace);
 const collectionRear=collectionRearHeadwear(a.headwear);
 const crown=[17,18,64,210,226].includes(a.headwear||0);
 const headphones=[11,12].includes(a.headwear||0);
 const rear=[9,10,61].includes(a.headwear||0),cap=[1,2,3,4,5,6,7,8,17,18,21,22,42,45,58,59,60,62,63,64,65,210,222,226].includes(a.headwear||0);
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
  {crown&&!collectionRear&&<CosmeticArt id={a.headwear} shape={a.shape} body={frame.body} faceForm={premiumFace} layer="rear"/>}
  {headphones&&<CosmeticArt id={a.headwear} shape={a.shape} body={frame.body} layer="rear" faceForm={premiumFace}/>}
  {rear&&<CosmeticArt id={a.headwear} shape={a.shape} body={frame.body} faceForm={premiumFace}/>}
  <g data-premium-face={a.premiumFace} transform={headTransform}>
  {art('body','heads',frame.body,a.shape,3,6,0,0,1,1,true)}
  {a.fabric&&<g className="puppet-fabric" data-fabric={a.fabric} mask={'url(#'+id+'-fabric-face)'}><rect x="0" y="0" width="256" height="256" fill={COSMETICS.find(c=>c.id===a.fabric)?.color||'#51406e'} opacity=".45"/><rect x="0" y="0" width="256" height="256" fill={'url(#'+id+'-fabric-knit)'} opacity=".65"/></g>}
  <g className="puppet-facial-features" transform={featuresTransform} visibility={a.facewear?'hidden':undefined}>
  {a.accessory===4&&accessory()}
  <g filter={a.premiumEyes?'url(#'+id+'-iris)':undefined}>{face('eyes',frame.eyes,frame.eyesRow)}</g>{face('mouth',frame.mouth,frame.mouthRow)}
  {[1,2,5].includes(a.accessory)&&accessory()}
  {costume&&!a.facewear&&a.accessory!==5&&<CostumeMoustache costume={costume} id={id}/>}
  {a.nose>0&&art('nose','noses',a.nose-1,0,6,1)}
  </g>
  <g data-hair-under-headwear={cap?(shortHairUnderCap?'covered':'lengths'):undefined} clipPath={cap&&!shortHairUnderCap?'url(#'+id+'-hat-hair)':undefined}>{!shortHairUnderCap&&hair()}</g>
  </g>
  {!costume&&<CosmeticArt id={a.facewear} shape={a.shape} body={frame.body} faceForm={premiumFace}/>}
  <g>
  {headphones&&<CosmeticArt id={a.headwear} shape={a.shape} body={frame.body} layer="front" faceForm={premiumFace}/>}
  {!rear&&!headphones&&<CosmeticArt id={a.headwear} shape={a.shape} body={frame.body} faceForm={premiumFace} layer={collectionRear||crown?'front':'all'}/>}
  <g transform={headTransform}>{a.accessory===3&&accessory()}</g>
  </g>
 </g>;
 const adornmentOffset=costume&&a.adornment&&[13,14,15,16,43,44,46,66,67,68,69,70,71].includes(a.adornment)?([15,16,43,69].includes(a.adornment)?122+costume.faceHeight/2+28-(m.chin+18):costume.y+(costume.bounds.y+costume.bounds.height*.79)*costume.scale-(m.chin+61)):0;
 const maskBounds=!costume?facewearPlacement(a.facewear,a.shape,frame.body,undefined,premiumFace):undefined;
 const headBounds=!costume?cosmeticHeadBounds(a.headwear,a.shape,frame.body,premiumFace):undefined;
 const adornmentBounds=collectionAccessoryBounds(a.adornment,a.shape,frame.body,undefined,costume);
 const viewport=sizing==='uniform'?uniformAvatarStage(a,costume,adornmentOffset,maskBounds,headBounds,adornmentBounds):stage;
 return <svg ref={rootRef} xmlns="http://www.w3.org/2000/svg" viewBox={`${viewport.x} ${viewport.y} ${viewport.width} ${viewport.height}`} data-sizing={sizing} width="256" height="256" preserveAspectRatio="xMidYMid meet" className={'cartoon-avatar felt-avatar '+className} role={label?'img':undefined} aria-label={label?(label+(EXPRESSION_LABELS[expression]?' — '+EXPRESSION_LABELS[expression]:'')):undefined} aria-hidden={label?undefined:true} data-puppet="felt" data-expression={expression} data-frames={`${frame.body},${frame.eyes},${frame.mouth}`} data-nose={a.nose} data-costume-slot={a.costume} data-premium-eyes={a.premiumEyes} data-ultimate={ultimate?a.costume:undefined} data-effects-motion={effectsMotion}>
  <defs>
   {presetFilter==='none'&&<filter id={id+'-yarn-tint'} colorInterpolationFilters="sRGB">
    <feColorMatrix type="saturate" values="0"/><feComponentTransfer>{[1,3,5].map((offset,i)=>{
     const Channel=(['feFuncR','feFuncG','feFuncB'] as const)[i];
     const component=parseInt(a.color.slice(offset,offset+2),16)/255;
     return <Channel key={Channel} type="table" tableValues={`0 ${component*.68} ${component} ${component+(1-component)*.28}`}/>;
    })}</feComponentTransfer>
   </filter>}
   {a.fabric&&<><mask id={id+'-fabric-face'} maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256" style={{maskType:'alpha'}}>{art('fabric-mask','heads',frame.body,a.shape,3,6)}</mask><pattern id={id+'-fabric-knit'} width="44" height="44" patternUnits="userSpaceOnUse"><path d="M0 10l4 3 4-3m14 22l4 3 4-3" fill="none" stroke={a.fabric>=74?'#fff3da':a.fabric===48?'#f8cf80':'#c3b0d4'} strokeWidth="1.1"/><image href={a.fabric>=74?(['candycane','star','candycane','snowflake','gift','snowflake'][a.fabric-74]==='star'?'/puppets/accessories-v2/star.webp':'/puppets/christmas/'+['candycane','star','candycane','snowflake','gift','snowflake'][a.fabric-74]+'.webp'):a.fabric===48?'/puppets/accessories-v2/pumpkinpin.webp':'/puppets/accessories-v2/star.webp'} x="17" y="4" width="14" height="14"/></pattern></>}
   {cap&&!shortHairUnderCap&&<clipPath id={id+'-hat-hair'}><path d={`M-32 ${m.forehead+46} Q128 ${m.forehead+26} 288 ${m.forehead+46} V360 H-32Z`}/></clipPath>}
   {a.premiumEyes&&<filter id={id+'-iris'} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={`${1-iris[0]} 0 0 0 ${iris[0]} 0 ${1-iris[1]} 0 0 ${iris[1]} 0 0 ${1-iris[2]} 0 ${iris[2]} 0 0 0 1 0`}/></filter>}
  </defs>
  <g data-ultimate-anchor={ultimate?costume?.id:undefined}>
  {costume?<g className={ultimate?"ultimate-costume-frames":undefined}>
   {sprite&&<UltimateEffects id={id} costume={costume} pose={sprite} behind/>}
   {showFace&&!costume.integratedFacewear&&<>
   <defs><radialGradient id={id+'-hood-lining'} cx="50%" cy="58%" r="65%"><stop offset="0" stopColor="#49352a"/><stop offset=".65" stopColor="#30231c"/><stop offset="1" stopColor="#100d0b"/></radialGradient><filter id={id+'-face-alpha'} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1 1"/></filter>
    <mask id={id+'-face-window'} maskUnits="userSpaceOnUse" x={128-costume.faceWidth/2-1} y={122-costume.faceHeight/2-1} width={costume.faceWidth+2} height={costume.faceHeight+2} style={{maskType:'alpha'}}><UltimateSprite costume={costume} filter={'url(#'+id+'-face-alpha)'} mask/></mask></defs>
   <defs><clipPath id={id+'-hood-face'}><rect x={fit!.clipX} y={fit!.clipY} width={fit!.clipWidth} height={fit!.clipHeight}/></clipPath></defs>
   <g mask={'url(#'+id+'-face-window)'}><g data-costume-face-fit={a.shape} transform={`translate(128 122) scale(${fit!.scale}) translate(${-fit!.centerX} ${-fit!.centerY})`}><g clipPath={'url(#'+id+'-hood-face)'}>

    {identity}
   </g></g>
    {a.facewear&&<rect className="puppet-hood-lining" x={128-costume.faceWidth/2-1} y={122-costume.faceHeight/2-1} width={costume.faceWidth+2} height={costume.faceHeight+2} fill={'url(#'+id+'-hood-lining)'}/>}
    <CosmeticArt id={a.facewear} shape={a.shape} body={frame.body} costumeFace={costume}/>
   </g>
   </>}
   <UltimateSprite costume={costume}/>
   {costume.id===248&&effectsMotion&&<g className="imperial-jewels" aria-hidden="true" pointerEvents="none"
    transform={'translate('+costume.x+' '+costume.y+') scale('+costume.scale+')'}>
    {[[612,163,1],[816,881,.8],[458,201,.72],[606,925,1.14],[792,197,.8],[425,880,.7],[626,62,.7],[923,936,.65],[316,933,.7]].map(([x,y,size],i)=>
     <g key={i} transform={'translate('+x+' '+y+') scale('+size+')'}>
      <g className="imperial-glint" style={{animationDelay:-i*.71+'s'}}>
       <circle r="35" fill="#fff3ac" opacity=".3"/>
       <path fill="#fffdef" d="M0 -63 Q4 -7 45 0 Q4 7 0 63 Q-4 7 -45 0 Q-4 -7 0 -63Z"/>
       <path fill="#fff7c0" d="M-23 -23 L0 -5 23 -23 5 0 23 23 0 5 -23 23 -5 0Z"/>
      </g>
     </g>)}
   </g>}
   <BeardInfill costume={costume} id={id}/>
   {sprite&&<UltimateEffects id={id} costume={costume} pose={sprite}/>}
   {badgeSheet&&effectsMotion&&<BadgeCostumeEffects costume={costume} id={id}
    time={motionTime} seed={instanceSeed(id)^motionSeed}/>}

  </g>:identity}
  <CosmeticArt id={a.adornment} shape={a.shape} body={frame.body} offsetY={adornmentOffset} costume={costume}/>
  </g>
 </svg>;
}
