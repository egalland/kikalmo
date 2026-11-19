import assets from './accessory-assets.json';
import {COSMETICS} from './cosmetics';
import {morphology} from './puppet-morphology';
import registration from './facewear-registration.json';

type CostumeFace={id:number;faceWidth:number;faceHeight:number};
// Register the face plate itself. The oni's horns and ears extend beyond it.
const plates:Record<string,{x:number;y:number;width:number;height:number}>=registration.plates;
const costumeFits=registration.costumes as Record<string,Record<string,number[]>>;
export function facewearPlacement(id:number|undefined,shape:number,body:number,costume?:CostumeFace){
 const item=COSMETICS.find(c=>c.id===id),plate=item&&plates[item.kind];
 const asset=plate&&assets.find(a=>a.key===item!.kind);if(!asset||!plate)return undefined;
 // Cover the actual opening with the face plate. Horns and outer edges may
 // continue behind the hood; fitting the entire sprite leaves a ring of skin.
 if(costume){
  const box=costumeFits[costume.id]?.[item!.kind]||[-plate.x/plate.width,-plate.y/plate.height,1/plate.width,1/plate.height];
  return {url:asset.url,x:128-costume.faceWidth/2+box[0]*costume.faceWidth,y:122-costume.faceHeight/2+box[1]*costume.faceHeight,width:box[2]*costume.faceWidth,height:box[3]*costume.faceHeight};
 }
 const m=morphology(shape,body);
 // Fit width and height independently: a broad puppet must not acquire a long,
 // narrow face just because the original mask was photographed on an oval head.
 const faceWidth=Math.max(m.brow.width,m.cheek.width,m.jaw.width)*1.18+8;
 const faceHeight=m.chin-m.forehead+8;
 const cx=m.cheek.left+(m.cheek.width-1)/2;
 const top=m.forehead-4;
 const width=faceWidth/plate.width,height=faceHeight/plate.height;
 return {url:asset.url,x:cx-(plate.x+plate.width/2)*width,y:top-plate.y*height,width,height};
}
