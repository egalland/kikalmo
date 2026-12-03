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

function ClockSong({progress,variation}:{progress:number;variation:number}){
 return <>{[0,1,2].map(i=>{
  const t=clamp((progress-.28-i*.095)/.35);
  const x=191+(variation?-1:1)*(26+74*t),y=280-66*t+i*4;
  return <g key={i} transform={`translate(${x} ${y}) rotate(${-12+18*t})`} opacity={envelope(t)} fill="#eec779" stroke="#684332" strokeWidth="1.5"><ellipse rx="5" ry="3.8"/><path d="M3 0v-15q10 2 6 10q0-4-4-4V0Z"/></g>;
 })}</>;
}

function StoryDetails({id,progress,variation}:{id:number;progress:number;variation:number}){
 if(id===162)return <ClockSong progress={progress} variation={variation}/>;
 if(id===163)return <>{[0,1,2].map(i=>{
  const t=clamp((progress-.57-i*.065)/.28);
  return <circle key={i} cx={46+11*i+7*Math.sin(t*4+i)} cy={190-67*t} r={2.8+t*1.5} stroke="#b0e3da" fill="#77b9cd" fillOpacity=".28" opacity={envelope(t)*.85}/>;
 })}</>;
 if(id===164)return null;
 const anchors:Record<number,number[][]>={90:[[176,245],[192,238],[209,245]],91:[[280,102],[246,68],[208,49]],92:[[109,248],[191,267],[274,248]],93:[[213,284],[246,266],[270,241]]};
 const points=anchors[id];if(!points)return null;
 return <>{points.map(([x,y],i)=>{
  const t=clamp((progress-(id===91?.46:.12)-i*.09)/.34);
  const lift=id===90?48*t:id===93?18*t:0;
  const size=(id===92?27:16)*(.68+.32*envelope(t));
  return <g key={i} opacity={envelope(t)} transform={`translate(${x+(id===90?(i-1)*18*t:0)} ${y-lift})`}><circle r={size*.68} fill={id===92?'#9bffe2':'#ffd078'} opacity=".22"/><image href={star} x={-size/2} y={-size/2} width={size} height={size}/></g>;
 })}</>;
}

/** Props use the pose canvas. The tentacle passes in front of its catch. */
export function UltimateStoryProp({pose,behind=false}:{pose:UltimateSpritePose;behind?:boolean}){
 if(!pose)return null;
 const {prop,atlas,progress,variation,x,y,width,height}=pose;
 const drawProp=prop && behind===(atlas.id===163);
 if(behind&&!drawProp)return null;
 const fan=atlas.id===164&&progress!==undefined?envelope((progress-.21)/.58):0;
 return <svg className="ultimate-story-prop" aria-hidden="true" pointerEvents="none" x={x} y={y} width={width} height={height} viewBox={`0 0 ${atlas.frameWidth} ${atlas.frameHeight}`}>
  {!behind&&<CostumeAccents id={atlas.id} time={pose.motionTime} progress={progress}/>}
  {!behind&&progress!==undefined&&<StoryDetails id={atlas.id} progress={progress} variation={variation}/>}
  {drawProp&&<g opacity={prop.opacity} transform={`translate(${prop.x} ${prop.y}) rotate(${prop.angle}) scale(${1/prop.stretch} ${prop.stretch})`}>
   {fan>0&&[-1,1].map(side=><image key={side} href={prop.url} transform={`translate(${side*fan*22} ${-12*fan}) rotate(${side*fan*36})`} width={prop.size} height={prop.size} x={-prop.size/2} y={-prop.size/2} opacity={fan}/>)}
   <image href={prop.url} x={-prop.size/2} y={-prop.size/2} width={prop.size} height={prop.size}/>
  </g>}
 </svg>;
}

/** Props are registered to the embroidery on the approved 512px costume canvas. */
export function AdventCostumeStory({costume,time}:{costume:Costume;time:number}){
 const progress=(time%12000)/7200;
 if(progress>=1||time<=0)return null;
 const ease=(start:number,end:number)=>{
  const t=clamp((progress-start)/(end-start));
  return t*t*(3-2*t);
 };
 const fade=(start:number,end:number)=>ease(start,start+.08)*(1-ease(end-.08,end));
 const flight=ease(.2,.66);
 const rise=ease(.12,.32)*(1-ease(.80,.95));
 const lid=ease(.32,.49)*(1-ease(.66,.80));
 const bounce=envelope(ease(.49,.63))*.14+envelope(ease(.80,.87))*.07;
 return <svg x={costume.x} y={costume.y} width={costume.renderWidth} height={costume.renderHeight} viewBox="0 0 512 512" aria-hidden="true" pointerEvents="none">
 {costume.id===233?<><circle cx="127" cy="416" r={15+6*flight} fill="#ffd074" opacity={.45*fade(.04,.68)}/>
 {[1,2,3].map(i=>{
  const t=ease(.2+i*.018,.66+i*.018);
  return <path key={i} d={glint} fill="#fff1a7" stroke="#d38933" strokeWidth="1.5" opacity={fade(.2+i*.018,.66+i*.018)}
   transform={`translate(${135.5+142*t-85*Math.sin(t*Math.PI)} ${420.5-357*t}) scale(${1-.2*i})`}/>;
 })}
 <image href={star} x={121+142*flight-85*Math.sin(flight*Math.PI)} y={406-357*flight} width="29" height="29" opacity={fade(.17,.75)}/>
 <circle cx="269" cy="57" r={12+9*ease(.64,.75)} fill="#ffe1a3" opacity={.52*fade(.62,.96)}/></>:
 <g opacity={fade(.04,.99)} transform={`translate(255 ${432-104*rise}) scale(${.5+.5*rise})`}>
 <image href="/seasonal/wool-gift-base.webp" x="-56" y="-42" width="112" height="90"/>
 {[-1,1].map((side,i)=>{const depart=ease(.43+i*.045,.68+i*.055);return <image key={side} href={star} x={-13+side*depart*39} y={-20-77*depart} width="26" height="26" opacity={fade(.43+i*.045,.79+i*.035)}/>;})}
 <g transform={`translate(${61*lid} ${-64*(lid+bounce)}) rotate(${32*lid+40*bounce})`}><image href="/seasonal/wool-gift-lid.webp" x="-60" y="-66" width="120" height="68"/></g>
 </g>}
 </svg>;
}
