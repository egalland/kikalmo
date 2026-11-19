import assets from './accessory-assets.json';
import {COSMETICS} from './cosmetics';
import {morphology} from './puppet-morphology';

type CostumeFace={faceWidth:number;faceHeight:number};
// Register the face plate itself. The oni's horns and ears extend beyond it.
const plates:Record<string,{x:number;y:number;width:number;height:number}>={
 anonymous:{x:0,y:0,width:1,height:1},
 fsociety:{x:0,y:0,width:1,height:1},
 darkarmy:{x:.11,y:.18,width:.78,height:.82},
};
export function facewearPlacement(id:number|undefined,shape:number,body:number,costume?:CostumeFace){
 const item=COSMETICS.find(c=>c.id===id),plate=item&&plates[item.kind];
 const asset=plate&&assets.find(a=>a.key===item!.kind);if(!asset||!plate)return undefined;
 const m=morphology(shape,body);
 // Fit width and height independently: a broad puppet must not acquire a long,
 // narrow face just because the original mask was photographed on an oval head.
 const faceWidth=costume?costume.faceWidth*1.08:Math.max(m.brow.width,m.cheek.width,m.jaw.width)*1.18+8;
 const faceHeight=costume?Math.max(costume.faceHeight*1.1,costume.faceWidth):m.chin-m.forehead+8;
 const cx=costume?128:m.cheek.left+(m.cheek.width-1)/2;
 const top=costume?122-faceHeight/2:m.forehead-4;
 const width=faceWidth/plate.width,height=faceHeight/plate.height;
 return {url:asset.url,x:cx-(plate.x+plate.width/2)*width,y:top-plate.y*height,width,height};
}
