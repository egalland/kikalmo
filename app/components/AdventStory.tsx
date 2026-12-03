type Costume={id:number;x:number;y:number;renderWidth:number;renderHeight:number};
type Point=readonly [number,number];
const star='/puppets/accessories-v2/star.webp';
const flare='M0-16Q2-2 12 0Q2 2 0 16Q-2 2-12 0Q-2-2 0-16Z';
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
const arc=(t:number)=>4*t*(1-t);
function ease(t:number,a:number,b:number){
 const u=clamp((t-a)/(b-a));
 return u*u*(3-2*u);
}

// Curve from the lamp to the pearl in the hood, clear of the face on the inside bend.
function flight(t:number):Point{
 const u=1-t;
 return [129*u**3+3*u*u*t*24+3*u*t*t*31+270*t**3,
  417*u**3+3*u*u*t*290+3*u*t*t*72+52*t**3];
}
const embroidery:Point[]=[[270,52],[338,63],[394,137],[451,118],[468,188],
 [438,242],[467,303],[405,354],[400,441],[335,367],[270,311]];

function Starlighter({p}:{p:number}){
 const warmth=ease(p,0,.14)*(1-ease(p,.22,.49));
 const travel=ease(p,.13,.56),[x,y]=flight(travel);
 const beam=ease(p,.11,.18)*(1-ease(p,.55,.65));
 const trail=Array.from({length:14},(_,i)=>flight(ease(p-(13-i)*.008,.13,.56)).join(',')).join(' ');
 const lit=ease(p,.52,.88)*(embroidery.length-1);
 return <>
  <g opacity={warmth}>
   <circle cx="129" cy="417" r={40+warmth*19} fill="#ffb83d" opacity=".27"/>
   <circle cx="129" cy="417" r={19+warmth*8} fill="#fff2b2" opacity=".78"/>
   <path d={flare} fill="white" transform={`translate(129 417) scale(${2*warmth})`}/>
  </g>
  {beam>0&&<g opacity={beam}>
   <polyline points={trail} fill="none" stroke="#efa832" strokeWidth="8" strokeLinecap="round" opacity=".66"/>
   <polyline points={trail} fill="none" stroke="#fffbd2" strokeWidth="3" strokeLinecap="round" strokeDasharray="6 7"/>
   {[1,2,3].map(i=>{
    const [tx,ty]=flight(ease(p-i*.032,.13,.56));
    return <path key={i} d={flare} fill="#fff6c4" stroke="#d79135" strokeWidth="1.6"
     transform={`translate(${tx} ${ty}) scale(${1.25-i*.24})`}/>;
   })}
   <g transform={`translate(${x} ${y}) rotate(${travel*360}) scale(${.67+.46*arc(travel)})`}>
    <circle r="33" fill="#ffdf8a" opacity=".35"/>
    <image href={star} x="-28" y="-28" width="56" height="56"/>
   </g>
  </g>}
  {p>.52&&<g opacity={ease(p,.52,.56)*(1-ease(p,.89,1))}>
   {embroidery.map(([cx,cy],i)=>{
    if(i>lit+1)return null;
    const [ax,ay]=embroidery[Math.max(0,i-1)];
    const draw=clamp(lit-i+1),pulse=arc(clamp((lit-i+.18)/1.9));
    const sparkle=clamp((lit-i+.18)*4);
    return <g key={i}>
     {i>0&&<line x1={ax} y1={ay} x2={ax+(cx-ax)*draw} y2={ay+(cy-ay)*draw}
      stroke="#ffe494" strokeWidth="3.5" strokeLinecap="round"/>}
     <g transform={`translate(${cx} ${cy}) scale(${sparkle*(.74+.69*pulse)})`}>
      <circle r="15" fill="#ffd258" opacity={.27+.27*pulse}/>
      <path d={flare} fill="#fffce1" stroke="#ce8739" strokeWidth="1.5"/>
     </g>
    </g>;
   })}
  </g>}
 </>;
}

