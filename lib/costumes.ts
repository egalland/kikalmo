import assets from './costume-assets.json';
import maskAssets from './costume-mask-assets.json';
type CostumeLayout={features:number[];glasses:number[];masks:Record<string,number[]>};
type CostumeArt=Omit<(typeof assets)[number],'layout'|'visibleBounds'>&{integratedFacewear?:number;faceOverscan?:number;layout?:CostumeLayout;visibleBounds?:(typeof assets)[number]['bounds']};
export const COSTUME_IDS=[25,26,27,28,29,30,31,32,39,40,41,50,51,52,53,54,55,56,57,90,91,92,93,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,230,231,232,233,234,235,236,240,241,242,243,244,245,246,247,248] as const;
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
export function costumeIdentityFit(costume:ReturnType<typeof costumePlacement>,m:{forehead:number;chin:number;cheek:{left:number;width:number}},form?:{scaleX:number;scaleY:number}){
 if(!costume)return undefined;
 const height=m.chin-m.forehead,sx=form?.scaleX??1,sy=form?.scaleY??1;
 return {scale:(costume.faceOverscan??1)*Math.max(costume.faceWidth/(m.cheek.width*sx*.94),costume.faceHeight/(height*sy*.94)),centerX:128+(m.cheek.left+(m.cheek.width-1)/2-128)*sx,centerY:m.chin+((m.forehead+m.chin)/2-m.chin)*sy,clipX:128+(m.cheek.left-3-128)*sx,clipY:m.chin+(m.forehead-24-m.chin)*sy,clipWidth:(m.cheek.width+6)*sx,clipHeight:(height+48)*sy,sx,sy,chin:m.chin};
}

/** Keep eyes, mouth, nose and spectacles inside the measured aperture, independent of the skin-cover scale. */
export function costumeFeaturesTransform(costume:ReturnType<typeof costumePlacement>,fit:ReturnType<typeof costumeIdentityFit>,accessory:number){
 if(!costume||!fit)return undefined;
 const layout=costume.layout?.[[1,2].includes(accessory)?'glasses':'features'];
 if(!layout)return 'translate(128 128) scale(.80) translate(-128 -128)';
 const x=costume.x+layout[0]*costume.scale,y=costume.y+layout[1]*costume.scale,s=layout[2]*costume.scale;
 const cx=128+(fit.centerX+(x-128)/fit.scale-128)/fit.sx,cy=fit.chin+(fit.centerY+(y-122)/fit.scale-fit.chin)/fit.sy;
 return `translate(${cx} ${cy}) scale(${s/fit.scale/fit.sx} ${s/fit.scale/fit.sy}) translate(-128 -135)`;
}
