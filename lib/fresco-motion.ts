/** Continuous, seeded curves: no short looping timeline and no per-frame random jitter. */
const fract=(n:number)=>n-Math.floor(n);
function hash(n:number,seed:number){return fract(Math.sin(n*127.1+seed*311.7)*43758.5453123);}
export function softNoise(time:number,seed:number){const i=Math.floor(time),f=fract(time),s=f*f*(3-2*f);return hash(i,seed)*(1-s)+hash(i+1,seed)*s;}
export function flameMotion(index:number,time:number){
 const phase=index*.731,pace=.85+(index%5)*.09;
 const slow=softNoise(time*.53*pace+phase,index+11),fast=softNoise(time*(.93+(index%3)*.12)+phase*.3,index+71);
 return {height:.62+slow*.33+fast*.1,width:.75+softNoise(time*.37*pace+phase,index+31)*.28,sway:(softNoise(time*.61*pace+phase*.7,index+47)-.5)*.24,opacity:.22+softNoise(time*.43*pace+phase,index+97)*.16};
}
export function fireWarmth(time:number){return .78+softNoise(time*.47,9)*.13+softNoise(time*1.01,39)*.07;}
export function lampWarmth(index:number,time:number){return .52+softNoise(time*(.14+index%5*.013)+index*.371,index+113)*.28+softNoise(time*.057+index*.11,index+211)*.16;}
export const FIREPLACE={x:12.9,y:53.7,width:8.1,height:16.3};
/** Very slow independent breathing: 11–23 seconds, never a one-second flicker. */
export function lightBreath(index:number,time:number){const period=11.7+index*.63;return .5+.32*Math.sin(time*Math.PI*2/period+index*1.73)+.16*(softNoise(time*.035,index+501)-.5);}
export function moonShine(time:number){return .5+.28*Math.sin(time*Math.PI*2/23.7)+.18*(softNoise(time*.028,719)-.5);}
export const FRESCO_LAMPS=[[13.3,13],[53.3,28.6],[70.7,46],[5,31],[17.5,37],[93.8,6.7],[87.6,17],[91.7,16.5],[96.2,20.2],[89.1,24.8],[94.1,27.7],[97.3,35.7],[88.6,44.8],[94.8,43.2],[96.5,61.7],[90.2,68.7]] as const;
export const FRESCO_STEAM=[[74.4,66.2],[78.2,66.7]] as const;
export const FRESCO_MOON=[75.5,11.5] as const;
