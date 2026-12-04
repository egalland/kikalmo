import type {UltimateSpritePose} from '../../lib/ultimate-sprites';

type Costume={id:number;url:string;integratedFacewear?:number;x:number;y:number;renderWidth:number;renderHeight:number};

// The visible costume and the face aperture must always sample exactly the
// same artwork, even while the independent textile sheets are loading.
export default function UltimateSprite({costume:c,filter,mask=false}:{costume:Costume;filter?:string;mask?:boolean}){
 return <image className={mask?undefined:'puppet-costume'} data-costume={mask?undefined:c.id}
  data-integrated-facewear={mask?undefined:c.integratedFacewear} href={c.url}
  x={c.x} y={c.y} width={c.renderWidth} height={c.renderHeight} filter={filter}/>;
}

type CellProps={sheet:string;frame:number;x:number;y:number;size:number};
function Cell({sheet,frame,x,y,size}:CellProps){
 return <svg data-textile-frame={frame} x={x} y={y} width={size} height={size}
  viewBox={`${frame%4*100} ${Math.floor(frame/4)*100} 100 100`} overflow="hidden">
  <use href={'#'+sheet}/>
 </svg>;
}

// Blend only neighbouring exposures. Cell geometry stays fixed and the
// last frame can roll smoothly into the first on a continuous wingbeat.
function Exposure(props:CellProps){
 const index=Math.floor(props.frame),mix=props.frame-index;
 const first=index%16,second=(index+1)%16;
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
  {wing!==undefined&&<g opacity={wingOpacity}>
   {(['left','right'] as const).map(side=><g key={side} data-wing={side}
    transform={side==='left'?'translate(1024 0) scale(-1 1)':undefined}>
    <g transform="translate(749 617) rotate(-37)">
     <Exposure sheet={sheet+2} frame={pose.underwing} x={-89} y={-478} size={550}/>
    </g>
    <Exposure sheet={sheet+0} frame={wing} x={612} y={39} size={650}/>
   </g>)}
  </g>}</>:<>
  {lights.map(({x,y,r,power,gem},i)=><g key={i} data-jewel={gem?i:undefined} opacity={power}>
   <circle cx={x} cy={y} r={Math.min(r,x,width-x,y)} fill={'url(#'+glow+')'}/>
   {gem&&power>.36&&<g opacity={Math.min(1,(power-.36)*2.2)} fill={'url(#'+glow+')'}>
    <ellipse cx={x} cy={y} rx={r*.17} ry={r*1.01}/>
    <ellipse cx={x} cy={y} rx={r*.78} ry={r*.17}/>
   </g>}
  </g>)}
  {details.map(({frame,x,y,size,angle,opacity,shared,flip},i)=>
   <g key={i} opacity={opacity} transform={`translate(${x} ${y}) rotate(${angle})${flip?' scale(-1 1)':''}`}>
    <Exposure frame={frame} sheet={sheet+(shared?1:0)} x={-size/2} y={-size/2} size={size}/>
   </g>)}
  </>}
 </svg>;
}
