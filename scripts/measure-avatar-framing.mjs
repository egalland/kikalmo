// Measure real alpha per layer. Runtime combines these small boxes without image reads.
import {readFileSync,writeFileSync} from 'node:fs';
import ts from 'typescript';
import sharp from 'sharp';
import {renderPuppet,puppetPose} from './puppet-render.mjs';
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const {COSMETICS}=await import(uri(ts.transpileModule(readFileSync('lib/cosmetics.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022}}).outputText));
const {shopSlot,DEFAULT_AVATAR}=await import(uri(ts.transpileModule(readFileSync('lib/profile.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022}}).outputText));
const facewearOnly=process.argv.includes('--only-facewear');
const root='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-150 -200 600 650" width="600" height="650">';
function layers(svg,predicate){const tags=/<\/?([\w:-]+)\b[^>]*>/g;let out='',m;while((m=tags.exec(svg))){if(m[0][1]==='/'||!predicate(m[0]))continue;const start=m.index;let depth=1,n;while(depth&&(n=tags.exec(svg))){if(n[0][1]==='/')depth--;else if(!n[0].endsWith('/>'))depth++;}out+=svg.slice(start,tags.lastIndex);}return out;}
async function box(avatar,kind){const svg=renderPuppet(avatar,puppetPose(0,0,'idle',0,0,false),'framing','idle',256);let content=svg.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');if(kind)content=layers(svg,t=>kind==='shop'?/class="puppet-cosmetic(?:[ "])/.test(t):kind==='torso'?/class="[^"]*puppet-(neck|outfit)\b/.test(t):new RegExp('class="[^"\\n]*\\b'+kind+'\\b').test(t));if(!content)return null;const {data,info}=await sharp(Buffer.from(root+content+'</svg>')).ensureAlpha().raw().toBuffer({resolveWithObject:true});let left=info.width,top=info.height,right=-1,bottom=-1;for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){if(data[(y*info.width+x)*4+3]<12)continue;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}return right<0?null:[left-150,top-200,right-left+1,bottom-top+1];}
const heads=JSON.parse(readFileSync('lib/puppet-morphologies.json','utf8')).shapes.filter((_,i)=>i%3===0);
const table=facewearOnly?JSON.parse(readFileSync('lib/avatar-framing.json','utf8')):{body:{},hair:{},accessory:{},shop:{},head:Object.fromEntries(heads.map((m,i)=>[i,[m.bounds.left,m.bounds.top,m.bounds.width,m.bounds.height]]))};
for(let shape=0;shape<6;shape++){
 const base={...DEFAULT_AVATAR,shape,hair:0,accessory:0};
 if(!facewearOnly){
 for(let outfit=0;outfit<6;outfit++)table.body[shape+':'+outfit]=await box({...base,outfit},'torso');
 for(let hair=1;hair<8;hair++)table.hair[shape+':'+hair]=await box({...base,hair},'puppet-hair');
 for(const premiumHair of [33,34,35])table.hair[shape+':p'+premiumHair]=await box({...base,premiumHair},'puppet-hair');
 for(let accessory=1;accessory<7;accessory++)table.accessory[shape+':'+accessory]=await box({...base,accessory},'puppet-accessory');
 }
 for(const item of COSMETICS){const slot=shopSlot(item.id);if(!(facewearOnly?['facewear']:['headwear','adornment','facewear']).includes(slot))continue;table.shop[shape+':'+item.id]=await box({...base,[slot]:item.id},'shop');}
}
writeFileSync('lib/avatar-framing.json',JSON.stringify(table)+'\n');console.log('Measured avatar framing boxes:',Object.values(table).reduce((n,t)=>n+Object.keys(t).length,0));
