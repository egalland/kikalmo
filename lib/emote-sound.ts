/** Short, level-matched sound effects shared by both games. */
export const EMOTE_OPTIONS=['👏','😂','🤔','🔥','🎉','❤️','👍','👎','🦆','🐶'] as const;
export const EMOTE_AUDIO:Record<string,string>={'👏':'applaudissements','😂':'rire','🤔':'reflexion','🔥':'feu','🎉':'fete','❤️':'coeur','👍':'pouce-haut','👎':'pouce-bas','🦆':'canard','🐶':'chien'};
export function messageTime(at?:number){return at===undefined?'--:--:--':new Date(at).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});}
export const EMOTE_DIRECTORY='/audio/slapstick-v2/';
type Voice={source:AudioBufferSourceNode;gain:GainNode};
type AudioState={buffers:Map<string,Promise<AudioBuffer>>;voices:Voice[];generation:number};
const contexts=new WeakMap<AudioContext,AudioState>();
function stateFor(ac:AudioContext){let state=contexts.get(ac);if(!state){state={buffers:new Map(),voices:[],generation:0};contexts.set(ac,state);}return state;}
function loadEmote(ac:AudioContext,emoji:string){
 const state=stateFor(ac);let buffer=state.buffers.get(emoji);
 if(!buffer){
  buffer=fetch(EMOTE_DIRECTORY+EMOTE_AUDIO[emoji]+'.wav').then(r=>{if(!r.ok)throw Error('Audio unavailable');return r.arrayBuffer();}).then(bytes=>ac.decodeAudioData(bytes)).catch(e=>{state.buffers.delete(emoji);throw e;});
  state.buffers.set(emoji,buffer);
 }
 return buffer;
}
/** Warm up on a user gesture, so received reactions need no later network delay. */
export function preloadEmoteSounds(ac:AudioContext){for(const emoji of EMOTE_OPTIONS)void loadEmote(ac,emoji).catch(()=>{});}
// A short fade prevents a click when someone mutes or several reactions arrive together.
function release({source,gain}:Voice,now:number){
 gain.gain.setValueAtTime(gain.gain.value,now);
 gain.gain.linearRampToValueAtTime(0,now+.015);
 source.stop(now+.016);
}
export function stopEmoteSounds(ac:AudioContext){
 const state=contexts.get(ac);
 if(!state)return;
 state.generation++;
 if(ac.state!=='closed')for(const voice of state.voices.splice(0))release(voice,ac.currentTime);
}
export async function playEmoteSound(ac:AudioContext,emoji:string,stillEnabled:()=>boolean=()=>true,duringMusic=false){
 if(!EMOTE_OPTIONS.includes(emoji as typeof EMOTE_OPTIONS[number])||ac.state==='closed')return;
 const state=stateFor(ac), generation=state.generation, requested=ac.currentTime;
 const buffer=await loadEmote(ac,emoji);
 if(generation!==state.generation||!stillEnabled()||ac.state!=='running'||ac.currentTime-requested>1.5)return;
 if(state.voices.length>=3)release(state.voices.shift()!,ac.currentTime);
 const source=ac.createBufferSource(), gain=ac.createGain();
 const voice={source,gain};
 source.buffer=buffer;
 // Leave the foreground to the blind test, even when several players react.
 gain.gain.value=duringMusic ? .14 : .45;
 source.connect(gain);gain.connect(ac.destination);state.voices.push(voice);
 source.onended=()=>{
  source.disconnect();gain.disconnect();
  const index=state.voices.indexOf(voice);
  if(index>=0)state.voices.splice(index,1);
 };
 source.start(ac.currentTime+.008);
}
