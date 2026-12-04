import {morgathPose} from './morgath';
import {eventAt,noiseAt} from './ultimate-timing';

type Point = readonly [number,number];
type Design = {sheet:string; hue:string; glow:string; jewels:Point[]; charms?:boolean};
// All landmarks use the costume artwork's own coordinate system, normalized
// to 1024 high. The integrated fox mask is narrower and has its own landmarks.
const designs:Record<number,Design> = {
 90: {sheet:'plumage',hue:'#ff7422',glow:'#ffd04e',charms:true,
  jewels:[[513,153],[514,708],[174,641],[850,641],[515,949]]},
 91: {sheet:'hatchling',hue:'#7947ff',glow:'#51dcff',charms:true,
  jewels:[[516,158],[513,645],[375,733],[650,733],[512,931]]},
 92: {sheet:'snowbird',hue:'#31dabc',glow:'#8ce6ff',charms:true,
  jewels:[[512,175],[364,187],[662,187],[513,730],[513,883]]},
 93: {sheet:'foxlet',hue:'#ee841f',glow:'#3de5d5',charms:true,
  jewels:[[519,199],[436,204],[605,205],[508,678],[508,924],[639,812]]},
 162: {sheet:'cuckoo',hue:'#eb8833',glow:'#ffd568',
  jewels:[[515,211],[658,216],[515,609],[519,879],[126,469],[859,455],[558,731]]},
 163: {sheet:'medusa',hue:'#5148d8',glow:'#41f1f7',charms:true,
  jewels:[[516,178],[513,689],[309,303],[721,303],[515,943]]},
 164: {sheet:'brocade',hue:'#c73675',glow:'#ffbf53',
  jewels:[[511,171],[223,218],[798,218],[114,441],[901,441],[355,670],[513,668],[661,676]]},
 165: {sheet:'caldera-drake',hue:'#ab190c',glow:'#ffab34',
  jewels:[[513,188],[378,217],[654,218],[513,633],[369,655],[658,655],[513,940]]},
 233: {sheet:'starlight',hue:'#9d6cec',glow:'#ffc04c',charms:true,
  jewels:[[542,104],[542,210],[540,620],[810,714],[804,884]]},
 234: {sheet:'surprise',hue:'#e24e52',glow:'#ffcd67',charms:true,
  jewels:[[510,94],[512,786],[420,174],[606,174],[348,820],[682,822],[514,612]]},
};
const maskedJewels:Point[]=[[393,222],[308,228],[478,228],[373,679],[372,914],[497,806]];
export const ULTIMATE_SPRITE_IDS:readonly number[]=Object.keys(designs).map(Number);
const url=(name:string)=>'/puppets/ultimate-sprites/'+name+'.webp';
export function spriteUrls(id:number){
 const design=designs[id];
 if(id===165)return [design.sheet,'caldera-flame','caldera-ash','caldera-breath'].map(url);
 return design?[url(design.sheet),...(design.charms?[url('charms')]:[]),...(id===90?[url('sunwings')]:[])]:[];
}

type Costume={id:number;integratedFacewear?:number};
type Detail={frame:number;x:number;y:number;size:number;opacity:number;angle:number;shared:boolean;flip:boolean};
type Light={x:number;y:number;r:number;power:number;gem:boolean};
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
const ease=(x:number)=>clamp(x)**2*(3-2*clamp(x));
const wave=(x:number)=>.5-.5*Math.cos(x*Math.PI*2);

// Register the wing root at the same ruby in all 16 painted poses. An opening
// sweep, variable shallow beats and a slower fold keep the joint stationary.
function fan(p:number,variation:number){
 if(p<.26)return 15*ease(p/.26);
 if(p>.76)return 15*(1-ease((p-.76)/.24));
 const beats=variation<.45?1:2;
 return 15-(9+variation*5)*wave((p-.26)*2*beats);
}

