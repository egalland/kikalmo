import type {UltimateSpritePose} from '../../lib/ultimate-sprites';
type Costume={id:number;url:string;integratedFacewear?:number;x:number;y:number;renderWidth:number;renderHeight:number};
/** One complete rendered pose per cell. No cropped body parts or geometry animation. */
export default function UltimateSprite({costume:c,pose,filter,mask=false}:{costume:Costume;pose:UltimateSpritePose;filter?:string;mask?:boolean}){
 if(!pose)return <image className={mask?undefined:'puppet-costume'} data-costume={mask?undefined:c.id} data-integrated-facewear={mask?undefined:c.integratedFacewear} href={c.url} x={c.x} y={c.y} width={c.renderWidth} height={c.renderHeight} filter={filter}/>;
 const {atlas,frame,column,row,x,y,width,height}=pose;
 return <svg className={mask?'ultimate-sprite-mask':'puppet-costume ultimate-sprite'} data-costume={mask?undefined:c.id} data-integrated-facewear={mask?undefined:c.integratedFacewear} data-sprite-frame={frame} data-sprite-loop={atlas.mode} x={x} y={y} width={width} height={height} viewBox={`${column*atlas.frameWidth} ${row*atlas.frameHeight} ${atlas.frameWidth} ${atlas.frameHeight}`} overflow="hidden" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><image href={atlas.url} width={atlas.width} height={atlas.height} filter={filter}/></svg>;
}

/** Stage props stay outside the face mask and share the sprite's registration. */
export function UltimateStoryProp({pose}:{pose:UltimateSpritePose}){
 if(!pose?.prop)return null;
 const {prop,atlas,x,y,width,height}=pose;
 return <svg className="ultimate-story-prop" aria-hidden="true" pointerEvents="none" x={x} y={y} width={width} height={height} viewBox={`0 0 ${atlas.frameWidth} ${atlas.frameHeight}`}>
  <image href={prop.url} opacity={prop.opacity} transform={`rotate(${prop.angle} ${prop.x} ${prop.y})`} x={prop.x-prop.size/2} y={prop.y-prop.size/2} width={prop.size} height={prop.size}/>
 </svg>;
}