// Keep the two streamers attached to the box. Their tips spiral out to the sides
// before rising past the cheeks, then wind back under the returning lid.
function Ribbon({p,side}:{p:number;side:number}){
 const t=p-(side>0?.042:0);
 const open=ease(t,.365,.57)*(1-ease(t,.655,.755));
 if(!open)return null;
 const wave=2*Math.PI*(t-.365)*3.1;
 const tipX=side*(164*open+15*open*Math.sin(wave));
 const tipY=-26-161*open*open+16*open*Math.cos(wave);
 const curl=side*open*(57+14*Math.sin(wave));
 const d=`M0 -22 C${side*80*open} -105 ${tipX+curl} ${tipY+126*open} ${tipX} ${tipY+74*open}
  S${tipX-curl} ${tipY+22*open} ${tipX} ${tipY}`;
 return <g opacity={clamp(open*4)}>
  <g fill="none" strokeLinecap="round">
   <path d={d} stroke="#843039" strokeWidth="13"/>
   <path d={d} stroke={side>0?'#efa840':'#d8394b'} strokeWidth="9"/>
   <path d={d} stroke="#fff0ae" strokeWidth="2.5" strokeDasharray="5 6"/>
  </g>
  <g transform={`translate(${tipX} ${tipY}) rotate(${side*(open*320+wave*12)}) scale(${open})`}>
   <circle r="32" fill="#ffdc72" opacity=".3"/>
   <image href={star} x="-25" y="-25" width="50" height="50"/>
  </g>
 </g>;
}

function Parcelmaster({p}:{p:number}){
 const ready=ease(p,.04,.18),settle=ease(p,.82,.96);
 const bob=arc(ease(p,.18,.34)),rebound=arc(ease(p,.82,.93));
 const lift=ready*(1-settle);
 const y=427-24*lift-47*bob-18*rebound+8*arc(ease(p,.09,.18));
 const lid=ease(p,.3,.45)*(1-ease(p,.69,.83));
 const recoil=arc(ease(p,.45,.54)),impact=arc(ease(p,.83,.88));
 const tilt=8*arc(ease(p,.08,.29))*Math.sin(48*p)-5*bob+3*rebound;
 const light=ease(p,.32,.44)*(1-ease(p,.68,.8));
 return <g opacity={ease(p,.02,.13)*(1-ease(p,.91,1))}>
  <ellipse cx="256" cy="462" rx={53-17*bob} ry="10" fill="#471511" opacity={.33-.2*bob}/>
  <g transform={`translate(256 ${y}) rotate(${tilt})`}>
   <Ribbon p={p} side={-1}/><Ribbon p={p} side={1}/>
   <image href="/seasonal/wool-gift-base.webp" x="-58" y="-43" width="116" height="102"/>
   {light>0&&<g opacity={light}>
    <ellipse cy="-27" rx="43" ry="14" fill="#ffce69" opacity=".75"/>
    <path d="M-39-27L-69-99L-15-62L0-115L18-61L70-99L40-27Z" fill="#ffdc84" opacity=".42"/>
    <path d={flare} fill="#fffad6" transform={`translate(0 -53) scale(${1.5+.6*light})`}/>
   </g>}
   <g transform={`translate(${141*(1-(1-lid)**3)} ${-74*lid*lid-14*recoil-8*impact}) rotate(${37*lid-11*recoil+6*impact})`}>
    <image href="/seasonal/wool-gift-lid.webp" x="-61" y="-73" width="122" height="79"/>
   </g>
  </g>
 </g>;
}

/** Both stories use the coordinates of the approved 512px costume illustrations. */
export default function AdventCostumeStory({costume,time}:{costume:Costume;time:number}){
 const p=(time%12000)/7200;
 if(time<=0||p>=1||!Number.isFinite(p))return null;
 return <svg x={costume.x} y={costume.y} width={costume.renderWidth} height={costume.renderHeight}
  viewBox="0 0 512 512" aria-hidden="true" pointerEvents="none">
  {costume.id===233?<Starlighter p={p}/>:<Parcelmaster p={p}/>}
 </svg>;
}
