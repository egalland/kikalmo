'use client';
import {useEffect,useRef,useState} from 'react';
import {ADVENT_SPOTS} from '../../lib/advent-layout';
export type AdventDay={day:number;claimed:boolean;unlocked:boolean};
const ART='/seasonal/advent-fresco-2026.webp';
export default function AdventFresco({days,selected,onSelect}:{days:AdventDay[];selected:number;onSelect:(day:number)=>void}){
 const canvasHost=useRef<HTMLDivElement>(null),viewport=useRef<HTMLDivElement>(null),[overview,setOverview]=useState(false);
 useEffect(()=>{const el=viewport.current;if(el)el.scrollLeft=(el.scrollWidth-el.clientWidth)/2;},[]);
 useEffect(()=>{let disposed=false,cleanup=()=>{};
 async function start(){try{const T=await import('three');if(disposed||!canvasHost.current)return;
  const host=canvasHost.current,scene=new T.Scene(),camera=new T.OrthographicCamera(-8,8,4.5,-4.5,.1,50);camera.position.z=10;
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.domElement.style.opacity='0';host.appendChild(renderer.domElement);
  const geometry=new T.PlaneGeometry(16.35,9.2),texture=new T.TextureLoader().load(ART,()=>{if(!disposed)renderer.domElement.style.opacity='1';});texture.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map:texture,toneMapped:false}),panorama=new T.Mesh(geometry,material);scene.add(panorama);
  const count=65,positions=new Float32Array(count*3);for(let i=0;i<count;i++){positions[i*3]=(Math.random()-.5)*16;positions[i*3+1]=(Math.random()-.5)*9;positions[i*3+2]=.2+Math.random()*.5;}
  const particles=new T.BufferGeometry();particles.setAttribute('position',new T.BufferAttribute(positions,3));const pm=new T.PointsMaterial({color:'#ffd483',size:.035,transparent:true,opacity:.5,depthWrite:false});scene.add(new T.Points(particles,pm));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mouse={x:0,y:0};let last=0,visible=true;
  const move=(e:PointerEvent)=>{if(e.pointerType==='touch')return;const r=host.getBoundingClientRect();mouse.x=(e.clientX-r.left)/r.width-.5;mouse.y=(e.clientY-r.top)/r.height-.5;};host.parentElement?.addEventListener('pointermove',move);
  const resize=()=>renderer.setSize(host.clientWidth,host.clientHeight,false),ro=new ResizeObserver(resize);ro.observe(host);resize();const io=new IntersectionObserver(e=>{visible=e[0]?.isIntersecting??true;});io.observe(host);
  renderer.setAnimationLoop((time:number)=>{if(disposed||!visible||document.hidden||time-last<40)return;const dt=Math.min(.1,(time-last)/1000);last=time;
   if(!reduced.matches){panorama.position.x=T.MathUtils.lerp(panorama.position.x,mouse.x*.06,.04);panorama.position.y=T.MathUtils.lerp(panorama.position.y,-mouse.y*.04,.04);for(let i=1;i<positions.length;i+=3){positions[i]+=dt*.12;if(positions[i]>4.5)positions[i]=-4.5;}particles.attributes.position.needsUpdate=true;}renderer.render(scene,camera);
  });
  const lost=()=>{renderer.domElement.style.opacity='0';};renderer.domElement.addEventListener('webglcontextlost',lost);
  cleanup=()=>{renderer.setAnimationLoop(null);host.parentElement?.removeEventListener('pointermove',move);renderer.domElement.removeEventListener('webglcontextlost',lost);ro.disconnect();io.disconnect();geometry.dispose();particles.dispose();material.dispose();pm.dispose();texture.dispose();renderer.dispose();renderer.domElement.remove();};
 }catch{/* The same full fresco and its interactive gifts remain available without WebGL. */}}
 void start();return()=>{disposed=true;cleanup();};
 },[]);
 function find(){const el=viewport.current?.querySelector<HTMLElement>(`[data-advent-day="${selected}"]`);el?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest',inline:'center'});}
 return <div className="advent-fresco"><div className="fresco-controls"><span>Les cadeaux sont cachés au pied du sapin et dans le chalet.</span><div><button type="button" onClick={()=>setOverview(v=>!v)}>{overview?'Explorer la fresque':'Vue d’ensemble'}</button><button type="button" onClick={find}>Trouver le cadeau {selected}</button></div></div><div className={'fresco-viewport'+(overview?' overview':'')} ref={viewport}><div className="fresco-stage"><img className="fresco-art" src={ART} width="1672" height="941" alt="Grande fresque Kikalmo en laine : personnages en Père Noël, lutins, rennes, biscuits, pingouin et bonhomme de neige, réunis dans un chalet avec cheminée, chocolat chaud et sapin illuminé." fetchPriority="high"/><div className="fresco-three" ref={canvasHost} aria-hidden="true"/>
 {days.map(d=>{const [x,y]=ADVENT_SPOTS[d.day-1];return <button type="button" key={d.day} className={'fresco-present '+(d.claimed?'opened':d.unlocked?'available':'locked')+(selected===d.day?' selected':'')} style={{left:`${x}%`,top:`${y}%`}} data-advent-day={d.day} onClick={()=>onSelect(d.day)} aria-label={`Cadeau du ${d.day} décembre · ${d.claimed?'ouvert':d.unlocked?'disponible':'verrouillé'}`}><img src="/puppets/christmas/gift.webp" width="512" height="512" alt=""/><span>{d.claimed?'✓':d.day}</span>{d.unlocked&&!d.claimed&&<i aria-hidden="true">✦</i>}</button>;})}
 </div></div><p className="fresco-hint">Sur mobile, fais glisser la fresque pour l’explorer. Chaque paquet porte son numéro.</p></div>;
}
