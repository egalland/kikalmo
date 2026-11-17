import CollectionArt,{collectionAccessoryBounds,type Costume as CollectionCostume} from './CollectionArt';
import {COSMETICS} from '../../lib/cosmetics';
import {morphology,headwearPlacement} from '../../lib/puppet-morphology';
import {facewearPlacement,type FaceForm} from '../../lib/facewear';
import assets from '../../lib/accessory-assets.json';
import CrownLayers from './CrownLayers';

const variants:Record<number,string>={2:'hue-rotate(210deg)',4:'hue-rotate(180deg)',6:'sepia(1) saturate(2) brightness(1.8)',8:'sepia(1) saturate(2) hue-rotate(300deg) brightness(.9)',10:'hue-rotate(245deg)',12:'hue-rotate(210deg)',16:'hue-rotate(186deg)',18:'grayscale(.7) sepia(.3) hue-rotate(160deg) brightness(1.18)',20:'hue-rotate(135deg) saturate(.65) brightness(1.05)',22:'hue-rotate(300deg)',24:'hue-rotate(225deg)',45:'hue-rotate(120deg)',46:'hue-rotate(245deg)',47:'sepia(.8) saturate(2)',59:'hue-rotate(320deg) saturate(.65)',62:'sepia(.9) saturate(2.2) brightness(.85)',63:'hue-rotate(140deg) saturate(.5) brightness(1.4)',65:'grayscale(.7) brightness(1.4)',69:'hue-rotate(125deg)',70:'hue-rotate(345deg)',73:'sepia(.6) saturate(1.5)'};
// Source-pixel landmarks of the opening: brim/pompom dimensions are not head sizes.
const headFits:Record<string,{width:number;y:number;depth:number;x?:number}>={
 beanie:{width:420,y:500,depth:24},beret:{width:380,y:292,depth:20},
 top:{width:320,y:380,depth:20},pirate:{width:370,y:260,depth:20},
 wizard:{width:310,y:425,depth:20},witch:{width:300,y:360,depth:20},
 santahat:{width:320,x:168,y:340,depth:24},elfhat:{width:330,x:200,y:355,depth:24},
 crown:{width:445,y:332,depth:18},
};
const boxes:Record<string,{width:number;height:number;bottom?:number;top?:number}>={
 antlers:{width:220,height:170,bottom:85},snowflake:{width:48,height:48},candycane:{width:44,height:65},gift:{width:50,height:50},
 batbow:{width:105,height:58},pumpkinpin:{width:46,height:46},antenna:{width:210,height:190,top:-110},
 halo:{width:165,height:65,bottom:-44},bow:{width:100,height:65},star:{width:48,height:48},heart:{width:48,height:48},
};
function fittedHead(shape:number,body:number,form?:FaceForm){
 const m=morphology(shape,body),sx=form?.scaleX??1,sy=form?.scaleY??1,x=(n:number)=>128+(n-128)*sx,y=(n:number)=>m.chin+(n-m.chin)*sy;
 return {...m,forehead:y(m.forehead),bounds:{...m.bounds,left:x(m.bounds.left),top:y(m.bounds.top),width:m.bounds.width*sx,height:m.bounds.height*sy},cheek:{...m.cheek,left:x(m.cheek.left),right:x(m.cheek.right),width:m.cheek.width*sx}};
}
/** Actual rendered bounds are also used by the avatar viewport, including tall hats on wide faces. */
export function cosmeticHeadBounds(id:number|undefined,shape:number,body:number,form?:FaceForm){
 const custom=collectionAccessoryBounds(id,shape,body,form);if(custom)return custom;
 const item=COSMETICS.find(c=>c.id===id),asset=item&&assets.find(a=>a.key===item.kind);if(!item||!asset)return undefined;
 const m=fittedHead(shape,body,form),kind=item.kind;
 if(headFits[kind])return headwearPlacement(shape,body,asset,headFits[kind],form);
 if(kind==='headphones'){const width=m.bounds.width+38,top=m.forehead-40,bottom=m.forehead+(m.chin-m.forehead)*.61+36;return {x:128-width/2,y:top,width,height:bottom-top};}
 const box=boxes[kind];if(!box)return undefined;
 const scale=Math.min(box.width/asset.width,box.height/asset.height)*Math.max(.94,Math.min(1.12,m.cheek.width/120)),width=asset.width*scale,height=asset.height*scale;
 return {x:128-width/2,y:Math.max(-120,box.top!==undefined?m.forehead+box.top:m.forehead+(box.bottom||0)-height),width,height};
}
export default function CosmeticArt({id,shape,body,offsetY=0,layer='all',costumeFace,faceForm,costume}:{id?:number;shape:number;body:number;offsetY?:number;layer?:'all'|'rear'|'front';costumeFace?:{id:number;faceWidth:number;faceHeight:number};faceForm?:FaceForm;costume?:CollectionCostume}){
 if(id!==undefined&&id>=200&&id<=227)return <CollectionArt id={id} shape={shape} body={body} faceForm={faceForm} costume={costume} layer={layer}/>;
 const item=COSMETICS.find(c=>c.id===id);if(!item||['costume','premiumHair','premiumEyes','fabric'].includes(item.kind))return null;
 const m=fittedHead(shape,body,faceForm),kind=item.kind==='sparkles'?'star':item.kind==='snowfall'?'snowflake':item.kind;
 const asset=assets.find(a=>a.key===kind);if(!asset)return null;
 if(['anonymous','fsociety','darkarmy'].includes(kind)){
  const {url,x,y,width,height}=facewearPlacement(id,shape,body,costumeFace,faceForm)!;
  // The dark interior sits behind the approved transparent eye/mouth openings.
  return <g className="puppet-cosmetic puppet-facewear" data-cosmetic={item.id} data-material="felt-raster" data-facewear-fit={costumeFace?'costume':'head'} aria-hidden="true"><ellipse cx={x+width/2} cy={y+height*.54} rx={width*.33} ry={height*.36} fill="#171411"/><image href={url} x={x} y={y} width={width} height={height} preserveAspectRatio="xMidYMid meet"/></g>;
 }
 if(kind==='headphones'){
  const archWidth=m.bounds.width+38,earY=m.forehead+(m.chin-m.forehead)*.61;
  const cup=(side:'left'|'right')=>{const x=side==='left'?m.bounds.left+13:m.bounds.left+m.bounds.width-13;return <svg key={side} x={x-28} y={earY-36} width="56" height="72" viewBox={`${side==='left'?0:292} 245 220 266`} preserveAspectRatio="xMidYMid meet" overflow="hidden"><image href={asset.url} width={asset.width} height={asset.height}/></svg>;};
  return <g className="puppet-cosmetic" data-cosmetic={item.id} data-material="felt-raster" data-headphone-layer={layer} aria-hidden="true" style={{filter:variants[item.id]||undefined}}>
   {layer!=='front'&&<svg x={128-archWidth/2} y={m.forehead-40} width={archWidth} height={archWidth*310/512} viewBox="0 0 512 310" preserveAspectRatio="xMidYMid meet" overflow="hidden"><image href={asset.url} width={asset.width} height={asset.height}/></svg>}
   {layer!=='rear'&&[cup('left'),cup('right')]}
  </g>;
 }
 const image=(cx:number,cy:number,width:number,height:number,key?:number)=><image key={key} href={asset.url} x={cx-width/2} y={cy-height/2} width={width} height={height} preserveAspectRatio="xMidYMid meet"/>;
 let content;
 if(headFits[kind]){const fit=headwearPlacement(shape,body,asset,headFits[kind],faceForm);content=kind==='crown'?<CrownLayers url={asset.url} {...fit} sourceWidth={asset.width} sourceHeight={asset.height} sideY={388} centerY={332} layer={layer}/>:<image href={asset.url} {...fit} preserveAspectRatio="xMidYMid meet"/>;}
 else {
  const box=boxes[kind],scale=Math.min(box.width/asset.width,box.height/asset.height),headScale=['bow','star','heart','batbow','pumpkinpin','snowflake','candycane','gift'].includes(kind)?1:Math.max(.94,Math.min(1.12,m.cheek.width/120)),width=asset.width*scale*headScale,height=asset.height*scale*headScale;
  if(item.kind==='sparkles'||item.kind==='snowfall')content=[[-94,8,40],[96,46,34],[-99,128,26],[68,-44,28]].map(([x,y,size],i)=>image(128+x,m.forehead+y,size,size,i));
  else if((item.kind==='bow'||item.kind==='batbow'))content=image(128,m.chin+18,width,height);
  else if(item.kind==='star'||item.kind==='heart'||item.kind==='pumpkinpin'||['snowflake','candycane','gift'].includes(item.kind))content=image(182,m.chin+61,width,height);
  else {const top=Math.max(-120,box.top!==undefined?m.forehead+box.top:m.forehead+(box.bottom||0)-height);content=image(128,top+height/2,width,height);}
 }
 return <g className="puppet-cosmetic" data-cosmetic={item.id} data-material="felt-raster" transform={offsetY?`translate(0 ${offsetY})`:undefined} aria-hidden="true" style={{filter:variants[item.id]||undefined}}>{content}</g>;
}
