import {eventAt,noiseAt} from './ultimate-timing';

const tau=Math.PI*2;
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
const ease=(x:number)=>clamp(x)**2*(3-2*clamp(x));
const pulse=(x:number)=>.5-.5*Math.cos(tau*x);
type Part={
 key:string; sheet:number; frame:number; x:number; y:number; size:number;
 opacity:number; angle:number; mirror:boolean;
};

// All positions are relative to the original hood. The clock is sampled in
// seconds, never incremented per render, so dropped frames do not alter speed.
export function morgathPose(t:number,seed:number,celebrate:boolean){
 const n=(lane:number,period:number)=>noiseAt(t,seed,130+lane,period);
 const seconds=t*.001;
 const rear:Part[]=[],front:Part[]=[];
 const flight=eventAt(t,seed,204,celebrate?950:2300,celebrate?2350:4700,5150,6800,true);
 const heat=eventAt(t,seed,211,920,2910,2100,3800,true);
 const surge=heat?Math.sin(Math.PI*heat.progress)**2:0;
 const fire=.63+.23*surge+.09*n(1,755)+.05*n(2,290);

 // Two shoulder vents with independent convection, plus short eruptions
 // along the three embroidered peaks. Keep the base of each plume pinned.
 for(const side of [-1,1]){
  const lane=side+1;
  const x=512+side*364, phase=seconds*(side<0?.47:.54)+.19*n(4+lane,2130)+side*.18;
  const frame=3.3+10.4*pulse(phase)+.7*n(5+lane,820);
  rear.push({key:'vent'+side,sheet:1,frame,x,y:423,size:337,angle:0,mirror:side>0,opacity:.70+.27*surge});
  const smoke=eventAt(t,seed,220+side,370,1400,2130,3460,true);
  if(smoke){
   const p=smoke.progress;
   rear.unshift({key:'smoke'+side,sheet:2,frame:8+3*ease(p),x:x+side*34*Math.sin(Math.PI*p)+n(8+lane,920)*15,
    y:400-274*p,size:181,opacity:smoke.intensity*(.34+.15*surge),mirror:side<0,angle:side*(19-47*p)});
  }
 }
 const peaks=[[512,723,106],[369,789,75],[659,789,75]];
 peaks.forEach(([x,y,size],i)=>{
  const burst=eventAt(t,seed,245+i,1450,3430,1340,2230,i===0);
  if(!burst)return;
  front.push({key:'peak'+i,sheet:1,frame:15*burst.progress,x,y:y-size*.425,size,angle:0,
   mirror:burst.direction<0,opacity:burst.intensity*.94});
 });

 // Discrete cinders rise at different rates with a sideways gust. No
 // global reset when one cinder vanishes or the flying companion rests.
 for(let i=0;i<10;i++){
  const spark=eventAt(t,seed,280+i,190,1670,1790,3490,i<2);
  if(!spark)continue;
  const {progress:p,intensity,variant:v}=spark, side=i%2?1:-1;
  const x=512+side*(359+67*v+29*Math.sin(p*5.1+2*i)+17*n(21+i,1370));
  const row=i<2?0:i<6?4:12;
  front.push({key:'spark'+i,sheet:2,frame:row+3*pulse(p*(1+v*.6)),x,
   y:601-(388+107*v)*p+14*n(38+i,910),size:(i<2?47:19)+15*v,
   angle:side*(p*124+22*n(50+i,680)),mirror:side<0,opacity:intensity*(i<2?.90:.82)});
 }

 // The snout is registered at (+.402, +.004) relative to the cell centre.
 // Parent rotation, mirror and position are shared with the downward jet.
 let dragon;
 if(flight){
  const {progress:p,direction:side,variant:v,duration}=flight;
  const age=p*duration, opacity=ease(age/315)*ease((duration-age)/430);
  const beat=age/(1010+210*v)+.075*n(68,960);
  const lift=Math.sin(Math.PI*p);
  const breath=clamp((p-.285-v*.055)/.32);
  const blowing=ease(breath*5)*ease((1-breath)*5);
  const x=512+side*(391+16*n(65,1320)+5*lift);
  const y=510-lift*(367+18*v)+12*Math.cos(tau*beat)+12*n(66,970);
  const angle=6*n(67,860)+blowing*28-9*Math.cos(p*Math.PI);
  dragon={x,y,angle,mirror:side>0,opacity,frame:16*(beat-Math.floor(beat)),size:246,
   jet:15*breath,blowing};
 }
 return {rear,front,dragon,fire,surge,
  flow:seconds*.68+.09*n(70,1320),shimmer:seconds*.52+.11*n(72,1670)};
}
