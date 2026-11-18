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
const REACTION_FRAMES_MS=[240,240,280,480,400,280,240,220] as const;
const REACTION_MS=REACTION_FRAMES_MS.reduce((total,duration)=>total+duration,0);
const IDLE_FRAME_MS=260;
const LOOP_MS=9300;
const storyStart:Record<number,number>={90:3550,91:4150,92:3650,93:4500,162:3900,163:3350,164:4250};

type PropKeyframe=readonly [progress:number,x:number,y:number,angle:number,opacity:number];
type StoryProp={url:string;size:number;points:readonly PropKeyframe[]};
const accessory=(key:string)=>`/puppets/accessories-v2/${key}.webp`;
const storyProps:Partial<Record<number,StoryProp>>={
 // Coordinates use the 384px canvas of the complete sprite poses.
 90:{url:accessory('star'),size:28,points:[[0,165,279,-25,0],[.19,191,266,0,1],[.56,274,213,60,1],[1,326,121,110,0]]},
 91:{url:accessory('star'),size:39,points:[[0,303,250,5,0],[.22,306,198,28,1],[.57,286,115,94,1],[.83,226,60,150,1],[1,198,36,180,0]]},
 92:{url:accessory('spiritlantern'),size:44,points:[[0,267,292,-24,0],[.24,293,264,9,.58],[.5,306,230,-8,1],[.78,319,205,6,1],[1,324,168,-4,0]]},
 93:{url:accessory('spiritlantern'),size:40,points:[[0,302,290,-12,0],[.2,320,252,15,1],[.55,306,193,-15,1],[.78,286,149,10,1],[1,257,111,-6,0]]},
 163:{url:accessory('pocketjellyfish'),size:41,points:[[0,37,107,-12,0],[.15,43,127,-9,1],[.34,71,157,11,1],[.46,70,149,19,1],[.58,64,146,18,1],[.77,51,122,-12,1],[1,43,69,-18,0]]},
 164:{url:accessory('dreamcards'),size:51,points:[[0,234,280,-33,0],[.19,260,244,-19,1],[.48,306,185,37,1],[.68,301,167,129,1],[.83,282,208,250,1],[1,244,265,327,0]]},
};
function sceneProp(id:number,elapsed:number){
 const prop=storyProps[id];
 if(!prop||elapsed<=0||elapsed>=REACTION_MS)return undefined;
 const progress=elapsed/REACTION_MS;
 const nextIndex=prop.points.findIndex(([at])=>progress<=at);
 const [start,x1,y1,a1,o1]=prop.points[nextIndex-1];
 const [end,x2,y2,a2,o2]=prop.points[nextIndex];
 const t=(progress-start)/(end-start),blend=t*t*(3-2*t);
 return {url:prop.url,size:prop.size,x:x1+(x2-x1)*blend,y:y1+(y2-y1)*blend,angle:a1+(a2-a1)*blend,opacity:o1+(o2-o1)*blend};
}
function reactionFrame(elapsed:number,frameCount:number){
 let remaining=elapsed;
 const frame=REACTION_FRAMES_MS.findIndex(duration=>(remaining-=duration)<0);
 return Math.min(frame<0?frameCount-1:frame,frameCount-1);
}
export function ultimateSpritePose(costume:Costume|undefined,time:number,expression:string,moving:boolean){
 if(!costume||!moving)return undefined;
 const elapsed=Number.isFinite(time)?Math.max(0,time):0;
 const reacting=['found','first','victory','🎉','👏','🔥'].includes(expression);
 const loopTime=elapsed%LOOP_MS;
 const sceneTime=reacting?(expression==='victory'?loopTime:elapsed):loopTime-(storyStart[costume.id]??LOOP_MS);
 const action=sceneTime>=0&&sceneTime<REACTION_MS;
 const mode=action?'reaction':'idle';
 const atlas=atlases.find(a=>a.key===costume.key&&a.mode===mode);
 if(!atlas)return undefined;
 const restTime=reacting?elapsed:loopTime;
 const restFrame=Math.floor(restTime/IDLE_FRAME_MS);
 const frame=action?reactionFrame(sceneTime,atlas.frameCount):restFrame<atlas.frameCount?restFrame:0;
 const scale=costume.scale/atlas.registration.referenceScale;
 return {atlas,frame,column:frame%atlas.columns,row:Math.floor(frame/atlas.columns),x:costume.x-atlas.registration.offsetX*scale,y:costume.y-atlas.registration.offsetY*scale,width:atlas.frameWidth*scale,height:atlas.frameHeight*scale,prop:action?sceneProp(costume.id,sceneTime):undefined};
}
export type UltimateSpritePose=ReturnType<typeof ultimateSpritePose>;
