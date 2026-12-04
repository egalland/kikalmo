import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {
  renderPuppet, renderPuppetMarkup, puppetPose, costumePlacement, costumeIdentityFit,
  costumeFeaturesTransform, ultimateSpritePose, spriteUrls, ULTIMATE_SPRITE_IDS,
} from '../scripts/puppet-render.mjs';

const ids = [90, 91, 92, 93, 162, 163, 164, 165, 233, 234];
assert.deepEqual([...ULTIMATE_SPRITE_IDS].sort((a,b) => a-b), ids);
const morphs = JSON.parse(readFileSync('lib/puppet-morphologies.json','utf8')).shapes;
const maskAssets = JSON.parse(readFileSync('lib/accessory-assets.json','utf8'));
const forms = [
  ...Array.from({length:6}, (_,shape) => ({shape, scaleX:1, scaleY:1})),
  {shape:0, scaleX:1.2, scaleY:.88}, {shape:2, scaleX:.81, scaleY:1.08},
  {shape:3, scaleX:1.16, scaleY:1.03}, {shape:1, scaleX:1.16, scaleY:.92},
];
const base = {shape:0, hair:1, eyes:0, nose:1, mouth:0, accessory:0, outfit:0, color:'#f8d779'};
const rest = puppetPose(0,0,'idle',0,0,false);
const size = 180;
let rasters = 0, combinations = 0, masks = 0;

async function checkSheet(url) {
  const source = sharp('public'+url);
  const {width,height,hasAlpha} = await source.metadata();
  assert.ok(hasAlpha && width===height && width%4===0, 'Expected 4 × 4 transparent sprites in '+url);
  const alpha = await source.extractChannel('alpha').raw().toBuffer();
  const side = width/4, silhouettes = new Set();
  for (let cell=0;cell<16;cell++) {
    const left = cell%4*side, top = Math.floor(cell/4)*side;
    const mask = Buffer.alloc(side*side);
    for (let y=0;y<side;y++) for (let x=0;x<side;x++) {
      if (alpha[(top+y)*width+left+x]<64) continue;
      if (!x || !y || x===side-1 || y===side-1) assert.fail(url+' clips cell '+cell);
      mask[y*side+x] = 1;
    }
    assert.ok(mask.includes(1),url+' has an empty cell '+cell);
    silhouettes.add(mask.toString('base64'));
  }
  assert.equal(silhouettes.size,16,url+' repeats a silhouette instead of articulating it');
}

function changedPixels(a,b) {
  let count = 0;
  for (let p=0;p<a.length;p+=4) {
    for (let c=0;c<3;c++) {
      // Compare premultiplied colour to ignore RGB noise in transparent pixels.
      if (Math.abs(a[p+c]*a[p+3]-b[p+c]*b[p+3])>12*255) {
        count++;
        break;
      }
    }
  }
  return count;
}

async function raster(value, time, sizing, moving = true) {
  // Hold the expression fixed so that blinking cannot make a frozen effect pass.
  const svg = renderPuppet(value, rest, 'surface', 'preview', size, sizing, time, moving);
  const label = value.costume+' '+sizing+' at '+time+' ms';
  assert.ok(!/href="\/puppets\/|base64,undefined|base64,"/.test(svg), label+' has an unresolved image');
  const {data,info} = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,size);
  assert.equal(info.height,size);
  for (let n=0; n<size; n++) {
    for (const p of [n,(size-1)*size+n,n*size,n*size+size-1]) {
      assert.ok(data[p*4+3]<12, label+' clips at the frame edge');
    }
  }
  if (moving && time===1400) {
    // Keep the aura, jewellery and shared particles. Only remove the main
    // <use> references, so a broken link to the actual textile cannot pass.
    const without = svg.replaceAll(/<use href="#surface-wool-0"(?:\/>|><\/use>)/g,'');
    const control = await sharp(Buffer.from(without)).ensureAlpha().raw().toBuffer();
    assert.ok(changedPixels(data,control)>30,label+' missing main textile artwork');
  }
  rasters++;
  return data;
}

