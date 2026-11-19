import {useId} from 'react';

/** Follow the curved inner lip; the lower, rear rim belongs behind the scalp. */
export default function CrownLayers({url,x,y,width,height,sourceWidth,sourceHeight,sideY,centerY,layer}:{url:string;x:number;y:number;width:number;height:number;sourceWidth:number;sourceHeight:number;sideY:number;centerY:number;layer:'all'|'rear'|'front'}){
 const id=useId(),control=2*centerY-sideY;
 const edge=`M0 ${sideY} Q${sourceWidth/2} ${control} ${sourceWidth} ${sideY}`;
 const path=layer==='rear'?`${edge} V${sourceHeight} H0Z`:`M0 0 H${sourceWidth} V${sideY} Q${sourceWidth/2} ${control} 0 ${sideY}Z`;
 return <svg data-crown-layer={layer} x={x} y={y} width={width} height={height} viewBox={`0 0 ${sourceWidth} ${sourceHeight}`} overflow="visible" aria-hidden="true">
  <defs><clipPath id={id}><path d={path}/></clipPath></defs>
  <image href={url} width={sourceWidth} height={sourceHeight} clipPath={layer==='all'?undefined:`url(#${id})`}/>
 </svg>;
}
