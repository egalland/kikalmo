import morphologies from './puppet-morphologies.json';
export const PUPPET_STAGE=morphologies.stage;
export function morphology(shape:number,body:number){return morphologies.shapes[shape*3+body];}
/** Width of the scalp at the contact line, excluding the lower, wider ears/jaw. */
export function scalpWidth(shape:number,body:number,y:number){
 const m=morphology(shape,body);let left=128,right=128;
 while(left>0&&(m.tops[left-1]??Infinity)<=y)left--;
 while(right<255&&(m.tops[right+1]??Infinity)<=y)right++;
 return right-left+1;
}
/** Register the inner hairline, rather than the edge of the transparent canvas. */
export function premiumHairPlacement(shape:number,body:number,asset:{key:string;width:number;height:number;hairline:number}){
 const m=morphology(shape,body),line=Math.min(m.forehead+23,76),scalp=scalpWidth(shape,body,line+20);
 const width=asset.key==='braids'?Math.max(scalp*1.15+30,m.cheek.width*1.36):scalp*1.35+12,scale=width/asset.width;
 // Keep braid tips at the collar even on a long, narrow face.
 const scaleY=asset.key==='braids'?(m.chin+24-line)/(asset.height-asset.hairline):scale;
 return {x:128-width/2,y:line-asset.hairline*scaleY,width,height:asset.height*scaleY};
}
/** Seat the band above the brow; register its opening, not the centre of an asymmetric canvas. */
export function headwearPlacement(shape:number,body:number,asset:{width:number;height:number},anchor:{width:number;y:number;depth:number;x?:number},form?:{scaleX:number;scaleY:number}){
 const m=morphology(shape,body),line=Math.min(m.forehead+anchor.depth,80),scale=(scalpWidth(shape,body,line)+16)*(form?.scaleX??1)/anchor.width,width=asset.width*scale;
 const contact=m.chin+(line-m.chin)*(form?.scaleY??1);
 return {x:128-(anchor.x??asset.width/2)*scale,y:contact-anchor.y*scale,width,height:asset.height*scale};
}
export function outfitPlacement(shape:number,body:number){const m=morphology(shape,body);const scaleX=Math.max(190,Math.min(242,m.cheek.width*1.65))/232;return {x:128-128*scaleX,y:m.chin-5-82,scaleX,scaleY:1};}
/** Position identity accessories on face/neck landmarks instead of arbitrary offsets. */
export function accessoryTarget(col:number,shape:number,body:number){
 const m=morphology(shape,body);
 if(col===3)return {x:m.brow.right-3,y:m.forehead+25,width:38,height:38};
 if(col===4)return {x:128,y:142,width:m.cheek.width*.68,height:20};
 if(col===5)return {x:128,y:150,width:Math.max(66,Math.min(86,m.jaw.width*.64)),height:30};
 if(col===6)return {x:128,y:m.chin+30,width:92,height:68};
 return {x:128,y:110,width:Math.max(138,Math.min(151,m.bounds.width*.79)),height:64};
}
