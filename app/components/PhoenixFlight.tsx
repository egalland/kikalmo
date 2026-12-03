import type {phoenixFlight,UltimateSpritePose} from '../../lib/ultimate-sprites';

type Flight=NonNullable<ReturnType<typeof phoenixFlight>>;
type Props={id:string;flight:Flight;pose:NonNullable<UltimateSpritePose>};
const turn=Math.PI*2;

// The pinions fan out from the wrist. Their tips follow the leading edge
// with a slight delay so a downstroke bends the feathers before they settle.
function Plume({x,y,tipX,tipY,r,fill}:{x:number;y:number;tipX:number;tipY:number;r:number;fill:string}){
 const length=Math.hypot(tipX-x,tipY-y);
 const angle=Math.atan2(tipY-y,tipX-x)*180/Math.PI;
 return <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${length/120} ${r/20})`}>
  <path d="M-9 2C-8-32 40-10 71-5Q104 1 120-6C114 17 56 30 19 23Q-9 19-9 2Z" fill={fill} stroke="#872119" strokeWidth="1.65"/>
  <path d="M0-8C24-22 66 6 111-3Q71 4 39-4Q14-11 0-8" fill="#fff2b9" opacity=".46"/>
  <path d="M0 4Q60 21 111 0" fill="none" stroke="#ffce72" strokeWidth="1.6" strokeLinecap="round"/>
  <path d="M28 8l7-7m1 8 9-8m0 8 10-7m-1 7 10-6m0 6 10-6m-1 5 10-5m-47 8 8 8m2-8 8 8m2-8 9 6m2-7 10 4m-1-6 11 3" fill="none" stroke="#ffe0a0" strokeWidth="1.5" opacity=".42"/>
 </g>;
}

function Wing({id,flight:f}:{id:string;flight:Flight}){
 const paint=(name:string)=>`url(#${id}-${name})`;
 const beat=f.stroke,open=f.spread;
 const elbow=48+20*open,arch=-74+81*beat;
 // Separate rows of long flight feathers, gold coverts and a ruby leading edge.
 const wingTips=[[203,-174],[213,-134],[210,-91],[200,-47],[184,-11],[155,17],[121,37],[88,44],[59,48]];
 return <g transform={`translate(89 242) rotate(${(1-open)*32}) scale(${.14+.86*open} ${.32+.68*open})`}>
  <path d={`M-12 12Q18 ${arch-19} ${elbow+40} ${arch-7}L${elbow+95} ${arch+34}Q129 ${88+beat*26} 0 52Z`} fill={paint('crimson')}/>
  {wingTips.map(([tx,ty],i)=>{
   const lag=Math.sin(f.phase-.13*i)*f.flapping;
   const bend=(beat*1.03+.07*lag)*(181-13*i);
   return <Plume key={i} x={elbow+23-6*i} y={arch+6*i} tipX={tx-beat*(31-2*i)} tipY={ty+bend} r={i<5?30:26} fill={paint(i===0||i===4?'ember':'crimson')}/>;
  })}
  {Array.from({length:7},(_,i)=><Plume key={i} x={elbow-6*i} y={arch+3*i} tipX={163-12*i-i*i*.94} tipY={-110+28*i+beat*(140-11*i)} r={24-i*.65} fill={paint('gold')}/>)}
  {Array.from({length:6},(_,i)=><Plume key={i} x={12+i*3} y={i*3-13} tipX={131-13*i-i*i*1.2} tipY={arch-15+21*i} r={22} fill={paint(i%2?'crimson':'ember')}/>)}
  <path d={`M-14 4Q28 ${arch-18} ${elbow+50} ${arch-10}`} stroke="#912f1c" strokeWidth="10" fill="none" strokeLinecap="round"/>
  <path d={`M-14 4Q28 ${arch-18} ${elbow+50} ${arch-10}`} stroke="#ffd67e" strokeWidth="5" strokeDasharray="6 2" fill="none" strokeLinecap="round"/>
 </g>;
}

export function PhoenixWings({id,flight,pose}:Props){
 if(!flight.spread)return null;
 const tones={crimson:['#551324','#8f0920','#c31623','#e74226','#8e091b'],ember:['#801120','#b81921','#dc301c','#fa8c3a','#a82617'],gold:['#9a3816','#d2751d','#ffb13e','#ffde80','#e79b26']};
 return <g data-phoenix-wings="" aria-hidden="true" pointerEvents="none" transform={`translate(${pose.x+pose.width/2} ${pose.y}) scale(${pose.width/384})`}>
  <defs>{Object.entries(tones).map(([name,colors])=><linearGradient key={name} id={id+'-'+name} x1="0%" y1="100%" x2="12%" y2="0%">
   {colors.map((color,i)=><stop key={i} offset={i/4} stopColor={color}/>)}
  </linearGradient>)}
  <g id={id+'-fan'}><Wing id={id} flight={flight}/></g></defs>
  <use href={'#'+id+'-fan'}/><use href={'#'+id+'-fan'} transform="scale(-1 1)"/>
 </g>;
}

// Ground cues stay outside the moving group, so the distance to the floor
// remains readable even on a tiny portrait.
export function PhoenixGround({id,flight:f,pose}:Props){
 const progress=pose.progress??0;
 const heat=Math.sin(Math.PI*progress)**2;
 return <g aria-hidden="true" pointerEvents="none" transform={`translate(${pose.x+pose.width/2} ${pose.y+pose.width*350/384}) scale(${pose.width/384})`}>
  <defs><radialGradient id={id+'-shadow'}><stop stopColor="#77300d" stopOpacity=".53"/><stop offset="1" stopColor="#ae4515" stopOpacity="0"/></radialGradient></defs>
  <ellipse rx={115-47*f.lift} ry={11-3*f.lift} opacity={f.spread*(1-.48*f.lift)} fill={'url(#'+id+'-shadow)'}/>
  {[.245,.798].map(start=>{
   const t=Math.max(0,Math.min(1,(progress-start)/.185));
   return <ellipse key={start} rx={32+119*t} ry={3+12*t} cy={-2-t*4} strokeWidth={3-2*t} stroke="#f29a34" fill="none" opacity={Math.sin(t*Math.PI)*.85}/>;
  })}
  {heat>.02&&Array.from({length:7},(_,i)=>{
   const t=(progress*2.8+i/7)%1,side=i%2?1:-1;
   const x=side*(29+61*t+11*Math.sin(t*turn+i)),y=-75+67*t+5*Math.sin(i);
   return <path key={i} d="M0 8Q-9-1 3-13Q9 1 0 8" opacity={heat*Math.sin(t*Math.PI)} transform={`translate(${x} ${y}) rotate(${side*(t*180-100)}) scale(${.46+.3*(i%3)})`} fill={i%2?'#ffb634':'#e95b1e'} stroke="#d25b1e"/>;
  })}
 </g>;
}