function registration(svg,costume) {
  const anchor = svg.match(/<g\b[^>]*data-ultimate-anchor="\d+"[^>]*>/)?.[0];
  assert.ok(anchor?.includes('data-ultimate-anchor="'+costume.id+'"'));
  assert.doesNotMatch(anchor, /\btransform[=:]/);
  assert.match(svg, /data-frames="0,/, 'Breathing must not shift a costumed head');
  assert.doesNotMatch(svg, /NaN|Infinity|data-sprite-frame|puppet-costume ultimate-sprite/);
  const images = svg.match(/<image\b[^>]*class="puppet-costume"[^>]*>/g);
  assert.equal(images?.length,1);
  const image = images[0];
  assert.ok(image.includes('data-costume="'+costume.id+'"') && image.includes('href="'+costume.url+'"'));
  const face = svg.match(/<g\b[^>]*data-costume-face-fit="[^"]+"[^>]*>/)?.[0];
  const features = svg.match(/<g\b[^>]*class="puppet-facial-features"[^>]*>/)?.[0];
  if (costume.integratedFacewear) {
    assert.match(image,/data-integrated-facewear="96"/);
    assert.doesNotMatch(svg,/puppet-cosmetic puppet-facewear|puppet-hood-lining|data-costume-face-fit/);
  } else {
    assert.ok(face && features);
    const mask = svg.match(/<mask\b[^>]*-face-window"[^>]*>[\s\S]*?<\/mask>/)?.[0];
    assert.ok(mask?.includes('href="'+costume.url+'"'), 'The mask must use the same still as the costume');
  }
  // A static image can still jump when an enclosing group or the camera changes.
  const groups = [];
  for (const [tag] of svg.slice(0,svg.indexOf(image)).matchAll(/<\/?g\b[^>]*>/g)) {
    if (tag.startsWith('</')) groups.pop();
    else if (!tag.endsWith('/>')) groups.push(tag);
  }
  assert.ok(groups.includes(anchor));
  return {viewBox:svg.match(/<svg\b[^>]*viewBox="([^"]+)"/)[1], groups, image, face, features};
}

async function checkFaces(costume) {
  const {data,info} = await sharp('public'+costume.url).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const clear = (x,y) => {
    x = Math.round(x);
    y = Math.round(y);
    return x>=0 && y>=0 && x<info.width && y<info.height && data[(y*info.width+x)*4+3]<40;
  };
  const landmarks = [[-48,-40],[48,-40],[-48,-5],[48,-5],[-45,18],[45,18],[-45,48],[45,48]];
  // Only the native still now defines the aperture, including during the gesture.
  for (const form of forms) for (let body=0; body<3; body++) {
    const m = morphs[form.shape*3+body];
    const fit = costumeIdentityFit(costume,m,form);
    for (const accessory of [0,1]) {
      const transform = costumeFeaturesTransform(costume,fit,accessory);
      const [cx,cy,sx,sy] = transform.match(/[-+]?(?:\d*\.)?\d+(?:e[-+]?\d+)?/gi).map(Number);
      assert.ok(Math.abs(sx*form.scaleX-sy*form.scaleY)<1e-8, 'Facial features distorted');
      for (const [dx,dy] of landmarks) {
        const hx = 128+(cx+dx*sx-128)*form.scaleX, hy = m.chin+(cy+dy*sy-m.chin)*form.scaleY;
        const wx = 128+(hx-fit.centerX)*fit.scale, wy = 122+(hy-fit.centerY)*fit.scale;
        assert.ok(clear((wx-costume.x)/costume.scale,(wy-costume.y)/costume.scale), costume.key+' hides a feature');
      }
      combinations++;
    }
  }
  for (const facewear of [94,95,96]) {
    const asset = maskAssets.find(x=>x.key===({94:'anonymous',95:'fsociety',96:'darkarmy'})[facewear]);
    const [x,y,s] = costume.layout.masks[facewear];
    for (const [px,py] of [[.3,.37],[.7,.37],[.5,.7]]) {
      assert.ok(clear(x+asset.width*s*px,y+asset.height*s*py),costume.key+' obscures mask '+facewear);
    }
    const equipped = costumePlacement(costume.id,facewear);
    const value = {...base,costume:costume.id,premiumFace:80,facewear};
    const markup = moving=>renderPuppetMarkup(value,rest,'mask','preview',size,'uniform',1500,moving);
    const active = markup(true);
    assert.deepEqual(registration(active,equipped),registration(markup(false),equipped));
    assert.match(active,/data-textile-frame=/);
    if (costume.id===93 && facewear===96) assert.equal(equipped.key,'foxmageoni');
    else assert.match(active,/puppet-cosmetic puppet-facewear/);
    await raster(value,1500,'uniform');
    masks++;
  }
}

const sheets = new Set();
const wingFrames = {left:new Set(), right:new Set()};
const wingTransforms = new Map();
const primaryFrames = {left:new Set(), right:new Set()};
function checkWings(svg) {
  const wings = [...svg.matchAll(/<g\b[^>]*data-wing="(left|right)"[^>]*>/g)];
  if (!wings.length) return;
  assert.deepEqual(wings.map(m=>m[1]).sort(),['left','right']);
  for (const [tag,side] of wings) {
    // A fixed mirror is fine. Articulation must come from the actual cells.
    const transform = tag.match(/\btransform="([^"]+)"/)?.[1] ?? '';
    if (!wingTransforms.has(side)) wingTransforms.set(side,transform);
    assert.equal(transform,wingTransforms.get(side),'Wing joint moved');
    // Both neighbours stay mounted. Only count a cell at a visible opacity.
    const section = svg.slice(svg.indexOf(tag)+tag.length).split(/<g data-wing=|<mask /)[0];
    const layers = [...section.matchAll(/<g opacity="([^"]+)"><svg data-textile-frame="(\d+)"[^>]*><use href="#wings-wool-([02])"/g)];
    assert.equal(layers.length,4,side+' wing needs two independently exposed layers');
    for (const [,opacity,frame,sheet] of layers) {
      if (Number(opacity)>.48) (sheet==='0'?primaryFrames:wingFrames)[side].add(Number(frame));
    }
  }
}

assert.deepEqual(spriteUrls(25),[]);
assert.equal(ultimateSpritePose(costumePlacement(25),1000,'preview',true),undefined);
for (const id of ids) {
  const costume = costumePlacement(id), value = {...base,costume:id};
  const urls = spriteUrls(id);
  assert.ok(urls.length>0 && urls.length===new Set(urls).size, 'Preload each sheet just once for '+id);
  for (const url of urls) {
    assert.match(url,/^\/puppets\/ultimate-sprites\/[\w-]+\.webp$/);
    if (sheets.has(url)) continue;
    await checkSheet(url);
    sheets.add(url);
  }
  await checkFaces(costume);
  assert.equal(ultimateSpritePose(costume,500,'victory',false),undefined);
  const gesture = seed=>ultimateSpritePose(costume,1480,'preview',true,seed);
  assert.ok(gesture(0));
  assert.deepEqual(gesture(11),gesture(11),'Animation must not flicker when the same time is rendered twice');
  assert.notDeepEqual(gesture(11),gesture(82),'Independent avatars must allow different gestures');

  for (const sizing of ['standard','uniform']) {
    const label = costume.key+' '+sizing;
    const markup = (time,expression,moving=true) => renderPuppetMarkup(value,
      puppetPose(0,0,'idle',time,0,moving),'surface',expression,size,sizing,time,moving);
    const still = markup(1500,'preview',false);
    assert.doesNotMatch(still,/data-ultimate-effects|data-textile-frame|data-wing=|data-jewel=|\/ultimate-sprites\//);
    const placement = registration(still,costume);
    const seen = new Set();
    let glints = false;
    for (const expression of ['idle','found','victory','preview']) {
      for (const time of [0,700,1400,2500,4400,7150,12500,29781]) {
        const svg = markup(time,expression);
        assert.deepEqual(registration(svg,costume),placement,label+' moved during '+expression+' at '+time);
        if (expression==='preview' && time===1400) {
          const image = svg.indexOf('class="puppet-costume"');
          assert.ok(svg.includes('data-ultimate-effects="behind"') && svg.indexOf('data-ultimate-effects="behind"')<image);
          assert.ok(svg.indexOf('data-ultimate-effects="front"')>image);
        }
        if (svg.includes('data-jewel=')) glints = true;
        for (const [,url] of svg.matchAll(/href="(\/puppets\/ultimate-sprites\/[^"]+)"/g)) {
          assert.ok(urls.includes(url), 'Missing preload for '+url);
          seen.add(url);
        }
        for (const [tag,frame] of svg.matchAll(/<svg\b[^>]*data-textile-frame="(\d+)"[^>]*>/g)) {
          const n = Number(frame);
          assert.ok(n<16, label+' invalid sprite cell');
          assert.ok(tag.includes('viewBox="'+[n%4*100,Math.floor(n/4)*100,100,100].join(' ')+'"'));
          assert.match(tag,/overflow="hidden"/,'Neighbouring atlas cells must be clipped');
        }
      }
    }
    assert.ok(seen.size>0,label+' never shows a textile sprite');
    assert.ok(glints,label+' never lights its jewellery');

    // Rasterize the actual embedded images, including the moving details.
    // Verify that multiple times in the first gesture visibly differ.
    const reference = await raster(value,0,sizing,false);
    const distinct = [];
    for (const time of [700,1050,1400,1750,2100,2500,3300]) {
      const pixels = await raster(value,time,sizing);
      if (!distinct.some(previous=>changedPixels(previous,pixels)<20)) distinct.push(pixels);
      assert.ok(changedPixels(reference,pixels)>20,label+' invisible effects at '+time);
    }
    assert.ok(distinct.length>=5,label+' needs more than a two-pose animation');
  }
  if (id===90) {
    for (let time=0;time<=5000;time+=25) {
      checkWings(renderPuppetMarkup(value,rest,'wings','preview',size,'uniform',time,true));
    }
    for (const side of ['left','right']) {
      assert.equal(wingFrames[side].size,16,side+' inner wing should articulate through all 16 poses');
      assert.equal(primaryFrames[side].size,16,side+' outer wing should articulate through all 16 poses');
    }
  }
}

// Sample the moving companion at display cadence. A frozen parent, a
// 15-to-0 jump, a re-seeded trajectory and a noisy prop each fail differently.
const king=costumePlacement(165);
for(const fps of [30,60])for(const seed of [1,17,189,404,3015]){
  const at=t=>ultimateSpritePose(king,t,'preview',true,seed).volcano;
  const seen=new Set();
  let previous=at(0), jets=0, rest=0;
  for(let i=1;i<fps*26;i++){
    const pose=at(i*1000/fps), a=previous.dragon, b=pose.dragon;
    assert.ok(pose.rear.some(p=>p.key==='vent1') && pose.rear.some(p=>p.key==='vent-1'));
    assert.ok(Math.abs(pose.flow-previous.flow)<1/fps);
    assert.ok(Math.abs(pose.fire-previous.fire)<4/fps);
    if(!b)rest++;
    if(b){
      seen.add(Math.floor(b.frame));
      if(b.blowing>.85)jets++;
    }
    if(a&&b){
      assert.equal(a.mirror,b.mirror);
      const distance=Math.hypot(a.x-b.x,a.y-b.y);
      assert.ok(distance<425/fps,'Dragon position jumped');
      const delta=(16+b.frame-a.frame)%16;
      assert.ok(delta>0&&delta<21/fps,'Irregular wingbeat');
      assert.ok(Math.abs(b.jet-a.jet)<11/fps,'Flame skipped a pose');
    }else assert.ok((a??b)?.opacity<.04||(!a&&!b),'Abrupt appearance or disappearance');
    previous=pose;
  }
  assert.equal(seen.size,16);
  assert.ok(jets>fps&&rest>fps);
}

const css = readFileSync('app/avatar-catalog.css','utf8'), avatar = readFileSync('app/components/Avatar.tsx','utf8');
assert.doesNotMatch(css,/collection-moving-part|clock-door|costume-sheen|costume-rock|costume-drape|foxmage-sway|collection-mask-turn/);
assert.match(avatar,/prefers-reduced-motion: reduce/);
assert.match(avatar,/IntersectionObserver/);
assert.match(avatar,/document.hidden/);
console.log(JSON.stringify({ultimateSkins:ids.length,sheets:sheets.size,headFormFits:combinations,maskFits:masks,completeRasters:rasters,wingPoses:wingFrames.left.size}));
