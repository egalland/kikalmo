'use client';
import {useEffect,useRef,useState} from 'react';
import {frescoHatch} from '../../lib/advent-layout';
import FrescoAmbience from './FrescoAmbience';
export type AdventDay={day:number;claimed:boolean;unlocked:boolean};
const ART='/seasonal/advent-fresco-2026.webp';
export default function AdventFresco({days,selected,onSelect,openingDay}:{days:AdventDay[];selected:number;onSelect:(day:number)=>void;openingDay?:number|null}){
 const canvasHost=useRef<HTMLDivElement>(null),viewport=useRef<HTMLDivElement>(null),[overview,setOverview]=useState(false),[ambience,setAmbience]=useState(true);
 useEffect(()=>{const el=viewport.current;if(el)el.scrollLeft=(el.scrollWidth-el.clientWidth)/2;},[]);
 useEffect(()=>{let disposed=false,cleanup=()=>{};
 async function start(){try{const T=await import('three');if(disposed||!canvasHost.current)return;
  const host=canvasHost.current,scene=new T.Scene(),camera=new T.OrthographicCamera(-8,8,4.5,-4.5,.1,50);camera.position.z=10;
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;host.appendChild(renderer.domElement);
  const count=65,positions=new Float32Array(count*3);for(let i=0;i<count;i++){positions[i*3]=(Math.random()-.5)*16;positions[i*3+1]=(Math.random()-.5)*9;positions[i*3+2]=.2+Math.random()*.5;}
  const particles=new T.BufferGeometry();particles.setAttribute('position',new T.BufferAttribute(positions,3));const pm=new T.PointsMaterial({color:'#ffd483',size:.035,transparent:true,opacity:.5,depthWrite:false});scene.add(new T.Points(particles,pm));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');let last=0,visible=true;
  const resize=()=>renderer.setSize(host.clientWidth,host.clientHeight,false),ro=new ResizeObserver(resize);ro.observe(host);resize();const io=new IntersectionObserver(e=>{visible=e[0]?.isIntersecting??true;});io.observe(host);
  renderer.setAnimationLoop((time:number)=>{if(disposed||host.hidden||!visible||document.hidden||time-last<40)return;const dt=Math.min(.1,(time-last)/1000);last=time;
   if(!reduced.matches){for(let i=1;i<positions.length;i+=3){positions[i]+=dt*.12;if(positions[i]>4.5)positions[i]=-4.5;}particles.attributes.position.needsUpdate=true;}renderer.render(scene,camera);
  });
  const lost=()=>{renderer.domElement.style.opacity='0';};renderer.domElement.addEventListener('webglcontextlost',lost);
  cleanup=()=>{renderer.setAnimationLoop(null);renderer.domElement.removeEventListener('webglcontextlost',lost);ro.disconnect();io.disconnect();particles.dispose();pm.dispose();renderer.dispose();renderer.domElement.remove();};
 }catch{/* The same full fresco and its interactive gifts remain available without WebGL. */}}
 void start();return()=>{disposed=true;cleanup();};
 },[]);
 useEffect(()=>{if(!openingDay)return;const el=viewport.current?.querySelector<HTMLElement>(`[data-advent-day="${openingDay}"]`);el?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest',inline:'center'});},[openingDay]);
 function find(){const el=viewport.current?.querySelector<HTMLElement>(`[data-advent-day="${selected}"]`);el?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest',inline:'center'});}
 return <div className="advent-fresco"><div className="fresco-controls"><span>Les 24 numéros se cachent partout dans la fresque.</span><div><button type="button" aria-pressed={ambience} onClick={()=>setAmbience(v=>!v)}>{ambience?'Ambiance animée':'Ambiance calme'}</button><button type="button" onClick={()=>setOverview(v=>!v)}>{overview?'Explorer la fresque':'Vue d’ensemble'}</button><button type="button" onClick={find}>Trouver le cadeau {selected}</button></div></div><div className={'fresco-viewport'+(overview?' overview':'')} ref={viewport}><div className="fresco-stage"><img className="fresco-art" src={ART} width="1672" height="941" alt="Grande fresque Kikalmo en laine : personnages en Père Noël, lutins, rennes, biscuits, pingouin et bonhomme de neige, réunis dans un chalet avec cheminée, chocolat chaud et sapin illuminé." fetchPriority="high"/><div className="fresco-three" ref={canvasHost} aria-hidden="true" hidden={!ambience}/><FrescoAmbience enabled={ambience}/>
 {days.map(d=>{const h=frescoHatch(d.day);return <button type="button" key={d.day} className={'fresco-present fresco-hatch '+(d.claimed?'opened':d.unlocked?'available':'locked')+(selected===d.day?' selected':'')+(openingDay===d.day?' opening':'')} style={{left:`${h.x}%`,top:`${h.y}%`,width:`${h.width}%`,height:`${h.height}%`}} data-advent-day={d.day} onClick={()=>onSelect(d.day)} aria-busy={openingDay===d.day} aria-label={`Case du ${d.day} décembre · ${d.claimed?'ouverte':d.unlocked?'disponible':'verrouillée'}`}>
  <span className="fresco-pocket" aria-hidden="true"><b>✦</b><small>{d.day}</small></span><span className="fresco-lid" aria-hidden="true"><span className="fresco-lid-front" style={{backgroundImage:`url(${ART})`,backgroundSize:h.backgroundSize,backgroundPosition:h.backgroundPosition}}><b>{d.day}</b></span><span className="fresco-lid-back"/></span><span className="fresco-hinge" aria-hidden="true"/>
 </button>;})}
 <span className="fresco-opening-status" role="status">{openingDay?`La case ${openingDay} s’ouvre dans la fresque…`:''}</span>
 </div></div><p className="fresco-hint">Sur mobile, fais glisser la fresque pour l’explorer. Retrouve les numéros dans tout le décor.</p></div>;
}
