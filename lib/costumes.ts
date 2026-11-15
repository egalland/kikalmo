import assets from './costume-assets.json';
import maskAssets from './costume-mask-assets.json';
type CostumeArt=(typeof assets)[number]&{integratedFacewear?:number};
export const COSTUME_IDS=[25,26,27,28,29,30,31,32,39,40,41,50,51,52,53,54,55,56,57,90,91,92,93,97,98,99] as const;
export function costumeAsset(id?:number,facewear?:number):CostumeArt|undefined{return maskAssets.find(asset=>asset.id===id&&asset.integratedFacewear===facewear)||assets.find(asset=>asset.id===id);}
/** Uniform asset scale: no stretching of the felt, regardless of the original sprite size. */
export function costumePlacement(id?:number,facewear?:number){
 const asset=costumeAsset(id,facewear);if(!asset)return undefined;
 const scale=Math.min(460/asset.bounds.height,480/asset.bounds.width);
 const x=128-(asset.face.x+asset.face.width/2)*scale,y=122-(asset.face.y+asset.face.height/2)*scale;
 // Centre the visible silhouette, not the source canvas or another costume's face position.
 const centerX=x+(asset.bounds.x+asset.bounds.width/2)*scale;
 const centerY=y+(asset.bounds.y+asset.bounds.height/2)*scale;
 const stage={x:centerX-250,y:centerY-240,width:500,height:480};
 return {...asset,stage,scale,x:128-(asset.face.x+asset.face.width/2)*scale,y:122-(asset.face.y+asset.face.height/2)*scale,renderWidth:asset.width*scale,renderHeight:asset.height*scale,faceWidth:asset.face.width*scale,faceHeight:asset.face.height*scale,faceScale:Math.min(asset.face.width*scale/150,asset.face.height*scale/160)*.96};
}

/** Fill the opening with facial skin rather than fitting the ears inside the hood. */
export function costumeIdentityFit(costume:ReturnType<typeof costumePlacement>,m:{forehead:number;chin:number;cheek:{left:number;width:number}}){
 if(!costume)return undefined;
 const height=m.chin-m.forehead;
 return {scale:Math.max(costume.faceWidth/(m.cheek.width*.94),costume.faceHeight/(height*.94)),centerX:m.cheek.left+(m.cheek.width-1)/2,centerY:(m.forehead+m.chin)/2,clipX:m.cheek.left-3,clipY:m.forehead-24,clipWidth:m.cheek.width+6,clipHeight:height+48};
}
