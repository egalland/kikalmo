'use client';
import {useEffect,useRef} from 'react';
import {flameMotion,lightBreath,moonShine,FRESCO_LAMPS,FRESCO_STEAM,FRESCO_MOON} from '../../lib/fresco-motion';
import {FRESCO_ART} from '../../lib/fresco-art';
/** Original wool fire gently remapped in-place, with local lamplight, steam and exterior snow. */
export default function FrescoAmbience({enabled,forceMotion=false}:{enabled:boolean;forceMotion?:boolean}){
 const ref=useRef<HTMLCanvasElement>(null),active=useRef(enabled),explicit=useRef(forceMotion);active.current=enabled;explicit.current=forceMotion;
 useEffect(()=>{const canvas=ref.current;if(!canvas)return;const ctx=canvas.getContext('2d');if(!ctx)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');let frame=0,last=0,time=0,visible=true;
  const W=1672,H=W*941/1672;canvas.width=W;canvas.height=Math.round(H);const px=(n:number)=>n/100*W,py=(n:number)=>n/100*H;
  const art=new Image();art.src=FRESCO_ART;
  function glow(x:number,y:number,radius:number,alpha:number,color='255,168,62'){
   const g=ctx!.createRadialGradient(x,y,0,x,y,radius);g.addColorStop(0,`rgba(${color},${alpha})`);g.addColorStop(.4,`rgba(${color},${alpha*.45})`);g.addColorStop(1,`rgba(${color},0)`);ctx!.fillStyle=g;ctx!.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  function draw(t:number){ctx!.clearRect(0,0,W,H);ctx!.save();ctx!.globalCompositeOperation='screen';
   // Reanimate the original wool flames, not synthetic translucent fire on top.
   // The irregular mask follows the visible fire between the puppet, stone and grate.
   if(art.complete&&art.naturalWidth){const scale=W/1672,clay=Math.floor(t*12)/12;ctx!.save();ctx!.scale(scale,scale);ctx!.globalCompositeOperation='source-over';ctx!.beginPath();ctx!.moveTo(81,563);ctx!.lineTo(114,529);ctx!.lineTo(162,536);ctx!.lineTo(192,567);ctx!.lineTo(205,620);ctx!.lineTo(201,671);ctx!.lineTo(80,678);ctx!.closePath();ctx!.clip();
    for(let yy=529;yy<680;yy+=2){const edge=Math.sin(Math.PI*Math.max(0,Math.min(1,(yy-529)/151))),f=flameMotion(Math.floor(yy/16),clay),dx=f.sway*44*edge,dy=(f.height-.82)*25*edge;ctx!.drawImage(art,76,yy+dy,135,2,76+dx,yy,135,2.2);}
    ctx!.restore();
   }
   // Only the existing lanterns receive a faint, locally contained warmth.
   FRESCO_LAMPS.forEach(([x,y],i)=>{const a=lightBreath(i,t);glow(px(x),py(y),px((i<5?2.5:i===5?3.7:1.5)*(.88+a*.36)),.045+a*.19);ctx!.save();ctx!.globalCompositeOperation='multiply';glow(px(x),py(y),px(i<5?1.1:.65),.12*(1-a),'65,43,24');ctx!.restore();});
   // A wide cold halo breathes over 24 seconds, confined to the moon's sky.
   const moon=moonShine(t);glow(px(FRESCO_MOON[0]),py(FRESCO_MOON[1]),px(4.8)*(.9+moon*.2),.025+moon*.13,'207,228,255');glow(px(FRESCO_MOON[0]),py(FRESCO_MOON[1]),px(1.65),.04+moon*.17,'246,245,222');
   // Window-only snow. The clipped shapes avoid the puppets and wooden window frame.
   ctx!.save();ctx!.beginPath();ctx!.moveTo(px(63),py(12));ctx!.lineTo(px(68),py(9));ctx!.lineTo(px(68),py(23));ctx!.lineTo(px(63),py(23));ctx!.closePath();ctx!.moveTo(px(72),py(8));ctx!.lineTo(px(80),py(13));ctx!.lineTo(px(80),py(22));ctx!.lineTo(px(72),py(22));ctx!.closePath();ctx!.clip();
   for(let i=0;i<28;i++){const p=(t/(28+i*.91)+i*.219)%1,x=px(60+(i*3.71)%24)+Math.sin(t*.19+i)*1.2,y=py(1+p*28);ctx!.globalAlpha=.12+Math.sin(p*Math.PI)*.22;ctx!.fillStyle='#e7eff4';ctx!.beginPath();ctx!.arc(x,y,.6+(i%3)*.25,0,Math.PI*2);ctx!.fill();}ctx!.restore();
   // Gently remap the steam that is already woven into the artwork.
   if(art.complete&&art.naturalWidth){const scale=W/1672;for(const [i,cx] of [1234,1281].entries()){ctx!.save();ctx!.scale(scale,scale);ctx!.globalCompositeOperation='source-over';ctx!.beginPath();ctx!.ellipse(cx,584+i*3,26,42,0,0,Math.PI*2);ctx!.clip();for(let y=541;y<630;y+=2){const envelope=Math.sin(Math.PI*Math.max(0,Math.min(1,(y-541)/89))),dx=Math.sin(y*.055+t*.39+i)*5.4*envelope;ctx!.drawImage(art,cx-28,y,56,2,cx-28+dx,y,56,2.2);}ctx!.restore();}}
   FRESCO_STEAM.forEach(([x,y],i)=>{for(let strand=0;strand<3;strand++){const p=(t/(13.7+i*2.1+strand*2.7)+i*.233+strand*.31)%1,fade=Math.pow(Math.sin(p*Math.PI),2)*.26;ctx!.save();ctx!.globalAlpha=fade;ctx!.strokeStyle='#fff7e9';ctx!.lineWidth=2.7;ctx!.filter='blur(1.6px)';ctx!.beginPath();for(let j=0;j<=18;j++){const rise=p*py(6)+j*py(.12),yy=py(y)-rise,xx=px(x)+Math.sin(j*.28+t*.3+i+strand)*px(.4)*(1+p);if(j)ctx!.lineTo(xx,yy);else ctx!.moveTo(xx,yy);}ctx!.stroke();ctx!.restore();}});

   ctx!.restore();
  }
  const observer=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;});observer.observe(canvas);
  function tick(now:number){frame=requestAnimationFrame(tick);const dt=last?Math.min(.09,(now-last)/1000):0;if(now-last<42)return;last=now;if(document.hidden||!visible)return;
   if(!active.current||(reduced.matches&&!explicit.current)){ctx!.clearRect(0,0,W,H);return;}time+=dt;draw(time);
  }
  frame=requestAnimationFrame(tick);return()=>{cancelAnimationFrame(frame);observer.disconnect();ctx.clearRect(0,0,W,H);};
 },[]);
 return <canvas ref={ref} className="fresco-ambience" data-motion={forceMotion?'explicit':'auto'} aria-hidden="true"/>;
}
