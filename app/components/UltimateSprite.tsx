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
 if(!pose||pose.progress===undefined)return null;
 const {prop,atlas,progress,variation,x,y,width,height}=pose;
 const drawProp=prop && behind===(atlas.id===163);
 if(behind&&!drawProp)return null;
 const fan=atlas.id===164?envelope((progress-.21)/.58):0;
 return <svg className="ultimate-story-prop" aria-hidden="true" pointerEvents="none" x={x} y={y} width={width} height={height} viewBox={`0 0 ${atlas.frameWidth} ${atlas.frameHeight}`}>
  {!behind&&<StoryDetails id={atlas.id} progress={progress} variation={variation}/>}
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
 return <svg x={costume.x} y={costume.y} width={costume.renderWidth} height={costume.renderHeight} viewBox="0 0 512 512" aria-hidden="true" pointerEvents="none">
 {costume.id===233?<><circle cx="127" cy="416" r={15+6*flight} fill="#ffd074" opacity={.45*fade(.04,.68)}/>
 <image href={star} x={121+142*flight-85*Math.sin(flight*Math.PI)} y={406-357*flight} width="29" height="29" opacity={fade(.17,.75)}/>
 <circle cx="269" cy="57" r={12+9*ease(.64,.75)} fill="#ffe1a3" opacity={.52*fade(.62,.96)}/></>:
 <g opacity={fade(.04,.99)} transform={`translate(255 ${432-104*rise}) scale(${.5+.5*rise})`}>
 <image href="/seasonal/wool-gift-base.webp" x="-56" y="-42" width="112" height="90"/>
 {[-1,1].map((side,i)=>{const depart=ease(.43+i*.045,.68+i*.055);return <image key={side} href={star} x={-13+side*depart*39} y={-20-77*depart} width="26" height="26" opacity={fade(.43+i*.045,.79+i*.035)}/>;})}
 <g transform={`translate(${61*lid} ${-64*lid}) rotate(${32*lid})`}><image href="/seasonal/wool-gift-lid.webp" x="-60" y="-66" width="120" height="68"/></g>
 </g>}
 </svg>;
}
