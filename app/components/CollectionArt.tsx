import assets from '../../lib/collection-accessories.json';
import {morphology,scalpWidth} from '../../lib/puppet-morphology';
import type {FaceForm} from '../../lib/facewear';
import CrownLayers from './CrownLayers';
const crownSeats:Record<number,{sideY:number;centerY:number}>={210:{sideY:420,centerY:393},226:{sideY:514,centerY:460}};
export type Costume={x:number;y:number;scale:number;bounds:{x:number;y:number;width:number;height:number}};
export function collectionAccessoryPlacement(id:number|undefined,shape:number,body:number,form?:FaceForm,costume?:Costume){
 const a=assets.find(a=>a.id===id);if(!a)return undefined;
 const m=morphology(shape,body),sx=form?.scaleX??1,sy=form?.scaleY??1;
 let scale:number,cx:number,cy:number;
 if(a.placement==='headwear'){
  const contact=a.headContact!,line=Math.min(m.forehead+(crownSeats[a.id]?18:24),80);
  scale=(scalpWidth(shape,body,line)+16)*sx/(contact.right-contact.left);
  return {...a,x:128-(contact.left+contact.right)/2*scale,y:m.chin+(line-m.chin)*sy-(crownSeats[a.id]?.centerY??contact.y)*scale,width:a.width*scale,height:a.height*scale};
 }
 const companion=a.placement==='companion';
 scale=Math.min((companion?84:54)/a.bounds.width,(companion?100:62)/a.bounds.height);
 if(costume){
  cx=costume.x+(costume.bounds.x+costume.bounds.width*(companion?.90:.69))*costume.scale;
  cy=costume.y+(costume.bounds.y+costume.bounds.height*(companion?.48:.80))*costume.scale;
 }else{cx=companion?128+m.cheek.width*sx*.56+25:182;cy=companion?m.chin+(m.forehead+53-m.chin)*sy:m.chin+61;}
 return {...a,x:cx-(a.bounds.x+a.bounds.width/2)*scale,y:cy-(a.bounds.y+a.bounds.height/2)*scale,width:a.width*scale,height:a.height*scale};
}
export function collectionAccessoryBounds(id:number|undefined,shape:number,body:number,form?:FaceForm,costume?:Costume){
 const a=collectionAccessoryPlacement(id,shape,body,form,costume);if(!a)return undefined;
 const s=a.width/a.sourceWidth;
 return {x:a.x+a.bounds.x*s,y:a.y+a.bounds.y*s,width:a.bounds.width*s,height:a.bounds.height*s};
}
export function collectionRearHeadwear(id:number|undefined){return !!(id&&crownSeats[id])||!!assets.find(a=>a.id===id)?.rearVeil;}
export default function CollectionArt({id,shape,body,faceForm,costume,layer='all'}:{id?:number;shape:number;body:number;faceForm?:FaceForm;costume?:Costume;layer?:'all'|'rear'|'front'}){
 const a=collectionAccessoryPlacement(id,shape,body,faceForm,costume);if(!a)return null;
 if(crownSeats[a.id])return <g className="puppet-cosmetic collection-accessory" data-cosmetic={id} data-collection-accessory="headwear" data-headwear-layer={layer}><CrownLayers url={a.url} x={a.x} y={a.y} width={a.width} height={a.height} sourceWidth={a.sourceWidth} sourceHeight={a.sourceHeight} {...crownSeats[a.id]} layer={layer}/></g>;
 if(a.rearVeil&&layer!=='all'){
  const scale=a.width/a.sourceWidth,line=a.y+(a.headContact?.y??a.sourceHeight)*scale;
  const y=layer==='rear'?line:a.y,height=layer==='rear'?a.y+a.height-line:line-a.y;
  return <svg data-cosmetic={id} data-collection-accessory={a.placement} data-headwear-layer={layer} x={a.x} y={y} width={a.width} height={height} viewBox={`${a.x} ${y} ${a.width} ${height}`} overflow="hidden" aria-hidden="true"><image href={a.url} x={a.x} y={a.y} width={a.width} height={a.height} preserveAspectRatio="xMidYMid meet"/></svg>;
 }
 return <g className={'puppet-cosmetic collection-accessory collection-'+a.placement} data-cosmetic={id} data-material="felt-raster" data-collection-accessory={a.placement} aria-hidden="true"><image href={a.url} x={a.x} y={a.y} width={a.width} height={a.height} preserveAspectRatio="xMidYMid meet"/></g>;
}
