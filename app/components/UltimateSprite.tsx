import type {UltimateSpritePose} from '../../lib/ultimate-sprites';
type Costume={id:number;url:string;integratedFacewear?:number;x:number;y:number;renderWidth:number;renderHeight:number};
/** One complete rendered pose per cell. No cropped body parts or geometry animation. */
export default function UltimateSprite({costume:c,pose,filter,mask=false}:{costume:Costume;pose:UltimateSpritePose;filter?:string;mask?:boolean}){
 if(!pose)return <image className={mask?undefined:'puppet-costume'} data-costume={mask?undefined:c.id} data-integrated-facewear={mask?undefined:c.integratedFacewear} href={c.url} x={c.x} y={c.y} width={c.renderWidth} height={c.renderHeight} filter={filter}/>;
 const {atlas,frame,column,row,x,y,width,height}=pose;
 return <svg className={mask?'ultimate-sprite-mask':'puppet-costume ultimate-sprite'} data-costume={mask?undefined:c.id} data-integrated-facewear={mask?undefined:c.integratedFacewear} data-sprite-frame={frame} data-sprite-loop={atlas.mode} x={x} y={y} width={width} height={height} viewBox={`${column*atlas.frameWidth} ${row*atlas.frameHeight} ${atlas.frameWidth} ${atlas.frameHeight}`} overflow="hidden" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><image href={atlas.url} width={atlas.width} height={atlas.height} filter={filter}/></svg>;
}

const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const envelope=(v:number)=>Math.sin(Math.PI*clamp(v));
const star='/puppets/accessories-v2/star.webp';

const turn=2*Math.PI;
const glint='M0-12Q1-2 9 0Q1 2 0 12Q-1 2-9 0Q-1-2 0-12Z';

