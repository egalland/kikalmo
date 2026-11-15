import accessories from '../../lib/collection-accessories.json';
type Region={x:number;y:number;width:number;height:number};
type Costume={id:number;url:string;x:number;y:number;renderWidth:number;renderHeight:number;scale:number;width:number;height:number;bounds:Region;effectRegions?:Record<string,Region|undefined>};
export function CollectionCostumeSprite({costume:c,id}:{costume:Costume;id:string}){
 const regions=c.effectRegions??{},names=c.id===163?['leftTentacle','rightTentacle']:c.id===164?['maskLeft','maskCenter','maskRight']:[];
 const parts=names.filter(name=>regions[name]);
 if(!parts.length)return <image className="puppet-costume" data-costume={c.id} href={c.url} x={c.x} y={c.y} width={c.renderWidth} height={c.renderHeight}/>;
 return <g data-costume={c.id} className="collection-articulated-costume">
  <defs><mask id={id+'-static-costume'} maskUnits="userSpaceOnUse" x={c.x} y={c.y} width={c.renderWidth} height={c.renderHeight}><rect x={c.x} y={c.y} width={c.renderWidth} height={c.renderHeight} fill="white"/>{parts.map(name=>{const r=regions[name]!;return <rect key={name} x={c.x+r.x*c.scale} y={c.y+r.y*c.scale} width={r.width*c.scale} height={r.height*c.scale} fill="black"/>;})}</mask></defs>
  <image className="puppet-costume" mask={'url(#'+id+'-static-costume)'} href={c.url} x={c.x} y={c.y} width={c.renderWidth} height={c.renderHeight}/>
  {parts.map((name,i)=>{const r=regions[name]!;return <g key={name} className={'collection-moving-part collection-'+name} style={{animationDelay:`${-i*.9}s`}}><svg x={c.x+r.x*c.scale} y={c.y+r.y*c.scale} width={r.width*c.scale} height={r.height*c.scale} viewBox={`${r.x} ${r.y} ${r.width} ${r.height}`} overflow="hidden"><image href={c.url} width={c.width} height={c.height}/></svg></g>;})}
 </g>;
}
export default function CollectionEffects({costume:c,id,expression}:{costume:Costume;id:string;expression:string}){
 if(c.id<162||c.id>164)return null;
 const win=['found','first','victory'].includes(expression),x=(p:number)=>c.x+(c.bounds.x+c.bounds.width*p)*c.scale,y=(p:number)=>c.y+(c.bounds.y+c.bounds.height*p)*c.scale;
 const bird=accessories.find(a=>a.id===211),cards=accessories.find(a=>a.id===223);
 if(c.id===162)return <g className="collection-effects clockwork-effects" data-effect-state={win?'open':'rest'} aria-hidden="true">
  <g transform={`translate(${x(.5)} ${y(.76)})`}>
   <g className="collection-clock-gears">{[-1,1].map(side=><g key={side} className={'clock-gear clock-gear-'+side} transform={`translate(${side*17} 0)`}><circle r="13" fill="#8e6339" stroke="#d6ac67" strokeWidth="3" strokeDasharray="4 2"/><circle r="5" fill="#3e4d4b" stroke="#d6ac67" strokeWidth="2"/></g>)}</g>
   <g className="clock-door clock-door-left"><rect x="-34" y="-22" width="34" height="46" rx="5" fill="#8c633c" stroke="#d4ac67" strokeWidth="2"/><path d="M-28-14v30m7-30v30" stroke="#c49557" strokeWidth="2"/></g>
   <g className="clock-door clock-door-right"><rect y="-22" width="34" height="46" rx="5" fill="#8c633c" stroke="#d4ac67" strokeWidth="2"/><path d="M13-14v30m9-30v30" stroke="#c49557" strokeWidth="2"/></g>
   {bird&&<image className="clock-bird" href={bird.url} x="-24" y="-36" width="48" height="48" preserveAspectRatio="xMidYMid meet"/>}
  </g>
 </g>;
 if(c.id===163)return <g className="collection-effects abyss-effects" data-effect-state={win?'open':'rest'} aria-hidden="true">
  <defs><mask id={id+'-abyss-fabric'} maskUnits="userSpaceOnUse" x={c.x} y={c.y} width={c.renderWidth} height={c.renderHeight} style={{maskType:'alpha'}}><image href={c.url} x={c.x} y={c.y} width={c.renderWidth} height={c.renderHeight}/></mask><radialGradient id={id+'-abyss-wave'}><stop offset=".65" stopColor="#6bf9d0" stopOpacity="0"/><stop offset=".84" stopColor="#70fff4" stopOpacity=".65"/><stop offset="1" stopColor="#70fff4" stopOpacity="0"/></radialGradient></defs>
  <g mask={'url(#'+id+'-abyss-fabric)'}><ellipse className="abyss-wave" cx={x(.5)} cy={y(.69)} rx="180" ry="210" fill={'url(#'+id+'-abyss-wave)'}/>{[.19,.3,.71,.82].map((p,i)=><circle key={p} className="abyss-pearl" cx={x(p)} cy={y(.67+(i%2)*.14)} r="3" fill="#bcfff6" style={{animationDelay:`${-i*.45}s`}}/>)}</g>
 </g>;
 return <g className="collection-effects harlequin-effects" data-effect-state={win?'open':'rest'} aria-hidden="true">
  {cards&&<image className="harlequin-cards" href={cards.url} x={x(.72)-42} y={y(.69)-40} width="84" height="84"/>}
 </g>;
}
