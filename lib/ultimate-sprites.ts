import manifest from './ultimate-sprites.json';
type Box={x:number;y:number;width:number;height:number};
export type SpriteAtlas={id:number;key:string;mode:'idle'|'reaction';integratedFacewear?:number;url:string;columns:number;rows:number;frameCount:number;frameWidth:number;frameHeight:number;width:number;height:number;registration:{referenceScale:number;offsetX:number;offsetY:number};frames:{index:number;bounds:Box;face?:Box}[]};
type Profile={id:number;key:string;integratedFacewear?:number;bounds:Box;faceWidth:number;faceHeight:number;layout?:{features:number[];glasses:number[];masks:Record<string,number[]>}};
type Costume={id:number;key:string;integratedFacewear?:number;x:number;y:number;scale:number;renderWidth:number;renderHeight:number;bounds:Box;faceWidth:number;faceHeight:number};
const atlases=manifest.atlases as SpriteAtlas[],profiles=manifest.profiles as Profile[];
export const ULTIMATE_SPRITE_IDS=[90,91,92,93,162,163,164] as const;
export function spriteUrls(key:string){
 return atlases.filter(a=>a.key===key).map(a=>a.url);
}
export function spriteProfile<T extends Costume>(costume:T):T{
 const p=profiles.find(p=>p.key===costume.key);if(!p)return costume;
 const centerX=costume.x+(p.bounds.x+p.bounds.width/2)*costume.scale,centerY=costume.y+(p.bounds.y+p.bounds.height/2)*costume.scale;
 const width=Math.max(500,p.bounds.width*costume.scale+24),height=Math.max(480,p.bounds.height*costume.scale+24);
 return {...costume,bounds:p.bounds,visibleBounds:p.bounds,faceWidth:p.faceWidth*costume.scale,faceHeight:p.faceHeight*costume.scale,...(p.layout?{layout:p.layout}:{}),stage:{x:centerX-width/2,y:centerY-height/2,width,height}};
}
export function spriteFrameIndex(time:number,frameCount=8,fps=8){if(!Number.isFinite(time)||time<=0)return 0;return Math.floor(time*fps/1000)%frameCount;}
const REACTION_FRAMES_MS=[420,420,520,850,760,600,450,380] as const;
const REACTION_MS=REACTION_FRAMES_MS.reduce((total,duration)=>total+duration,0);
const IDLE_FRAME_MS=260;
const LOOP_MS=12500;
const storyStart:Record<number,number>={90:3550,91:4150,92:3650,93:4500,162:3900,163:3350,164:4250};

