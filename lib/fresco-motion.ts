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
export const FRESCO_LAMPS=[[4,4],[23.4,10],[28.1,9],[60.5,15],[94.6,11],[97.3,78.6],[56,63.3],[3.6,34]] as const;
export const FRESCO_STEAM=[[13.7,61.9],[42.2,57.8],[71.6,65],[86.9,57.3]] as const;
