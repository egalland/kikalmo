'use client';
import {useEffect,useId,useRef,useState,type CSSProperties} from 'react';

// Cuts follow the seams in the Christmas artwork, in a 1200 × 400 space.
const edges=[0,228,312,497,671,752,1011,1200];
const lights=[[300,17],[407,27],[516,47],[627,53],[738,34],[849,20],[960,29],[1071,48],[1160,47]];
const snow=[[182,17],[357,126],[491,-12],[607,210],[755,137],[883,75],[1009,205],[1181,142]];

export default function ChristmasLogo(){
 const id=useId().replace(/[^a-zA-Z0-9_-]/g,'');
 const root=useRef<SVGSVGElement>(null);
 const [paused,setPaused]=useState(false);

 useEffect(()=>{
  let visible=true;
  const update=()=>setPaused(document.hidden||!visible);
  const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting;update();
  });
  if(root.current)observer?.observe(root.current);
  document.addEventListener('visibilitychange',update);update();
  return()=>{observer?.disconnect();document.removeEventListener('visibilitychange',update);};
 },[]);

 return <svg ref={root} className="brand-logo brand-logo-christmas" viewBox="-18 -65 1236 465" width="1236" height="465" role="img" aria-labelledby={`${id}-title`} data-brand-season="christmas" data-motion-paused={paused}>
  <title id={`${id}-title`}>Kikalmo · Noël</title>
  <defs>
   {edges.slice(0,-1).map((left,index)=><clipPath key={index} id={`${id}-letter-${index}`}><rect x={left} y="0" width={edges[index+1]-left} height="400"/></clipPath>)}
  </defs>
  <g className="christmas-logo-garland" aria-hidden="true">
   <path d="M263 9 Q384 2 505 44 T741 32 T977 32 T1173 39" fill="none" stroke="#375d46" strokeWidth="4" strokeLinecap="round"/>
   <path d="M263 9 Q384 2 505 44 T741 32 T977 32 T1173 39" fill="none" stroke="#9bad79" strokeWidth="1.2" strokeDasharray="2 7"/>
   {lights.map(([x,y],index)=><g key={index} transform={`translate(${x} ${y})`}>
    <path d="M0 -4v14" stroke="#44654d" strokeWidth="4" strokeLinecap="round"/>
    <ellipse className="christmas-logo-bulb" cx="0" cy="17" rx="7" ry="10" fill={['#e9b744','#d45848','#82a568'][index%3]} style={{animationDelay:`${-index*.48}s`}}/>
    <ellipse cx="-2" cy="14" rx="1.7" ry="3" fill="#fff8dd" opacity=".8"/>
   </g>)}
  </g>
  {edges.slice(0,-1).map((left,index)=><g key={index} className={`christmas-logo-letter christmas-logo-letter-${index}`} style={{transformOrigin:`${(left+edges[index+1])/2}px 350px`,'--letter-delay':`${-index*.37}s`} as CSSProperties} aria-hidden="true">
   <image href="/branding/kikalmo-christmas-v2.webp" width="1200" height="400" clipPath={`url(#${id}-letter-${index})`}/>
   {index===0&&<g className="christmas-logo-hat" data-logo-layer="foreground-hat">
    <image href="/puppets/christmas/santahat.webp" x="-2" y="-51" width="210" height="176"/>
   </g>}
   {index===6&&<g className="christmas-logo-ornament">
    <path d="M1104 157v72" stroke="#d8bd73" strokeWidth="3" strokeDasharray="3 2"/>
    <image href="/puppets/accessories-v2/star.webp" x="1081" y="218" width="47" height="47"/>
   </g>}
  </g>)}
  <g className="christmas-logo-snow" aria-hidden="true">
   {snow.map(([x,y],index)=><circle key={index} className="christmas-logo-flake" cx={x} cy={y} r={index%3===0?3.5:2.2} fill="#fffdf5" style={{animationDuration:`${5+index%4}s`,animationDelay:`${-index*1.13}s`}}/>)}
  </g>
  <g aria-hidden="true" fill="#e9c46d">
   {[[274,78],[673,13],[1166,171]].map(([x,y],index)=><path key={index} className="christmas-logo-spark" d="M0 -10 2.5 -2.5 10 0 2.5 2.5 0 10 -2.5 2.5 -10 0 -2.5 -2.5Z" transform={`translate(${x} ${y})`} style={{animationDelay:`${-index*1.8}s`}}/>)}
  </g>
 </svg>;
}