type PropKeyframe=readonly [progress:number,x:number,y:number,angle:number,opacity:number];
type StoryProp={url:string;size:number;points:readonly PropKeyframe[]};
const accessory=(key:string)=>`/puppets/accessories-v2/${key}.webp`;
const storyProps:Partial<Record<number,StoryProp>>={
 // Coordinates use the 384px canvas of the complete sprite poses.
 91:{url:accessory('star'),size:39,points:[[0,303,250,5,0],[.22,306,198,28,1],[.57,286,115,94,1],[.83,226,60,150,1],[1,198,36,180,0]]},
 93:{url:accessory('spiritlantern'),size:40,points:[[0,302,290,-12,0],[.2,320,252,15,1],[.55,306,193,-15,1],[.78,286,149,10,1],[1,257,111,-6,0]]},
 163:{url:accessory('pocketjellyfish'),size:54,points:[[0,44,125,-18,0],[.15,46,162,-8,1],[.31,57,197,14,1],[.46,58,196,22,1],[.57,55,192,18,1],[.69,45,164,-16,1],[.8,53,142,9,1],[1,43,83,-16,0]]},
};
// Cubic Hermite interpolation with shared tangents. Ease into a turn, but
// carry velocity through waypoints instead of braking at every keyframe.
function trajectory(points:readonly PropKeyframe[],i:number,t:number,axis:1|2|3){
 const slope=(k:number)=>(points[k+1][axis]-points[k][axis])/(points[k+1][0]-points[k][0]);
 function tangent(k:number){
  if(k===0||k===points.length-1)return 0;
  const l=slope(k-1),r=slope(k);
  return l*r>0?2*l*r/(l+r):0;
 }
 const a=points[i-1],b=points[i],span=b[0]-a[0];
 return a[axis]+(b[axis]-a[axis])*t*t*(3-2*t)+span*t*(1-t)*((1-t)*tangent(i-1)-t*tangent(i));
}
function sceneProp(id:number,elapsed:number,variation:number){
 const prop=storyProps[id];
 if(!prop||elapsed<=0||elapsed>=REACTION_MS)return undefined;
 const progress=elapsed/REACTION_MS;
 const nextIndex=prop.points.findIndex(([at])=>progress<=at);
 const [start,,,,o1]=prop.points[nextIndex-1];
 const [end,,,,o2]=prop.points[nextIndex];
 const t=(progress-start)/(end-start),blend=t*t*(3-2*t);
 // The alternate take bends the flight path, while the point of contact stays registered.
 const flight=id===163?Math.max(0,(progress-.57)/.43):progress;
 const airborne=Math.sin(Math.PI*flight)**2;
 const arc=variation*airborne*12;
 const grip=id===163 && progress>.26 && progress<.67?Math.sin(Math.PI*(progress-.26)/.41):0;
 return {url:prop.url,size:prop.size,x:trajectory(prop.points,nextIndex,t,1)+arc,y:trajectory(prop.points,nextIndex,t,2)-airborne*3,angle:trajectory(prop.points,nextIndex,t,3),opacity:o1+(o2-o1)*blend,stretch:1-.19*grip};
}
function reactionFrame(elapsed:number,frameCount:number){
 let remaining=elapsed;
 const frame=REACTION_FRAMES_MS.findIndex(duration=>(remaining-=duration)<0);
 return Math.min(frame<0?frameCount-1:frame,frameCount-1);
}
export function ultimateSpritePose(costume:Costume|undefined,time:number,expression:string,moving:boolean){
 if(!costume||!moving)return undefined;
 const elapsed=Number.isFinite(time)?Math.max(0,time):0;
 const repeat=expression==='victory'||expression==='preview';
 const reacting=repeat||['found','first','🎉','👏','🔥'].includes(expression);
 const loopTime=elapsed%LOOP_MS;
 const sceneTime=reacting?(repeat?loopTime:elapsed):loopTime-(storyStart[costume.id]??LOOP_MS);
 const action=sceneTime>=0&&sceneTime<REACTION_MS;
 const mode=action?'reaction':'idle';
 const atlas=atlases.find(a=>a.key===costume.key&&a.mode===mode);
 if(!atlas)return undefined;
 // Stay on the same idle cycle across the loop boundary and restart it after a gesture.
 const restTime=sceneTime>=REACTION_MS?sceneTime-REACTION_MS:
  elapsed<LOOP_MS?elapsed:sceneTime+LOOP_MS-REACTION_MS;
 const frame=action?reactionFrame(sceneTime,atlas.frameCount):Math.floor(restTime/IDLE_FRAME_MS)%atlas.frameCount;
 const scale=costume.scale/atlas.registration.referenceScale;
 return {atlas,frame,motionTime:elapsed,column:frame%atlas.columns,row:Math.floor(frame/atlas.columns),x:costume.x-atlas.registration.offsetX*scale,y:costume.y-atlas.registration.offsetY*scale,width:atlas.frameWidth*scale,height:atlas.frameHeight*scale,progress:action?sceneTime/REACTION_MS:undefined,variation:Math.floor(elapsed/LOOP_MS)%2,prop:action?sceneProp(costume.id,sceneTime,Math.floor(elapsed/LOOP_MS)%2):undefined};
}
export type UltimateSpritePose=ReturnType<typeof ultimateSpritePose>;

function ease(from:number,to:number,t:number){
 const u=Math.max(0,Math.min(1,(t-from)/(to-from)));
 return u*u*(3-2*u);
}

// Only the wing joints move. The pose, face and camera keep their registration.
export function phoenixFlight(p?:number){
 if(p===undefined||p<=0||p>=1)return;
 const spread=ease(.07,.29,p)*(1-ease(.78,.95,p));
 const phase=Math.PI*2*(p-.27)/.205;
 const flapping=ease(.23,.32,p)*(1-ease(.76,.865,p));
 const stroke=.5*(1-Math.cos(phase))*flapping+.42*(1-spread);
 return {spread,phase,flapping,stroke};
}
