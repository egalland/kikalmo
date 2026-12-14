import ts from 'typescript';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const js=ts.transpileModule(readFileSync('lib/emote-sound.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const {EMOTE_OPTIONS,EMOTE_AUDIO,EMOTE_DIRECTORY,messageTime,playEmoteSound,preloadEmoteSounds,stopEmoteSounds}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
assert.equal(EMOTE_OPTIONS.length,10);
assert.match(messageTime(1000),/^\d{2}:\d{2}:01$/);
assert.equal(messageTime(),'--:--:--');
assert.equal(EMOTE_DIRECTORY,'/audio/slapstick-v2/');
const original=JSON.parse(readFileSync('data/slapstick-audio.json','utf8'));
const hashes=new Set(),levels=[];
for(const emoji of EMOTE_OPTIONS){
 const wav=readFileSync('public'+EMOTE_DIRECTORY+EMOTE_AUDIO[emoji]+'.wav');
 assert.equal(wav.toString('ascii',0,4),'RIFF');
 assert.equal(wav.readUInt32LE(24),24000);
 assert.equal(wav.readUInt16LE(22),1);
 assert.equal(wav.readUInt16LE(34),16);
 const pcm=wav.subarray(44);
 const seconds=pcm.length/2/24000;
 assert.ok(seconds>=.4&&seconds<1);
 let peak=0,energy=0;
 for(let i=0;i<pcm.length;i+=2){
  const v=pcm.readInt16LE(i)/32768;
  peak=Math.max(peak,Math.abs(v));energy+=v*v;
 }
 assert.equal(pcm.readInt16LE(0),0);
 assert.equal(pcm.readInt16LE(pcm.length-2),0);
 assert.ok(peak>.25&&peak<.65);
 levels.push(Math.sqrt(energy/(pcm.length/2)));
 const hash=createHash('sha256').update(pcm).digest('hex');
 assert.notEqual(hash,original.pcmSha256[EMOTE_AUDIO[emoji]]);
 hashes.add(hash);
}
assert.equal(hashes.size,10,'Ten distinct effects');
assert.ok(Math.min(...levels)>.07&&Math.max(...levels)/Math.min(...levels)<1.6,'Balanced PCM levels');
const sources=[],gains=[],requests=[];
let decoded=0,fail=false;
globalThis.fetch=async path=>{requests.push(path);return {ok:!fail,arrayBuffer:async()=>new ArrayBuffer(16)}};
const ac={
 currentTime:0,state:'running',destination:{},
 decodeAudioData:async()=>{decoded++;return {}},
 createGain(){
  const n={gain:{value:0,setValueAtTime(v){this.value=v},linearRampToValueAtTime(v,t){this.ramp=[v,t]}},connect(){},disconnect(){this.closed=true}};
  gains.push(n);return n;
 },
 createBufferSource(){
  const n={connect(){},disconnect(){this.closed=true},start(){this.started=true},stop(t){this.stopped=t;this.onended?.()}};
  sources.push(n);return n;
 },
};
await Promise.all(Array.from({length:5},()=>playEmoteSound(ac,'😂')));
assert.deepEqual(requests,[EMOTE_DIRECTORY+'rire.wav']);
assert.equal(decoded,1);assert.equal(sources.filter(s=>s.stopped).length,2);
assert.deepEqual(gains[0].gain.ramp,[0,.015]);
for(const source of sources)source.onended();
assert.ok(sources.every(s=>s.closed));assert.ok(gains.every(s=>s.closed));
await playEmoteSound(ac,'unknown');assert.equal(sources.length,5);
await playEmoteSound(ac,'😂',()=>false);assert.equal(sources.length,5,'Muting while loading suppresses playback');
fail=true;await assert.rejects(()=>playEmoteSound(ac,'🦆'));fail=false;await playEmoteSound(ac,'🦆');
assert.equal(sources.length,6,'Network errors can be retried');
await playEmoteSound(ac,'❤️',()=>true,true);
assert.ok(gains.at(-1).gain.value>0&&gains.at(-1).gain.value<gains.at(-2).gain.value/2,'Keep music clear');
const pending=playEmoteSound(ac,'🔥');
stopEmoteSounds(ac);
await pending;
assert.equal(sources.length,7,'Changing rooms cancels pending reactions');
assert.ok(gains.every(g=>g.closed));
preloadEmoteSounds(ac);await new Promise(r=>setTimeout(r,0));
assert.equal(new Set(requests).size,10,'All effects preloaded');
console.log('Passed: ten balanced reaction WAVs, fade, mute, overlap, preload, reduced gain during quizzes and cleanup.');