/** Small accents in the complete pose's 384px coordinates. Keep the face aperture clear. */
function CostumeAccents({id,time,progress}:{id:number;time:number;progress?:number}){
 const pulse=progress===undefined?0:envelope(progress);
 switch(id){
  case 90:
   return <>{[0,1,2,3,4,5].map(i=>{
    const t=(time/2300+i/6)%1;
    const side=i%2?1:-1;
    const x=192+side*(108+42*t+12*Math.sin(turn*t+i));
    const y=272-t*(125+20*(i%3));
    return <g key={i} opacity={envelope(t)} transform={`translate(${x} ${y}) rotate(${side*(24-48*t)}) scale(${.7+envelope(t)*.45+pulse*.2})`}>
     <path d="M0 7Q-9 3-1-13Q-2-6 3-2Q7 5 0 7Z" fill="#f58030" stroke="#b94824" strokeWidth="1.1"/>
     <path d="M0 6Q-4 2 0-4Q4 3 0 6Z" fill="#fff1a2"/>
    </g>;
   })}</>;
  case 91:{
   const t=time/4200*turn;
   // Follow the arc of the embroidered stars between the horns.
   return <>{[0,1,2,3].map(i=>{
    const angle=t-i*.16;
    const x=192+127*Math.sin(angle),y=69+23*Math.cos(angle);
    return <path key={i} d={glint} fill={i===0?'#fff5ca':'#bde7ff'} stroke="#684eab" strokeWidth="1.3"
     opacity={1-i*.22} transform={`translate(${x} ${y}) rotate(${angle*2*180/Math.PI}) scale(${1.25-i*.22+pulse*.25})`}/>;
   })}</>;
  }
  case 92:{
   const phase=time/3200*turn;
   return <>{[-1,1].map(side=>{
    const wave=Math.sin(phase+side*.8);
    const ribbon=`M0 0Q22 ${-22+12*wave} 49 -14T105 ${-4-14*wave}`;
    return <g key={side} transform={`translate(${192+side*52} 294) scale(${side} 1)`} fill="none" strokeLinecap="round">
     <path d={ribbon} stroke="#5bdfce" strokeWidth="9" opacity={.25+.2*pulse}/>
     <path d={ribbon} stroke="#dcfff2" strokeWidth="3" pathLength="100" strokeDasharray="17 5 3 5 3 67" strokeDashoffset={-100*(time%2500)/2500}/>
     <path d={glint} transform={`translate(97 ${-3-14*wave})`} fill="#bbffde" stroke="#339c9c" opacity={.7+.3*wave}/>
    </g>;
   })}</>;
  }
  case 93:
   return <>{[0,1,2].map(i=>{
    const t=(time/2900+i/3)%1;
    const x=78+24*Math.sin(turn*t),y=266-182*t;
    return <g key={i} transform={`translate(${x} ${y}) rotate(${t*150})`} opacity={envelope(t)}>
     <circle r={11+4*pulse} stroke="#119787" strokeWidth="2.5" strokeDasharray="8 6" fill="#78f0d6" fillOpacity=".27"/>
     <path d={glint} fill="#fff3ab" stroke="#997031" strokeWidth="1.5"/>
    </g>;
   })}</>;
  case 162:{
   const beat=(time%1000)/1000;
   const tick=Math.floor(time/1000)+clamp(beat*7);
   return <g transform={`translate(191 ${progress===undefined?71:60})`}>
    <circle r={18+21*beat} fill="none" stroke="#ffe09c" strokeWidth="2.5" strokeDasharray="3 4" opacity={.8*(1-beat)}/>
    <path transform={`rotate(${tick*30})`} d="M0 4V-14" stroke="#953719" strokeWidth="2.6" strokeLinecap="round"/>
    <circle r="3" fill="#ffe390" stroke="#8a4a2e"/>
   </g>;
  }
  case 163:
   return <>{[0,1,2,3].map(i=>{
    const t=(time/3500+i/4)%1;
    const side=i%2?1:-1;
    const x=192+side*(123+13*Math.sin(turn*t+i)),y=244-177*t;
    return <g key={i} transform={`translate(${x} ${y}) scale(${.6+t*.55+pulse*.2})`} opacity={envelope(t)}>
     <circle r="10" fill="#6bdedc" fillOpacity=".28" stroke="#4099ac" strokeWidth="2"/>
     <path d="M-6-2Q-5-6-1-6" fill="none" stroke="#e3ffff" strokeWidth="3.5" strokeLinecap="round"/>
    </g>;
   })}</>;
  case 164:
   return <>{[-1,1].map(side=>{
    const t=(time/2300+(side===1 ? .5 : 0))%1;
    const x=192+side*(99+42*t),y=256-84*Math.sin(Math.PI*t);
    return <g key={side} transform={`translate(${x} ${y}) rotate(${side*(t*180-20)})`} opacity={envelope(t)}>
     <path d="M0-16L10 0L0 16L-10 0Z" fill={side===1?'#922848':'#ffdea1'} stroke="#aa6925" strokeWidth="2"/>
     <path d="M0-10L6 0L0 10L-6 0Z" fill="none" stroke={side===1?'#ffdea1':'#922848'} strokeWidth="2" strokeDasharray="3 2"/>
    </g>;
   })}</>;
  default:return null;
 }
}

function ease(p:number,start:number,end:number){
 const t=clamp((p-start)/(end-start));
 return t*t*(3-2*t);
}
const sides=[-1,1];

