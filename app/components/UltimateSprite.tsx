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
