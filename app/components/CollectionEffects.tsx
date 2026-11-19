// Compatibility for archived previews; live ultimates use complete-frame sprite atlases.
type Costume={id:number;url:string;x:number;y:number;renderWidth:number;renderHeight:number};
export function CollectionCostumeSprite({costume:c}:{costume:Costume;id?:string}){return <image className="puppet-costume" data-costume={c.id} href={c.url} x={c.x} y={c.y} width={c.renderWidth} height={c.renderHeight}/>;}
export default function CollectionEffects(_props:{costume:Costume;id:string;expression:string}){return null;}
