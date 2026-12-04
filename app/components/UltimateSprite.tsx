import type {UltimateSpritePose} from '../../lib/ultimate-sprites';

type Costume={id:number;url:string;integratedFacewear?:number;x:number;y:number;renderWidth:number;renderHeight:number};

// The visible costume and the face aperture must always sample exactly the
// same artwork, even while the independent textile sheets are loading.
export default function UltimateSprite({costume:c,filter,mask=false}:{costume:Costume;filter?:string;mask?:boolean}){
 return <image className={mask?undefined:'puppet-costume'} data-costume={mask?undefined:c.id}
  data-integrated-facewear={mask?undefined:c.integratedFacewear} href={c.url}
  x={c.x} y={c.y} width={c.renderWidth} height={c.renderHeight} filter={filter}/>;
}

type CellProps={sheet:string;frame:number;x:number;y:number;size:number;dense?:boolean};
function Cell({sheet,frame,x,y,size,dense}:CellProps){
 return <svg data-textile-frame={frame} x={x} y={y} width={size} height={size}
  viewBox={`${frame%4*100} ${Math.floor(frame/4)*100} 100 100`} overflow="hidden">
  <use href={'#'+sheet}/>
  {/* A second impression strengthens the fine translucent wool of the jet. */}
  {dense&&<use href={'#'+sheet}/>}
 </svg>;
}

// Blend only neighbouring exposures. Cell geometry stays fixed and the
// last frame can roll smoothly into the first on a continuous wingbeat.
function Exposure({smooth,...props}:CellProps & {smooth?:boolean}){
 const index=Math.floor(props.frame),mix=props.frame-index;
 const first=index%16,second=(index+1)%16;
 // Add the two premultiplied exposures in isolation so the mid-frame
 // retains the textile's brightness and does not reveal the backdrop.
 if(smooth)return <g style={{isolation:'isolate'}}>
  <g opacity={1-mix}><Cell {...props} frame={first}/></g>
  <g opacity={mix} style={{mixBlendMode:'plus-lighter'}}><Cell {...props} frame={second}/></g>
 </g>;
 return <>
  <g opacity={1-mix*mix}><Cell {...props} frame={first}/></g>
  <g opacity={mix*(2-mix)}><Cell {...props} frame={second}/></g>
 </>;
}

type Props={id:string;costume:Costume;pose:UltimateSpritePose;behind?:boolean};
export function UltimateEffects({id,costume:c,pose,behind=false}:Props){
 const {width,design,wing,wingOpacity,details,lights,aura,urls}=pose;
 const sheet=id+'-wool-', glow=id+'-glow',halo=id+'-aura';
 return <svg data-ultimate-effects={behind?'behind':'front'} x={c.x} y={c.y}
  width={c.renderWidth} height={c.renderHeight} viewBox={`0 0 ${width} 1024`}
  overflow="visible" aria-hidden="true" pointerEvents="none">
  {behind?<><defs>
   {urls.map((url,i)=><image key={url} id={sheet+i} href={url} width="400" height="400"/>)}
   <radialGradient id={halo}>
    <stop stopColor={design.glow}/><stop offset=".55" stopColor={design.hue} stopOpacity=".64"/>
    <stop offset="1" stopColor={design.hue} stopOpacity="0"/>
   </radialGradient>
   <radialGradient id={glow}>
    <stop stopColor="#fff"/><stop offset=".23" stopColor="#ffffea" stopOpacity=".94"/>
    <stop offset=".53" stopColor={design.glow} stopOpacity=".58"/><stop offset="1" stopColor={design.glow} stopOpacity="0"/>
   </radialGradient>
  </defs>
  {aura.map(({x,y,opacity},i)=><ellipse key={i} cx={x} cy={y}
   rx={Math.min(x,width-x)} ry={Math.min(314,y)} opacity={opacity} fill={'url(#'+halo+')'}/>)}
  {pose.volcano&&<VolcanicTextiles motion={pose.volcano} sheet={sheet} behind/>}
  {wing!==undefined&&<g opacity={wingOpacity}>
   {(['left','right'] as const).map(side=><g key={side} data-wing={side}
    transform={side==='left'?'translate(1024 0) scale(-1 1)':undefined}>
    <g transform="translate(749 617) rotate(-37)">
     <Exposure sheet={sheet+2} frame={pose.underwing} x={-89} y={-478} size={550}/>
    </g>
    <Exposure sheet={sheet+0} frame={wing} x={612} y={39} size={650}/>
   </g>)}
  </g>}</>:<>
  {pose.volcano&&<Lava motion={pose.volcano} glow={glow}/>}
  {lights.map(({x,y,r,power,gem},i)=><g key={i} data-jewel={gem?i:undefined} opacity={power}>
   <circle cx={x} cy={y} r={Math.min(r,x,width-x,y)} fill={'url(#'+glow+')'}/>
   {gem&&power>.36&&<g opacity={Math.min(1,(power-.36)*2.2)} fill={'url(#'+glow+')'}>
    <ellipse cx={x} cy={y} rx={r*.17} ry={r*1.01}/>
    <ellipse cx={x} cy={y} rx={r*.78} ry={r*.17}/>
   </g>}
  </g>)}
  {pose.volcano&&<VolcanicTextiles motion={pose.volcano} sheet={sheet} behind={false}/>}
  {details.map(({frame,x,y,size,angle,opacity,shared,flip},i)=>
   <g key={i} opacity={opacity} transform={`translate(${x} ${y}) rotate(${angle})${flip?' scale(-1 1)':''}`}>
    <Exposure frame={frame} sheet={sheet+(shared?1:0)} x={-size/2} y={-size/2} size={size}/>
   </g>)}
  </>}
 </svg>;
}