// Each wing traces one half of the same constellation. The two strokes
// meet at the forehead jewel just as the two wings reach full extension.
const constellation=[[152,220],[155,152],[119,113],[132,76],[83,38],[46,61],[0,80]];
function StarCrown({p}:{p:number}){
 const lit=ease(p,.09,.17)*(1-ease(p,.65,.91));
 const burst=envelope((p-.49)/.34);
 return <g transform="translate(192 0)" opacity={lit}>
  {sides.map(side=><g key={side} transform={`scale(${side} 1)`}>
   {constellation.slice(1).map(([x,y],i)=>{
    const [fromX,fromY]=constellation[i];
    const t=clamp((p-.11)/.46*6-i);
    if(!t)return null;
    const cx=fromX+(x-fromX)*t,cy=fromY+(y-fromY)*t;
    return <g key={i}>
     <path d={`M${fromX} ${fromY}L${cx} ${cy}`} fill="none" stroke="#9d87d8" strokeWidth="3.5" strokeLinecap="round"/>
     <path d={`M${fromX} ${fromY}L${cx} ${cy}`} fill="none" stroke="#fff2d0" strokeWidth="1.5"/>
     <path d={glint} transform={`translate(${fromX} ${fromY}) scale(${.72+.45*envelope(t)})`} stroke="#8061b3" fill="#ffecaf" strokeWidth="1.5"/>
    </g>;
   })}
  </g>)}
  <g transform={`translate(0 80) scale(${burst})`}>
   <circle r="30" fill="#e6a8ff" opacity=".35"/>
   <path d={glint} fill="#fff8da" stroke="#ffd889" transform="scale(2.3)"/>
  </g>
 </g>;
}

// The curtains pass behind the cape. Their folds drift at different rates
// while the lower hem rises from the shoulder jewels and then recedes.
function AuroraCurtain({p}:{p:number}){
 const rise=ease(p,.1,.56)*(1-ease(p,.64,.96));
 if(!rise)return null;
 return <g opacity={rise}>{sides.map(side=>
  <g key={side} transform={`translate(192 0) scale(${side} 1)`}>
   {['#6965b8','#35bfb7','#a7fadc'].map((color,i)=>{
    const wave=Math.sin(turn*(1.45*p-.13*i)+side*.7);
    const top=160-rise*(99+wave*22)+i*15;
    const curve=`M56 256C94 ${top+9} 110 ${top+137} 134 ${top+80} S165 ${top+47} 177 ${top+37}`;
    return <g key={color}>
     <path d={`${curve} Q155 ${top-24} 118 ${top+4}T56 256Z`} fill={color} opacity=".24"/>
     <path d={curve} stroke={color} strokeWidth={5-i} strokeLinecap="round" fill="none"/>
     {i===1&&Array.from({length:12},(_,j)=>{
      const x=99+j*6.3,light=1+Math.sin(j*.55+turn*p*2+side);
      const y=top+99+29*Math.cos(j*.33)-j*3;
      return <path key={j} d={`M${x} ${y}l${3*wave} ${-30-30*light}`} stroke="#a5ffe4" strokeWidth={3+light} strokeLinecap="round" opacity={.14+.16*light}/>;
     })}
    </g>;
   })}
  </g>)}</g>;
}

function CrownJewels({p}:{p:number}){
 return <>{[[191,260,.07],[108,249,.19],[274,249,.19],[132,73,.34],[252,73,.34],[191,58,.46]].map(([x,y,start])=>{
  const light=envelope((p-start)/.37);
  if(light<.01)return null;
  return <g key={x+'-'+y} transform={`translate(${x} ${y}) scale(${light})`}>
   <circle r="22" fill="#a6fff2" opacity=".42"/>
   <path d={glint} transform={`rotate(${85*light}) scale(1.65)`} fill="#effff2" stroke="#51bdac" strokeWidth="1"/>
  </g>;
 })}</>;
}

