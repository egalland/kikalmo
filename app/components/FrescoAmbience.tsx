'use client';
import {useEffect,useRef} from 'react';
import {flameMotion,fireWarmth,lampWarmth,softNoise,FIREPLACE,FRESCO_LAMPS,FRESCO_STEAM} from '../../lib/fresco-motion';
/** Independent sprite layers for the hearth, warm light, candle tips, steam and window snow. */
export default function FrescoAmbience({enabled}:{enabled:boolean}){
 const ref=useRef<HTMLCanvasElement>(null),active=useRef(enabled);active.current=enabled;
 useEffect(()=>{const canvas=ref.current;if(!canvas)return;const ctx=canvas.getContext('2d');if(!ctx)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');let frame=0,last=0,time=0,visible=true;
  const W=1200,H=W*941/1672;canvas.width=W;canvas.height=Math.round(H);const px=(n:number)=>n/100*W,py=(n:number)=>n/100*H;
  function sprite(variant:number){const c=document.createElement('canvas');c.width=100;c.height=200;const g=c.getContext('2d')!;
   const gradient=g.createLinearGradient(0,195,0,0);gradient.addColorStop(0,'rgba(255,220,106,.05)');gradient.addColorStop(.22,'rgba(255,210,90,.95)');gradient.addColorStop(.58,'rgba(255,151,31,.78)');gradient.addColorStop(1,'rgba(255,72,12,0)');g.fillStyle=gradient;
   g.beginPath();g.moveTo(50,198);g.bezierCurveTo(-5,184,7,119,34,80);g.bezierCurveTo(48,55,42+variant*3,24,54+variant*2,5);g.bezierCurveTo(77,61,64,88,85,126);g.bezierCurveTo(107,174,82,194,50,198);g.fill();
   const core=g.createRadialGradient(50,165,0,50,165,40);core.addColorStop(0,'rgba(255,249,195,.7)');core.addColorStop(1,'rgba(255,205,70,0)');g.fillStyle=core;g.fillRect(9,110,85,90);return c;
  }
  const sprites=Array.from({length:5},(_,i)=>sprite(i));
  function glow(x:number,y:number,radius:number,alpha:number,color='255,168,62'){
   const g=ctx!.createRadialGradient(x,y,0,x,y,radius);g.addColorStop(0,`rgba(${color},${alpha})`);g.addColorStop(.4,`rgba(${color},${alpha*.45})`);g.addColorStop(1,`rgba(${color},0)`);ctx!.fillStyle=g;ctx!.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  function draw(t:number){ctx!.clearRect(0,0,W,H);ctx!.save();ctx!.globalCompositeOperation='screen';const heat=fireWarmth(t),baseX=px(FIREPLACE.x),baseY=py(FIREPLACE.y),fw=px(FIREPLACE.width),fh=py(FIREPLACE.height);
   // Broad, low-opacity reflected light keeps the scene gentle and warm.
   glow(baseX,baseY-fh*.4,fw*1.65,.055*heat);glow(baseX,baseY-fh*.3,fw*.72,.13*heat);
   // All flame sprites stay inside the photographed hearth, behind the foreground figures.
   ctx!.save();ctx!.beginPath();ctx!.moveTo(baseX-fw*.5,baseY);ctx!.lineTo(baseX-fw*.48,baseY-fh*.72);ctx!.quadraticCurveTo(baseX,baseY-fh*1.1,baseX+fw*.48,baseY-fh*.72);ctx!.lineTo(baseX+fw*.5,baseY);ctx!.closePath();ctx!.clip();
   for(let i=0;i<9;i++){const f=flameMotion(i,t),x=baseX+(i/8-.5)*fw*.8,w=fw*(.22+(i%3)*.03)*f.width,h=fh*f.height*(.7+(i%4)*.08);ctx!.save();ctx!.translate(x,baseY);ctx!.rotate(f.sway);ctx!.globalAlpha=f.opacity;ctx!.drawImage(sprites[i%5],-w/2,-h,w,h);ctx!.restore();}
   // Embers use different slow lifetimes, not a repeated GIF sequence.
   for(let i=0;i<7;i++){const life=7+i*.83,p=(t/life+i*.173)%1,x=baseX+(softNoise(t*.1+i,i+300)-.5)*fw*.75;ctx!.globalAlpha=Math.sin(p*Math.PI)*.3;ctx!.fillStyle='#ffe2a0';ctx!.beginPath();ctx!.arc(x+Math.sin(t*.5+i)*2,baseY-p*fh,.5+(i%2)*.3,0,Math.PI*2);ctx!.fill();}ctx!.restore();
   FRESCO_LAMPS.forEach(([x,y],i)=>{const a=lampWarmth(i,t);glow(px(x),py(y),px(i===5?3.8:2.2),.045+a*.045);});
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
