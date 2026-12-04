// Stateless samples keep a lane coherent across skipped frames and tab suspension.
function sample(seed:number,lane:number,index:number,channel:number){
 let n=Math.imul(seed,0x9e3779b1)^Math.imul(lane,0x85ebca77)^Math.imul(index,0xc2b2ae3d)
  ^Math.imul(Math.floor(index/4294967296),0x27d4eb2f)^Math.imul(channel,0x165667b1);
 n=Math.imul(n^(n>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/4294967296;
}

const smooth=(t:number)=>t*t*(3-2*t);

/** Slowly varying movement with zero velocity at the random control points. */
export function noiseAt(timeMs:number,seed:number,lane:number,intervalMs:number){
 const x=timeMs/intervalMs;
 if(!(intervalMs>0)||!Number.isFinite(x))return 0;
 const i=Math.floor(x),a=sample(seed,lane,i,1),b=sample(seed,lane,i+1,1);
 return 2*(a+(b-a)*smooth(x-i))-1;
}

/** A detached, softly faded gesture. The same time, instance and lane always
 * pick the same gesture, independently of which frames were actually drawn. */
export function eventAt(timeMs:number,seed:number,lane:number,minGapMs:number,maxGapMs:number,
 minDurationMs:number,maxDurationMs:number,immediate=false){
 const gap=Math.max(0,minGapMs),gapJitter=Math.max(0,maxGapMs-gap)/2;
 const shortest=Math.max(1,minDurationMs),durationJitter=Math.max(0,maxDurationMs-shortest)/2;
 const meanDuration=shortest+durationJitter,period=gap+gapJitter+meanDuration;
 if(!Number.isFinite(timeMs)||!Number.isFinite(period)||timeMs<0)return;
 const age=timeMs-(immediate?0:sample(seed,lane,0,2)*period);
 if(age<0)return;

 // Start i is displaced by G[i] + D[i], end i by G[i] + D[i+1].
 // Their differences bound both duration and gap. Only two adjacent slots
 // can contain the requested time, even far into a running game.
 const d=(i:number)=>durationJitter*sample(seed,lane,i,3);
 const shift=(i:number)=>gapJitter*sample(seed,lane,i,4)+d(i);
 const t=age+shift(0);
 let i=Math.floor(t/period);
 if(t<i*period+shift(i))i--;
 const elapsed=t-(i*period+shift(i));
 const duration=meanDuration+(d(i+1)-d(i));
 if(elapsed<0||elapsed>=duration)return;
 const progress=elapsed/duration;
 return {
  progress,duration,intensity:smooth(Math.min(1,progress/.18,(1-progress)/.22)),
  variant:sample(seed,lane,i,5),direction:sample(seed,lane,i,6)<.5?-1:1,
 };
}