// Draw an illuminated seal from the book, then let the lantern pull its
// light upward. The circle stays outside both the plain and masked hoods.
function GrimoireSpell({p}:{p:number}){
 const cast=ease(p,.08,.42),release=ease(p,.58,.9);
 const x=228+77*cast-19*release,y=297-84*cast-83*release;
 const radius=(.2+.8*cast)*(1-.6*release);
 const shine=envelope((p-.4)/.38);
 return <g opacity={ease(p,.07,.18)*(1-ease(p,.69,.93))}>
  <path d={`M228 297 Q${275+18*cast} 292 ${x} ${y}`} fill="none" stroke="#ffda79" strokeWidth="3" strokeDasharray="9 5" strokeDashoffset={-p*100}/>
  <g transform={`translate(${x} ${y}) scale(${radius}) rotate(${180*cast+120*release})`}>
   <circle r="40" fill="#1a766e" fillOpacity=".38" stroke="#ffdb84" strokeWidth="3"/>
   <circle r="34" stroke="#abfff0" fill="none" strokeWidth="3.5" strokeDasharray="10 5 2 5"/>
   <path d="M-21-20L-6-10H6L21-20L16 6L0 24L-16 6ZM-16 6L0 10L16 6" stroke="#ffedba" strokeWidth="2.5" fill="#0c625b" strokeLinejoin="round"/>
   <path d={glint} fill="#ffedb3" transform={`scale(${.65+.6*shine})`}/>
  </g>
 </g>;
}

function ClockSong({progress:p,variation}:{progress:number;variation:number}){
 return <>
  {sides.map((side,i)=>{
   const t=clamp((p-.31-i*.21)/.28);
   if(t<=0||t>=1)return null;
   return <g key={side} transform={`translate(${191+side*131} 183) scale(${side} 1)`} opacity={envelope(t)} stroke="#bd782a" strokeWidth="3" strokeLinecap="round" fill="none">
    {[0,1].map(n=><path key={n} transform={`scale(${.68+n*.31+t*.47})`} d="M8-21Q32 0 8 21"/>)}
   </g>;
  })}
  {[0,1,2,3].map(i=>{
   const t=clamp((p-.29-i*.09)/.33);
   if(t<=0||t>=1)return null;
   const side=(i+variation)%2?1:-1;
   const x=191+side*(13+124*t),y=279-78*t+10*Math.sin(turn*t+i);
   return <g key={i} transform={`translate(${x} ${y}) rotate(${side*(32*t-18)}) scale(${1+.78*envelope(t)})`} opacity={envelope(t)} fill="#fff3bf" stroke="#603522" strokeWidth="1.7">
    <ellipse rx="6" ry="4"/><path d="M3 0v-18q13 2 7 11q0-5-4-4V0Z"/>
   </g>;
  })}
 </>;
}

function TidalRelease({p}:{p:number}){
 // First the tentacle catches the jellyfish, then its escape sends a
 // second wave along the tentacles and a buoyant bubble trail upward.
 return <>
  {[.26,.56].map((start,i)=>{
   const t=clamp((p-start)/.33);
   if(t<=0||t>=1)return null;
   return <g key={start} transform={`translate(57 196) rotate(${i?20:-12})`} opacity={1-t} fill="none" stroke="#81e9db">
    <ellipse rx={12+28*t} ry={6+20*t} strokeWidth="4"/>
    <ellipse rx={8+23*t} ry={3+15*t} strokeWidth="2" stroke="#f4ffff"/>
   </g>;
  })}
  {[0,1,2].map(i=>{
   const t=clamp((p-.57-i*.065)/.28);
   return <circle key={i} cx={46+11*i+7*Math.sin(t*4+i)} cy={190-87*t} r={3+t*3} stroke="#b0e3da" strokeWidth="2" fill="#77b9cd" fillOpacity=".28" opacity={envelope(t)*.85}/>;
  })}
  {sides.map(side=>{
   const t=clamp((p-.52-(side===1?.11:0))/.36);
   if(t<=0||t>=1)return null;
   const x=40+114*t,y=308-26*Math.sin(Math.PI*t);
   return <g key={side} opacity={envelope(t)} transform={`translate(192 0) scale(${side} 1)`} fill="none" strokeLinecap="round">
    <path d={`M${x-38} ${y+6} q31 8 41-11 t-13-12 q-7 8 0 10`} stroke="#4cb2bb" strokeWidth="8"/>
    <path d={`M${x-38} ${y+4} q31 8 41-11 t-13-12 q-7 8 0 10`} stroke="#bcffea" strokeWidth="3"/>
   </g>;
  })}
 </>;
}

