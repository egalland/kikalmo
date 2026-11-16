'use client';
import {useEffect,useRef} from 'react';
import {flameMotion,lampWarmth,FRESCO_LAMPS,FRESCO_STEAM} from '../../lib/fresco-motion';
/** Original wool fire gently remapped in-place, with local lamplight, steam and exterior snow. */
export default function FrescoAmbience({enabled}:{enabled:boolean}){
 const ref=useRef<HTMLCanvasElement>(null),active=useRef(enabled);active.current=enabled;
 useEffect(()=>{const canvas=ref.current;if(!canvas)return;const ctx=canvas.getContext('2d');if(!ctx)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');let frame=0,last=0,time=0,visible=true;
  const W=1200,H=W*941/1672;canvas.width=W;canvas.height=Math.round(H);const px=(n:number)=>n/100*W,py=(n:number)=>n/100*H;
  const art=new Image();art.src='/seasonal/advent-fresco-2026.webp';
  function glow(x:number,y:number,radius:number,alpha:number,color='255,168,62'){
   const g=ctx!.createRadialGradient(x,y,0,x,y,radius);g.addColorStop(0,`rgba(${color},${alpha})`);g.addColorStop(.4,`rgba(${color},${alpha*.45})`);g.addColorStop(1,`rgba(${color},0)`);ctx!.fillStyle=g;ctx!.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  function draw(t:number){ctx!.clearRect(0,0,W,H);ctx!.save();ctx!.globalCompositeOperation='screen';
   // Reanimate the original wool flames, not synthetic translucent fire on top.
   // The irregular mask follows the visible fire between the puppet, stone and grate.
   if(art.complete&&art.naturalWidth){const scale=W/1672,clay=Math.floor(t*12)/12;ctx!.save();ctx!.scale(scale,scale);ctx!.globalCompositeOperation='source-over';ctx!.beginPath();ctx!.moveTo(202,411);ctx!.lineTo(215,395);ctx!.lineTo(244,404);ctx!.lineTo(268,421);ctx!.lineTo(280,458);ctx!.lineTo(278,496);ctx!.lineTo(220,506);ctx!.lineTo(211,470);ctx!.closePath();ctx!.clip();
    for(let yy=393;yy<508;yy+=2){const edge=Math.sin(Math.PI*Math.max(0,Math.min(1,(yy-393)/115))),f=flameMotion(Math.floor(yy/16),clay),dx=f.sway*24*edge,dy=(f.height-.82)*13*edge;ctx!.drawImage(art,190,yy+dy,98,2,190+dx,yy,98,2.2);}
    ctx!.restore();
   }
   // Only the existing lanterns receive a faint, locally contained warmth.
   FRESCO_LAMPS.forEach(([x,y],i)=>{const a=lampWarmth(i,t);glow(px(x),py(y),px(i===5?3.8:2.2),.012+a*.018);});
   // Window-only snow. The clipped shapes avoid the puppets and wooden window frame.
   ctx!.save();ctx!.beginPath();ctx!.moveTo(px(73),py(6));ctx!.lineTo(px(78),py(3));ctx!.lineTo(px(78),py(15));ctx!.lineTo(px(73),py(15));ctx!.closePath();ctx!.moveTo(px(86),py(4));ctx!.lineTo(px(91),py(5));ctx!.lineTo(px(91),py(15));ctx!.lineTo(px(86),py(15));ctx!.closePath();ctx!.clip();
   for(let i=0;i<28;i++){const p=(t/(28+i*.91)+i*.219)%1,x=px(72+(i*3.71)%20)+Math.sin(t*.19+i)*1.2,y=py(1+p*18);ctx!.globalAlpha=.12+Math.sin(p*Math.PI)*.22;ctx!.fillStyle='#e7eff4';ctx!.beginPath();ctx!.arc(x,y,.6+(i%3)*.25,0,Math.PI*2);ctx!.fill();}ctx!.restore();
   FRESCO_STEAM.forEach(([x,y],i)=>{for(let strand=0;strand<2;strand++){const p=(t/(8.7+i*1.9+strand*1.3)+i*.233+strand*.41)%1,fade=Math.sin(p*Math.PI)*.075;ctx!.save();ctx!.globalAlpha=fade;ctx!.strokeStyle='#fff7df';ctx!.lineWidth=1.4;ctx!.filter='blur(1.4px)';ctx!.beginPath();for(let j=0;j<=10;j++){const yy=py(y)-p*py(5)-j*py(.13),xx=px(x)+Math.sin(j*.35+t*.4+i+strand)*px(.18);if(j)ctx!.lineTo(xx,yy);else ctx!.moveTo(xx,yy);}ctx!.stroke();ctx!.restore();}});
   ctx!.restore();
  }
  const observer=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;});observer.observe(canvas);
  function tick(now:number){frame=requestAnimationFrame(tick);const dt=last?Math.min(.09,(now-last)/1000):0;if(now-last<42)return;last=now;if(document.hidden||!visible)return;
   if(!active.current||reduced.matches){ctx!.clearRect(0,0,W,H);return;}time+=dt;draw(time);
  }
  frame=requestAnimationFrame(tick);return()=>{cancelAnimationFrame(frame);observer.disconnect();ctx.clearRect(0,0,W,H);};
 },[]);
 return <canvas ref={ref} className="fresco-ambience" aria-hidden="true"/>;
}