export function ultimateSpritePose(costume:Costume|undefined,time:number,expression:string,moving:boolean,seed=0){
 if(!moving||!costume||!designs[costume.id])return;
 const {id}=costume, design=designs[id], masked=id===93&&costume.integratedFacewear===96;
 const width=masked?749:1024, t=Number.isFinite(time)?Math.max(0,time):0;
 const salt=seed^Math.imul(id,1259);
 const noise=(lane:number,ms:number)=>noiseAt(t,salt,lane,ms);
 const reaction=['victory','preview','found'].includes(expression);
 const volcano=id===165?morgathPose(t,salt,reaction):undefined;
 const leading=volcano?undefined:eventAt(t,salt,0,reaction?1100:2100,reaction?3900:6300,4050,5750,true);
 const details:Detail[]=[],lights:Light[]=[];
 const add=(frame:number,x:number,y:number,size:number,opacity:number,angle=0,shared=false,flip=false)=>{
  if(opacity>.005)details.push({frame,x,y,size,opacity,angle,shared,flip});
 };
 const light=(x:number,y:number,r:number,power:number,gem=false)=>{
  if(power>.005)lights.push({x,y,r,power,gem});
 };
 const jewels=masked?maskedJewels:design.jewels;
 jewels.forEach(([x,y],i)=>{
  const flash=eventAt(t,salt,30+i,1750,5300,550,1320,i===0);
  const peak=flash?Math.sin(Math.PI*flash.progress)**3:0;
  light(x,y,id===233&&i===1?27:i<2?58:42,.18+.11*noise(70+i,910)+.7*peak,true);
 });
 const strength=volcano?volcano.fire*1.16:.5+.16*noise(1,1350)+.17*noise(2,2340)+.16*(leading?.intensity??0);
 const aura=[-1,1].map((side,i)=>({
  x:width/2+side*(width*.29+noise(5+i,1830)*24),
  y:390+noise(7+i,1970)*103,opacity:strength*(.64+noise(10+i,980)*.19)
 }));
 let wing:number|undefined,underwing=0;
 if(leading){
  const {progress:p,intensity:a,variant:v,direction:side}=leading;
  const lift=Math.sin(Math.PI*p), wobble=noise(15,760), sway=noise(16,1240);
  const edge=(inset:number)=>side<0?inset:width-inset;
  switch(id){
   case 90:
    wing=fan(p,v);
    underwing=fan(clamp(p-.028),v);
    light(514,708,108,a*(.36+.35*wave(2*p)));
    break;
   case 91: {
    // A little dragon follows the constellation as its sewn stars light up.
    const stars=[[512,751],[455,804],[523,824],[546,839],[512,868]];
    stars.forEach(([x,y],i)=>light(x,y,43,a*(1-wave(p*2-i*.115))**3));
    add((p*(4+Math.floor(3*v))%1)*16,edge(119+29*sway),546-333*lift+19*Math.sin(7*Math.PI*p),213,a,7*wobble,false,side>0);
    break;
   }
   case 92: {
    const flap=(p/.82*(3+Math.floor(v*2)))%1;
    const frame=p>=.82?13+2*ease((p-.82)/.12):13*flap;
    add(frame,edge(122+27*sway),491-292*lift+24*wobble,220,a,4*sway);
    [[320,134],[511,55],[702,134]].forEach(([x,y],i)=>light(x,y,55,a*wave(p*2-i*.17)));
    break;
   }
   case 93: {
    const y=468-282*lift+15*wobble;
    add(15*ease((p-.12)/.76),edge((masked?84:101)+sway*13),y,masked?164:196,a,6*sway);
    add(3*wave(p*(2+v)),edge(width-(masked?70:86)),324+65*sway+67*Math.cos(p*Math.PI),masked?132:155,a,7*wobble,true);
    light(edge(width-(masked?70:86)),324+65*sway+67*Math.cos(p*Math.PI),76,a*(.65+.24*wobble));
    break;
   }
   case 162: {
    const beat=(p*(5+Math.floor(3*v)))%1;
    add(7*wave(beat),edge(124+43*lift+20*sway),354-199*lift+15*wobble,217,a,5*sway,false,side>0);
    add(8,edge(924-19*sway),260-94*lift,116,a,side*(p*197+v*42));
    add(9,edge(849-19*sway),327-94*lift,91,a,-side*p*241);
    light(516,135,74,a*(.34+.22*noise(19,520)));
    break;
   }
   case 163: {
    const pulse=p*(2+Math.floor(2*v))%1;
    add(16*pulse,edge(103+21*sway),572-389*ease(p)+34*Math.cos(pulse*2*Math.PI),190,a,8*wobble);
    break;
   }
   case 164: {
    // Show the stitched suit before and after each turn. A second card
    // follows a different arc and never crosses the face.
    const turn=ease((p-.14)/.56);
    add(7*turn,edge(114+32*Math.cos(p*Math.PI*2)+11*wobble),590-405*lift+29*sway,167,a,side*(24-52*p+8*sway));
    const q=clamp((p-.18)/.82);
    add(8+Math.floor(v*4),edge(width-102-15*sway),573-290*Math.sin(Math.PI*q)+15*wobble,141,a*ease(q*5),side*(35*q-12+11*sway));
    break;
   }
   case 233: {
    const q=ease((p-.12)/.72);
    add(q*15,edge(118+38*Math.cos(2*Math.PI*p)+18*wobble),606-452*ease(p)+19*sway,172,a,side*(17*wobble-18));
    light(258,846,99,.42+.38*a+.13*noise(21,300));
    break;
   }
   case 234: {
    const open=ease((p-.13)/.49)*(1-ease((p-.8)/.2));
    const x=edge(125+14*sway),y=451-151*lift+12*wobble;
    light(x,y-38,116,.75*open);
    add(15*open,x,y,221,a,4*sway);
    break;
   }
  }
 }
 // Small accents have separate rests, trajectories and speeds. These run
 // independently of the main gesture and never share a global loop boundary.
 if(id===163){
  const pearls=[[258,137],[334,94],[416,54],[463,102],[516,22],[561,105],[606,58],[661,124],[703,97],[778,141]];
  pearls.forEach(([x,y],i)=>light(x,y,35,.12+.73*wave(t/3250+noise(12,2350)*.12-i*.072)**3));
 }
 if(id===233&&!leading)light(258,846,99,.42+.13*noise(21,300));
 for(let i=0;!volcano&&i<(id===163?3:2);i++){
  const mote=eventAt(t,salt,90+i,1100+i*550,4600,2200,3900);
  if(!mote)continue;
  const {progress:p,intensity:a,variant:v}=mote;
  const side=i%2?1:-1;
  const inset=(masked?60:86)+noise(95+i,1250)*19+Math.sin(p*Math.PI*2)*14;
  const x=side<0?inset:width-inset,y=619-p*(412+63*v);
  const tilt=side*(36-67*p+noise(100+i,790)*22);
  switch(id){
   case 90:add(8,x,y,74+24*v,.89*a*(1-.78*(leading?.intensity??0)),tilt,true,side<0);break;
   case 91:add(v<.35?9:14,x,y,72,a,tilt,true);break;
   case 92:add(10,x,733-y,81+10*v,a,tilt+100*p,true);break;
   case 93:add(11,x,y,62,a,tilt*.5,true);break;
   case 162:if(i===0)add(12+3*wave(p),x,y,94,a,tilt*.5);break;
   case 163:add(12,x,y+40*i,44+33*v,a*.86,tilt,true);break;
   case 164:if(i===1)add(v<.6?12:13,x,y,79,a*(1-(leading?.intensity??0)),tilt);break;
   case 233:add(v<.55?14:7,x,y,75,a,tilt,true);break;
   case 234:add(v<.55?13:10,x,742-y,80,a,tilt,true);break;
  }
 }
 return {width,aura,lights,details,volcano,wing,underwing,wingOpacity:leading?.intensity??0,design,urls:spriteUrls(id)};
}
export type UltimateSpritePose=NonNullable<ReturnType<typeof ultimateSpritePose>>;