type Volcano = NonNullable<UltimateSpritePose['volcano']>;

// Traced in the 1254-unit source illustration. Only the highlight travels
// along the yarn. Several hot fronts reach the hem at different times.
const seams=[
 'M628 20 L636 65 619 107 571 139 541 154 505 195',
 'M635 62 Q645 73 664 80 L693 112 715 149 758 193',
 'M448 112 L427 153 434 171 387 207 362 247',
 'M820 119 L838 175 879 205 883 226 900 251',
 'M344 296 L320 333 293 354 255 359 M326 380 L308 413 248 450 210 452 M280 477 L252 524 202 563',
 'M915 298 L937 344 995 363 M929 380 L951 414 1003 451 1043 453 M978 482 L1003 528 1052 563',
 'M408 748 L372 751 340 779 293 775 272 744 246 735 231 717 199 708',
 'M845 748 L884 753 915 779 961 775 982 743 1009 734 1025 714 1066 703',
 'M234 766 L207 785 182 790 147 815 119 850 75 882 29 898',
 'M1022 765 L1054 789 1078 799 1113 813 1140 849 1179 882 1223 899',
 'M628 888 L624 957 647 998 613 1047 607 1071 557 1106',
 'M624 962 L603 987 570 1056 485 1083 443 1104',
 'M645 996 L649 1028 684 1043 712 1067 753 1073 798 1099',
 'M453 962 L448 1007 420 1050 357 1093 M460 992 L470 1033 510 1059',
 'M804 962 L816 1010 816 1054 848 1077 891 1087 M795 995 L766 1044',
];

function Lava({motion,glow}:{motion:Volcano;glow:string}){
 return <g data-molten-seams="" transform="scale(.81658692)" pointerEvents="none">
  {seams.map((d,i)=>{
   const phase=motion.flow*(.73+(i%4)*.147)+i*.382;
   return <g key={i} fill="none" strokeLinecap="round" opacity={motion.fire}
    strokeDashoffset={-195*(phase%1)}>
    <path d={d} stroke="#ff660b" strokeWidth="19" strokeOpacity=".43" strokeDasharray="47 148"/>
    <path d={d} stroke="#fff9bb" strokeWidth={i<6?4.6:6.8} strokeDasharray="31 164"/>
   </g>;
  })}
  {[[461,265],[630,226],[800,268]].map(([x,y],i)=>{
   const flash=(.5-.5*Math.cos(2*Math.PI*(motion.shimmer-.21*i)))**5;
   return <g key={i} transform={`translate(${x} ${y}) rotate(${i*18-20+flash*13})`} opacity={flash*.94}>
    <ellipse rx="97" ry="9" fill={'url(#'+glow+')'}/>
    <ellipse rx="10" ry="95" fill={'url(#'+glow+')'}/>
    <circle r="18" fill="#fffff7" opacity=".68"/>
   </g>;
  })}
  <circle cx="628" cy="784" r="112" opacity={.20+.60*motion.surge} fill={'url(#'+glow+')'}/>
 </g>;
}

function VolcanicTextiles({motion,sheet,behind}:{motion:Volcano;sheet:string;behind:boolean}){
 const drake=motion.dragon;
 return <>
  {(behind?motion.rear:motion.front).map(part=>
   <g key={part.key} data-volcanic={part.key} opacity={part.opacity}
    transform={`translate(${part.x} ${part.y}) rotate(${part.angle})${part.mirror?' scale(-1 1)':''}`}>
    <Exposure smooth sheet={sheet+part.sheet} frame={part.frame} x={-part.size/2} y={-part.size/2} size={part.size}/>
   </g>)}
  {!behind&&drake&&<g data-volcanic="dragon" opacity={drake.opacity}
    transform={`translate(${drake.x} ${drake.y})${drake.mirror?' scale(-1 1)':''} rotate(${drake.angle})`}>
    {drake.blowing>0&&<g opacity={drake.blowing} data-volcanic="breath">
     <Exposure dense smooth sheet={sheet+3} frame={drake.jet} x={drake.size*.402-128} y={-9} size={256}/>
    </g>}
    <Exposure smooth sheet={sheet+0} frame={drake.frame} x={-drake.size/2} y={-drake.size/2} size={drake.size}/>
  </g>}
 </>;
}
