import framing from './avatar-framing.json';
import {PREMIUM_FACE_FORMS,type Avatar} from './profile';
type Box=[number,number,number,number];
type CostumeBounds={x:number;y:number;width:number;height:number};
const table=framing as unknown as Record<string,Record<string,Box|null>>;
/** Same visible silhouette height, independently of transparent canvas or rarity. */
export function uniformAvatarStage(a:Avatar,costume?:{x:number;y:number;scale:number;bounds:CostumeBounds;visibleBounds?:CostumeBounds},adornmentOffset=0,facewear?:{x:number;y:number;width:number;height:number},headwear?:{x:number;y:number;width:number;height:number},adornment?:{x:number;y:number;width:number;height:number}){
 const boxes:Box[]=[];const add=(box:Box|null|undefined,dy=0)=>{if(box)boxes.push([box[0],box[1]+dy,box[2],box[3]]);};
 if(costume){
  // Ignore near-transparent edge pixels when matching the visible silhouette.
  const {x,y,width,height}=costume.visibleBounds??costume.bounds;
  add([costume.x+x*costume.scale,costume.y+y*costume.scale,width*costume.scale,height*costume.scale]);
 }else{
  add(table.body[a.shape+':'+a.outfit]);
  const form=a.premiumFace?PREMIUM_FACE_FORMS[a.premiumFace]:undefined,head=table.head[String(a.shape)]!;
  const addHead=(box:Box|null|undefined)=>{if(!box)return;if(!form){add(box);return;}const chin=head[1]+head[3]-1;add([128+(box[0]-128)*form.scaleX,chin+(box[1]-chin)*form.scaleY,box[2]*form.scaleX,box[3]*form.scaleY]);};
  addHead(head);
  if(a.accessory===6)add(table.accessory[a.shape+':'+a.accessory]);else addHead(table.accessory[a.shape+':'+a.accessory]);
  // A cap hides short hair; do not reserve empty space for the covered hairstyle.
  const cap=[1,2,3,4,5,6,7,8,17,18,21,22,42,45,58,59,60,62,63,64,65].includes(a.headwear||0);
  if(!cap||a.hair===5||a.premiumHair===34)addHead(table.hair[a.shape+':'+(a.premiumHair?'p'+a.premiumHair:a.hair)]);
  if(headwear)add([headwear.x,headwear.y,headwear.width,headwear.height]);else if(a.headwear)addHead(table.shop[a.shape+':'+a.headwear]);
  if(facewear)add([facewear.x,facewear.y,facewear.width,facewear.height]);else if(a.facewear)addHead(table.shop[a.shape+':'+a.facewear]);
 }
 if(adornment)add([adornment.x,adornment.y,adornment.width,adornment.height]);else if(a.adornment)add(table.shop[a.shape+':'+a.adornment],adornmentOffset);
 const left=Math.min(...boxes.map(b=>b[0])),top=Math.min(...boxes.map(b=>b[1])),right=Math.max(...boxes.map(b=>b[0]+b[2])),bottom=Math.max(...boxes.map(b=>b[1]+b[3]));
 const height=Math.max(bottom-top,(right-left)/1.04)*1.09,width=height*1.04;
 return {x:(left+right-width)/2,y:(top+bottom-height)/2,width,height};
}
