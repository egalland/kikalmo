export type AnswerCue='incorrect'|'close'|'reveal';
const lastPlayed=new WeakMap<AudioContext,number>();
/** Quiet local guidance, generated on the device with no extra audio download. */
export function playAnswerCue(ac:AudioContext,kind:AnswerCue,enabled=true){
 if(!enabled||ac.state!=='running')return;
 if(kind!=='reveal'&&ac.currentTime-(lastPlayed.get(ac)??-1)<.3)return;
 lastPlayed.set(ac,ac.currentTime);
 const notes=kind==='close'?[440,554]:kind==='incorrect'?[220,196]:[523,659,784,1047];
 notes.forEach((frequency,index)=>{
  const oscillator=ac.createOscillator(),gain=ac.createGain(),start=ac.currentTime+index*.1;
  oscillator.type='sine';oscillator.frequency.value=frequency;
  gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(kind==='reveal'?.025:.018,start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+.16);
  oscillator.connect(gain);gain.connect(ac.destination);oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
  oscillator.start(start);oscillator.stop(start+.17);
 });
}