function CardCascade({p}:{p:number}){
 return <>{[0,1,2].map(i=>{
  const t=clamp((p-.12-i*.105)/.59);
  if(t<=0||t>=1)return null;
  const x=299-214*t+30*Math.sin(turn*t),y=262-(214-i*4)*4*t*(1-t);
  const flip=Math.cos(turn*t+i*Math.PI);
  return <g key={i} opacity={ease(t,0,.09)*(1-ease(t,.89,1))} transform={`translate(${x} ${y}) rotate(${-20-340*t+i*14}) scale(${.18+1.02*Math.abs(flip)} 1.2)`}>
   <rect x="-13" y="-18" width="26" height="36" rx="4" fill={flip>0?'#fff0c5':'#8e244b'} stroke="#8d5021" strokeWidth="2"/>
   <rect x="-10" y="-15" width="20" height="30" rx="2" fill="none" stroke="#eab555" strokeWidth="1.5"/>
   <path d="M0-11L7 0L0 11L-7 0Z" fill={flip>0?'#a22849':'#ffdd8d'}/>
  </g>;
 })}</>;
}

function StoryDetails({id,progress,variation}:{id:number;progress:number;variation:number}){
 if(id===91)return <StarCrown p={progress}/>;
 if(id===92)return <CrownJewels p={progress}/>;
 if(id===93)return <GrimoireSpell p={progress}/>;
 if(id===162)return <ClockSong progress={progress} variation={variation}/>;
 if(id===163)return <TidalRelease p={progress}/>;
 if(id===164)return <CardCascade p={progress}/>;
 if(id!==90)return null;
 const points=[[176,245],[192,238],[209,245]];
 return <>{points.map(([x,y],i)=>{
  const t=clamp((progress-.12-i*.09)/.34);
  const size=16*(.68+.32*envelope(t));
  return <g key={i} opacity={envelope(t)} transform={`translate(${x+(i-1)*18*t} ${y-48*t})`}><circle r={size*.68} fill="#ffd078" opacity=".22"/><image href={star} x={-size/2} y={-size/2} width={size} height={size}/></g>;
 })}</>;
}

/** Props use the pose canvas. The tentacle passes in front of its catch. */
export function UltimateStoryProp({pose,behind=false}:{pose:UltimateSpritePose;behind?:boolean}){
 if(!pose)return null;
 const {prop,atlas,progress,variation,x,y,width,height}=pose;
 // Only the grasp passes behind the tentacle. The jellyfish is fully
 // visible on approach and once it swims away.
 const caught=atlas.id===163&&progress!==undefined&&progress>.29&&progress<.62;
 const drawProp=prop&&behind===caught;
 const curtain=behind&&atlas.id===92&&progress!==undefined;
 if(behind&&!drawProp&&!curtain)return null;
 const ambient=progress===undefined||atlas.id===90?1:1-.9*ease(progress,0,.18)*(1-ease(progress,.79,1));
 return <svg className="ultimate-story-prop" aria-hidden="true" pointerEvents="none" x={x} y={y} width={width} height={height} viewBox={`0 0 ${atlas.frameWidth} ${atlas.frameHeight}`}>
  {curtain&&<AuroraCurtain p={progress}/>}
  {!behind&&<g opacity={ambient}><CostumeAccents id={atlas.id} time={pose.motionTime} progress={progress}/></g>}
  {!behind&&progress!==undefined&&<StoryDetails id={atlas.id} progress={progress} variation={variation}/>}
  {drawProp&&<g opacity={prop.opacity} transform={`translate(${prop.x} ${prop.y}) rotate(${prop.angle}) scale(${1/prop.stretch} ${prop.stretch})`}>
   <image href={prop.url} x={-prop.size/2} y={-prop.size/2} width={prop.size} height={prop.size}/>
  </g>}
 </svg>;
}
