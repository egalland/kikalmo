import assets from './costume-assets.json';
export const COSTUME_IDS=[25,26,27,28,29,30,31,32,39,40,41,50,51,52,53,54,55,56,57] as const;
export function costumeAsset(id?:number){return assets.find(asset=>asset.id===id);}
/** Uniform asset scale: no stretching of the felt, regardless of the original sprite size. */
export function costumePlacement(id?:number){
 const asset=costumeAsset(id);if(!asset)return undefined;
 const scale=Math.min(460/asset.bounds.height,480/asset.bounds.width);
 const x=128-(asset.face.x+asset.face.width/2)*scale,y=122-(asset.face.y+asset.face.height/2)*scale;
 // Centre the visible silhouette, not the source canvas or another costume's face position.
 const centerX=x+(asset.bounds.x+asset.bounds.width/2)*scale;
 const centerY=y+(asset.bounds.y+asset.bounds.height/2)*scale;
 const stage={x:centerX-250,y:centerY-240,width:500,height:480};
 return {...asset,stage,scale,x:128-(asset.face.x+asset.face.width/2)*scale,y:122-(asset.face.y+asset.face.height/2)*scale,renderWidth:asset.width*scale,renderHeight:asset.height*scale,faceWidth:asset.face.width*scale,faceHeight:asset.face.height*scale,faceScale:Math.min(asset.face.width*scale/150,asset.face.height*scale/160)*.96};
}
