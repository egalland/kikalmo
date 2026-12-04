import assert from 'node:assert/strict';
import {test} from 'node:test';
import sharp from 'sharp';
import {costumePlacement,puppetPose,renderPuppet,renderPuppetMarkup} from '../scripts/puppet-render.mjs';

const costumes=[50,92,102,103,111,113];
const base={shape:0,hair:1,eyes:0,nose:1,mouth:0,accessory:0,outfit:0,color:'#80baff'};
const frame=puppetPose(0,0,'idle',0,0,false);

function markup(avatar){
 const svg=renderPuppetMarkup({...base,...avatar},frame,'moustache');
 const {costume}=avatar;
 if(costume===103||costume===111){
  const surface=svg.indexOf('class="puppet-costume"');
  assert.ok(surface>=0&&svg.indexOf('data-beard-infill="'+costume+'"')>surface,
   'The original chin patch must be covered even when the face is masked: '+costume);
 }
 return svg;
}

test('Costume moustaches follow the face below the nose, including with glasses',()=>{
 for(const costume of costumes)for(let shape=0;shape<6;shape++)for(const accessory of [0,1,2]){
  const svg=markup({costume,shape,accessory});
  const mouth=svg.indexOf('class="puppet-layer puppet-mouth"');
  const hair=svg.indexOf('data-costume-moustache="'+costume+'"');
  const nose=svg.indexOf('class="puppet-layer puppet-nose"');
  assert.equal((svg.match(/data-costume-moustache=/g)||[]).length,1,'One moustache per costume '+costume);
  assert.ok(mouth>=0&&mouth<hair&&hair<nose,'Mouth, moustache and nose stacking: '+[costume,shape,accessory]);
  if(accessory)assert.ok(svg.includes('data-default-accessory="'+accessory+'"'),'Glasses retained');
 }
});

test('Personal moustaches take precedence and face masks hide costume moustaches',()=>{
 for(const costume of costumes)for(let shape=0;shape<6;shape++){
  const personal=markup({costume,shape,accessory:5});
  assert.doesNotMatch(personal,/data-costume-moustache=/);
  assert.equal((personal.match(/data-default-accessory="5"/g)||[]).length,1);
  for(const facewear of [94,95,96]){
   const masked=markup({costume,shape,facewear});
   assert.doesNotMatch(masked,/data-costume-moustache=/);
   assert.match(masked,/puppet-facewear|data-integrated-facewear=/);
  }
 }
 assert.doesNotMatch(markup({costume:104}),/data-costume-moustache=|data-beard-infill=/);
});

test('The visible moustache sits between the nose and mouth, never on the chin',async()=>{
 const size=256;
 const raster=svg=>sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
 for(const costume of costumes)for(const accessory of [0,1]){
  const svg=renderPuppet({...base,costume,accessory},frame,'lip-fit','idle',size);
  const hidden=svg.replace('data-costume-moustache=', 'display="none" data-costume-moustache=');
  const [withHair,withoutHair]=await Promise.all([raster(svg),raster(hidden)]);
  let count=0,sumX=0,sumY=0;
  for(let i=0;i<withHair.length;i+=4){
   if(Math.max(...[0,1,2].map(c=>Math.abs(withHair[i+c]-withoutHair[i+c])))<12)continue;
   count++;sumX+=(i/4)%size+.5;sumY+=Math.floor(i/4/size)+.5;
  }
  assert.ok(count>40,'The moustache has to be visible in the rendered image: '+costume);
  // Convert the centre of the changed pixels back to the facial coordinate system.
  const c=costumePlacement(costume),stage=c.stage;
  const scale=Math.min(size/stage.width,size/stage.height);
  const [x,y,s]=c.layout[accessory?'glasses':'features'];
  const localX=128+((stage.x+(sumX/count-(size-stage.width*scale)/2)/scale-c.x)/c.scale-x)/s;
  const localY=135+((stage.y+(sumY/count-(size-stage.height*scale)/2)/scale-c.y)/c.scale-y)/s;
  assert.ok(Math.abs(localX-128)<12&&localY>133&&localY<166,
   'Expected a centred upper-lip moustache for '+costume+', got '+[localX,localY]);
 }
});
