import assert from 'node:assert/strict';
import {test} from 'node:test';
import {eventAt,noiseAt} from '../lib/ultimate-timing.ts';

test('preview starts immediately, while instances and individual lanes keep independent timing',()=>{
 const at=(t,seed,lane,immediate=false)=>eventAt(t,seed,lane,250,850,400,1100,immediate);
 const first=at(0,2,7,true);
 assert.equal(first.progress,0);
 assert.equal(first.intensity,0);
 assert.equal(at(0,2,7),undefined);
 assert.notEqual(at(0,3,7,true).variant,first.variant);
 assert.notEqual(at(0,2,8,true).variant,first.variant);
 const trace=(seed,lane)=>Array.from({length:15},(_,i)=>at(i*250,seed,lane));
 assert.notDeepEqual(trace(2,7),trace(3,7));
 assert.notDeepEqual(trace(2,7),trace(2,8));
 assert.deepEqual(trace(2,7),trace(2,7));
});

test('gestures and gaps stay bounded across slot edges, with smooth fades and no visible cuts',()=>{
 const at=t=>eventAt(t,19,23,180,1000,350,2200,true);
 let end,count=0;
 for(let t=0;t<120000;t+=50){
  const e=at(t);
  if(!e||t<end)continue;
  const start=t-e.progress*e.duration;
  if(count)assert.ok(start-end>=180&&start-end<=1000);
  assert.ok(e.duration>=350&&e.duration<=2200);
  assert.ok(e.variant>=0&&e.variant<1);
  assert.ok(Math.abs(e.direction)===1);
  end=start+e.duration;
  count++;
  assert.equal(at(start-.01),undefined);
  assert.equal(at(end+.01),undefined);
  assert.ok(at(start+.01).intensity<1e-6&&at(end-.01).intensity<1e-6);
  for(const p of [.05,.2,.5,.75,.93]){
   const sample=at(start+p*e.duration);
   assert.ok(Math.abs(sample.progress-p)<1e-9);
   assert.equal(sample.variant,e.variant);
   assert.equal(sample.direction,e.direction);
   assert.equal(sample.duration,e.duration);
   if(p>=.2&&p<=.75)assert.equal(sample.intensity,1);
  }
 }
 assert.ok(count>40);
});

test('no 12.5 second replay or reset at high timestamps, even with identical duration bounds',()=>{
 const at=t=>eventAt(t,91,2,0,0,500,500,true);
 const now=2**32*500;
 assert.notEqual(at(0).variant,at(12500).variant);
 assert.notEqual(at(0).variant,at(now).variant);
 assert.equal(at(now).progress,0);
 assert.equal(at(now-1).progress,.998);
 assert.equal(at(now+250).intensity,1);
 assert.deepEqual(at(now+250),at(now+250));
 assert.equal(at(Infinity),undefined);
});

test('ambient noise is continuous and flat at each control point',()=>{
 const n=t=>noiseAt(t,12,5,500);
 for(const t of [0,500,12500,2**32*500]){
  assert.ok(Math.abs(n(t))<=1);
  assert.ok(Math.abs(n(t)-n(t-.01))<1e-7);
  assert.ok(Math.abs(n(t)-n(t+.01))<1e-7);
 }
 assert.notEqual(n(0),n(12500));
 assert.notEqual(n(0),n(2**32*500));
 assert.equal(n(Infinity),0);
});
