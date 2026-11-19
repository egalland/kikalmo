import assets from './accessory-assets.json';
import {COSMETICS} from './cosmetics';
import {morphology} from './puppet-morphology';

type CostumeFace={id:number;faceWidth:number;faceHeight:number;x?:number;y?:number;scale?:number;layout?:{masks:Record<string,number[]>}};
// Register the face plate itself. The oni's horns and ears extend beyond it.
const plates:Record<string,{x:number;y:number;width:number;height:number}>={anonymous:{x:0,y:0,width:1,height:1},fsociety:{x:0,y:0,width:1,height:1},darkarmy:{x:.11,y:.18,width:.78,height:.82}};
export type FaceForm={scaleX:number;scaleY:number};
export function facewearPlacement(id:number|undefined,shape:number,body:number,costume?:CostumeFace,form?:FaceForm){
 const item=COSMETICS.find(c=>c.id===id),plate=item&&plates[item.kind];
 const asset=plate&&assets.find(a=>a.key===item!.kind);if(!asset||!plate)return undefined;
 // One scale for both axes: the approved face, eyes and mouth keep their shape.
 // The hood's dark lining fills the space around a portrait-shaped mask.
 if(costume){
  const fitted=costume.layout?.masks[String(id)];
  if(fitted&&costume.scale!==undefined&&costume.x!==undefined&&costume.y!==undefined){const scale=fitted[2]*costume.scale;return {url:asset.url,x:costume.x+fitted[0]*costume.scale,y:costume.y+fitted[1]*costume.scale,width:asset.width*scale,height:asset.height*scale};}
  const scale=Math.min(costume.faceWidth/(asset.width*plate.width),costume.faceHeight*1.1/(asset.height*plate.height));
  const width=asset.width*scale,height=asset.height*scale;
  return {url:asset.url,x:128-(plate.x+plate.width/2)*width,y:122-(plate.y+plate.height/2)*height,width,height};
 }
 const m=morphology(shape,body);
 const faceWidth=(Math.max(m.brow.width,m.cheek.width,m.jaw.width)*1.05+6)*(form?.scaleX??1);
 const faceHeight=(m.chin-m.forehead+8)*(form?.scaleY??1);
 const cx=128+(m.cheek.left+(m.cheek.width-1)/2-128)*(form?.scaleX??1);
 const centerY=m.chin+((m.forehead+m.chin)/2-m.chin)*(form?.scaleY??1);
 // Bare heads have no hood to clip the mask. Fit its whole silhouette, including
 // horns, ears and chin, in the face box instead of enlarging a cropped plate.
 const scale=Math.min(faceWidth/asset.width,faceHeight/asset.height);
 const width=asset.width*scale,height=asset.height*scale;
 return {url:asset.url,x:cx-width/2,y:centerY-height/2,width,height};
}
