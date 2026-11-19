import manifest from './ultimate-sprites.json';
type Box={x:number;y:number;width:number;height:number};
export type SpriteAtlas={id:number;key:string;mode:'idle'|'reaction';integratedFacewear?:number;url:string;columns:number;rows:number;frameCount:number;frameWidth:number;frameHeight:number;width:number;height:number;registration:{referenceScale:number;offsetX:number;offsetY:number};frames:{index:number;bounds:Box;face?:Box}[]};
type Profile={id:number;key:string;integratedFacewear?:number;bounds:Box;faceWidth:number;faceHeight:number;layout?:{features:number[];glasses:number[];masks:Record<string,number[]>}};
type Costume={id:number;key:string;integratedFacewear?:number;x:number;y:number;scale:number;renderWidth:number;renderHeight:number;bounds:Box;faceWidth:number;faceHeight:number};
const atlases=manifest.atlases as SpriteAtlas[],profiles=manifest.profiles as Profile[];
export const ULTIMATE_SPRITE_IDS=[90,91,92,93,162,163,164] as const;
export function spriteProfile<T extends Costume>(costume:T):T{
 const p=profiles.find(p=>p.key===costume.key);if(!p)return costume;
 const centerX=costume.x+(p.bounds.x+p.bounds.width/2)*costume.scale,centerY=costume.y+(p.bounds.y+p.bounds.height/2)*costume.scale;
 const width=Math.max(500,p.bounds.width*costume.scale+24),height=Math.max(480,p.bounds.height*costume.scale+24);
 return {...costume,bounds:p.bounds,faceWidth:p.faceWidth*costume.scale,faceHeight:p.faceHeight*costume.scale,...(p.layout?{layout:p.layout}:{}),stage:{x:centerX-width/2,y:centerY-height/2,width,height}};
}
export function spriteFrameIndex(time:number,frameCount=8,fps=8){if(!Number.isFinite(time)||time<=0)return 0;return Math.floor(time*fps/1000)%frameCount;}
export function ultimateSpritePose(costume:Costume|undefined,time:number,expression:string,moving:boolean){
 if(!costume||!moving)return undefined;
 const reacting=['found','first','victory','🎉','👏','🔥'].includes(expression),elapsed=expression==='victory'?time%5000:time,mode=reacting&&elapsed<1200?'reaction':'idle',atlas=atlases.find(a=>a.key===costume.key&&a.mode===mode);if(!atlas)return undefined;
 const frame=mode==='reaction'?Math.min(atlas.frameCount-1,spriteFrameIndex(Math.min(elapsed,799),atlas.frameCount,10)):spriteFrameIndex(time,atlas.frameCount,8),scale=costume.scale/atlas.registration.referenceScale;
 return {atlas,frame,column:frame%atlas.columns,row:Math.floor(frame/atlas.columns),x:costume.x-atlas.registration.offsetX*scale,y:costume.y-atlas.registration.offsetY*scale,width:atlas.frameWidth*scale,height:atlas.frameHeight*scale};
}
export type UltimateSpritePose=ReturnType<typeof ultimateSpritePose>;
