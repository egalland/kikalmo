import {test} from 'node:test';
import assert from 'node:assert/strict';
import {writeMailleProfileModule} from '../scripts/maille-profile-module.mjs';

await writeMailleProfileModule();
const {connectionRequest,readAppearance,showConnection}=await import('../public/maille-city-link.js');
const city='https://maille-city-kikalmo.emmanuel-galland117.chatgpt.site';
const state='7f30ae4c-31af-461f-8e03-e7bdebd166ef';
const requested=mode=>'#'+new URLSearchParams({state,mode}).toString();
const avatar={shape:3,hair:2,eyes:4,nose:2,mouth:1,accessory:5,outfit:3,color:'#AaBBcC',costume:132,headwear:208,adornment:211,fabric:76,facewear:94,extra:'private'};
const profile={version:1,name:'  Mèche  ',avatar,unrelated:'private'};
const response=data=>({ok:true,json:async()=>data});
const tick=()=>new Promise(r=>setImmediate(r));

function setup({opener=true,mode='popup',guest=JSON.stringify(profile),server={connected:false,scope:'local'},referrer=city+'/',embed=false}={}){
  const elements=new Map();
  const doc={referrer,getElementById:id=>{
    if(!elements.has(id))elements.set(id,{style:{},hidden:true});
    return elements.get(id);
  }};
  const messages=[],requests=[],reads=[],redirects=[],timers=[],handlers=new Map();
  let closes=0;
  const other=opener?{closed:false,postMessage:(payload,to)=>messages.push({payload,to})}:null;
  const win={location:{hash:requested(mode),replace:href=>redirects.push(new URL(href))},opener:other,
    fetch:async(path,init)=>{requests.push([path,init]);const body=JSON.parse(init.body);return response(body.action==='grant'?{...body.profile,link:state}:server);},
    close:()=>closes++,localStorage:{getItem:k=>{reads.push(k);return guest;},setItem:()=>{}},
    setTimeout:fn=>timers.push(fn),clearTimeout:id=>timers[id-1]=null,
    addEventListener:(type,fn)=>handlers.set(type,fn),removeEventListener:type=>handlers.delete(type)};
  win.top=embed?{}:win;win.self=win;
  showConnection(win,doc);
  return {win,other,el:doc.getElementById,requests,reads,redirects,messages,timers,handlers,closes:()=>closes};
}

test('requires one v4 UUID, an explicit mode and an official referring origin when one is present',()=>{
  for(const ref of [city,city+'/play',''])assert.deepEqual(connectionRequest(requested('popup'),ref),{state,mode:'popup'});
  for(const ref of ['https://example.org',city+'.example.org'])assert.equal(connectionRequest(requested('return'),ref),null);
  for(const hash of ['',requested('bad'),requested('popup')+'&state='+state,requested('popup')+'&mode=return','#state=123&mode=popup']){
    assert.equal(connectionRequest(hash,''),null);
  }
});
test('account appearance always wins and only canonical public avatar properties survive',async()=>{
  const account={connected:true,profile,scope:'private',someOtherData:'private'};
  const {profile:result}=await readAppearance(async()=>response(account),()=>assert.fail('should never access local guest'));
  assert.equal(result.name,'Mèche');assert.deepEqual(Object.keys(result).sort(),['avatar','name','version']);
  assert.equal(result.avatar.color,'#aabbcc');assert.equal(result.avatar.costume,132);assert.equal(result.avatar.headwear,208);
  assert.equal(result.avatar.extra,undefined);assert.equal(result.avatar.facewear,94);
  const {profile:normalize}=await readAppearance(async()=>response({connected:false,scope:'test'}),()=>JSON.stringify({...profile,avatar:{...avatar,cosmetic:83,premiumHair:200,shape:800}}));
  assert.equal(normalize.avatar.premiumFace,83);assert.equal(normalize.avatar.shape,1);assert.equal(normalize.avatar.premiumHair,undefined);
  assert.equal(await readAppearance(async()=>response({connected:true,profile:null,scope:'test'}),()=>assert.fail()),null);
  assert.equal(await readAppearance(async()=>response({connected:false,scope:'test'}),()=>null),null);
  for(const fetch of [async()=>({ok:false}),async()=>response({error:'offline'}),async()=>{throw Error('offline');}]){
    await assert.rejects(readAppearance(fetch,()=>assert.fail('stale avatar must not be used')));
  }
});
test('exchanges an exact-origin popup message only after approval and closes only for the matching ACK',async()=>{
  const ui=setup();await tick();
  assert.equal(ui.el('name').textContent,'Mèche');assert.equal(ui.el('share').hidden,false);
  assert.deepEqual(ui.reads,['sv-profile-v1']);assert.deepEqual(ui.requests.map(([path])=>path),['/api/maille-avatar']);
  assert.equal(ui.messages.length,0);await Promise.all([ui.el('share').onclick(),ui.el('share').onclick()]);assert.equal(ui.messages.length,1);
  const {payload,to}=ui.messages[0];assert.equal(to,city);assert.deepEqual(Object.keys(payload).sort(),['avatar','link','name','state','type']);
  assert.equal(payload.name,'Mèche');assert.equal(payload.state,state);assert.equal(payload.type,'kikalmo.avatar.v1');assert.equal(payload.avatar.extra,undefined);
  const ack=ui.handlers.get('message'),data={type:'maille.avatar.ack',state};
  ack({origin:'https://unrelated.example',source:ui.other,data});ack({origin:city,source:{},data});ack({origin:city,source:ui.other,data:{...data,state:'wrong'}});
  assert.equal(ui.closes(),0);ack({origin:city,source:ui.other,data});assert.equal(ui.closes(),1);assert.equal(ui.handlers.has('message'),false);
});
test('same-tab mode, isolated popup and missing acknowledgments return only to fixed origin with fragment',async()=>{
  for(const options of [{mode:'return'},{opener:false},{}]){
    const ui=setup(options);await tick();await ui.el('share').onclick();
    if(ui.messages.length){assert.equal(ui.redirects.length,0);ui.timers[0]();assert.equal(ui.el('back').hidden,false);ui.el('back').onclick();}
    const target=ui.redirects[0],data=JSON.parse(new URLSearchParams(target.hash.slice(1)).get('kikalmo'));
    assert.equal(target.origin,city);assert.equal(target.pathname,'/');assert.equal(target.search,'');assert.equal(data.name,'Mèche');assert.equal(data.state,state);
  }
});
test('missing guest, cancellation and embedding never release a profile',async()=>{
  const empty=setup({guest:null});await tick();assert.equal(empty.el('share').hidden,true);assert.equal(empty.el('account').hidden,false);assert.equal(empty.messages.length,0);
  const canceled=setup({mode:'return'});await tick();canceled.el('cancel').onclick();canceled.el('share').onclick();assert.equal(canceled.messages.length,0);assert.equal(canceled.redirects[0].hash,'');
  for(const options of [{embed:true},{referrer:'https://unrelated.example/'}]){
    const ui=setup(options);await tick();assert.equal(ui.requests.length,0);assert.equal(ui.reads.length,0);assert.equal(ui.el('share').hidden,true);
  }
});
