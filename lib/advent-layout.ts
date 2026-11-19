/** Each outline is traced in source-image pixels (1672 × 941), not a generic template. */
type Prop={name:string;shape:string;points:number[][]};
const ellipse=(cx:number,cy:number,rx:number,ry:number)=>Array.from({length:64},(_,i)=>[cx+Math.cos(i/64*Math.PI*2)*rx,cy+Math.sin(i/64*Math.PI*2)*ry]);
const PROPS:Prop[]=[
 {name:'Boule bleue',shape:'round',points:ellipse(687,72,28,30)},
 {name:'Boule rouge',shape:'round',points:ellipse(758,86,32,37)},
 {name:'Boule turquoise',shape:'round',points:ellipse(816,144,34,37)},
 {name:'Chaussette suspendue',shape:'stocking',points:[[853,77],[907,61],[916,69],[925,96],[923,121],[915,150],[899,172],[885,179],[871,176],[860,165],[860,154],[869,134],[872,111],[862,103]]},
 {name:'Étoile de la poutre',shape:'star',points:[[991,29],[1007,62],[1042,67],[1015,92],[1025,131],[991,113],[959,133],[965,97],[944,73],[976,63]]},
 {name:'Boule crème',shape:'round',points:ellipse(1435,79,27,30)},
 {name:'Étoile du sapin',shape:'star',points:[[1567,9],[1582,43],[1624,41],[1598,72],[1605,115],[1567,94],[1528,116],[1536,76],[1506,47],[1548,43]]},
 {name:'Boule à neige',shape:'globe',points:[[148,255],[172,248],[196,255],[213,271],[222,293],[224,316],[217,335],[228,342],[226,350],[120,350],[119,342],[132,335],[124,317],[123,294],[130,273]]},
 {name:'Chaussette rouge',shape:'stocking',points:[[92,378],[151,365],[160,374],[165,398],[166,441],[159,467],[145,489],[128,499],[109,500],[93,489],[88,477],[93,466],[105,448],[105,409],[98,403]]},
 {name:'Chaussette verte',shape:'stocking',points:[[187,387],[234,394],[238,406],[233,418],[230,458],[220,481],[208,492],[192,493],[179,485],[174,473],[179,460],[186,447],[188,417],[184,407]]},
 {name:'Chaussette cœur',shape:'stocking',points:[[249,391],[298,406],[301,419],[293,430],[288,459],[280,478],[266,490],[250,490],[237,481],[234,469],[239,456],[246,441],[250,424],[246,413]]},
 {name:'Clochette',shape:'bell',points:[[381,346],[392,345],[402,355],[407,376],[418,390],[415,399],[402,403],[370,404],[358,398],[360,389],[370,376],[373,355]]},
 {name:'Coussin lune',shape:'moon',points:[[323,768],[339,776],[332,785],[318,796],[316,813],[322,831],[339,845],[360,849],[376,848],[374,863],[364,881],[344,893],[320,894],[299,885],[281,868],[273,846],[275,822],[284,801],[299,781]]},
 {name:'Coussin étoile',shape:'star',points:[[410,803],[433,831],[473,831],[448,863],[458,902],[421,888],[386,910],[389,869],[367,842],[403,840]]},
 {name:'Sac de laine',shape:'bag',points:[[606,747],[627,744],[644,754],[646,783],[658,817],[664,838],[660,849],[654,864],[654,908],[641,916],[608,916],[578,907],[557,891],[554,870],[565,833],[585,790],[590,766]]},
 {name:'Paquet turquoise',shape:'parcel',points:[[665,848],[694,842],[741,844],[770,853],[777,867],[777,909],[765,926],[679,929],[658,917],[654,863]]},
 {name:'Biscuit bonhomme',shape:'cookie',points:[[793,745],[811,742],[826,749],[833,762],[851,765],[859,775],[855,786],[839,788],[844,798],[855,808],[852,818],[837,821],[821,808],[811,816],[798,821],[784,815],[784,804],[795,791],[786,785],[775,782],[773,771],[782,763],[789,764]]},
 {name:'Champignon',shape:'mushroom',points:[[1071,768],[1094,767],[1120,774],[1144,786],[1158,800],[1164,813],[1159,822],[1144,829],[1117,831],[1121,854],[1132,878],[1131,891],[1114,900],[1086,900],[1067,893],[1064,882],[1072,855],[1074,832],[1047,830],[1025,824],[1015,816],[1018,805],[1032,787],[1051,776]]},
 {name:'Pot à ciseaux',shape:'jar',points:[[628,606],[643,603],[674,607],[687,618],[687,663],[678,681],[637,683],[623,673],[619,652],[620,622]]},
 {name:'Cadeau du Père Noël',shape:'parcel',points:[[880,621],[921,615],[972,621],[996,629],[1004,642],[1004,666],[995,681],[886,684],[869,674],[867,641]]},
 {name:'Boule brodée rouge',shape:'round',points:ellipse(1556,367,33,36)},
 {name:'Boule rouge rayée',shape:'round',points:ellipse(1506,485,32,35)},
 {name:'Boule rouge et crème',shape:'round',points:ellipse(1599,524,34,27)},
 {name:'Étoile du renne',shape:'star',points:[[1492,276],[1506,300],[1537,302],[1514,322],[1520,351],[1493,337],[1467,350],[1472,321],[1454,304],[1481,300]]},
];
/** Round only the tiny corners of the traced prop, preserving its sewn silhouette. */
function softened(points:number[][]){return points.flatMap((p,i)=>{const prev=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length],a=p.map((v,j)=>v+(prev[j]-v)*.065),b=p.map((v,j)=>v+(next[j]-v)*.065);return [a,...[.25,.5,.75,1].map(t=>p.map((v,j)=>(1-t)**2*a[j]+2*(1-t)*t*v+t*t*b[j]))];});}
function geometry(p:Prop){const xs=p.points.map(q=>q[0]),ys=p.points.map(q=>q[1]),left=Math.min(...xs),top=Math.min(...ys),w=Math.max(...xs)-left,h=Math.max(...ys)-top;return {left,top,w,h,x:(left+w/2)/1672*100,y:(top+h/2)/941*100,width:w/1672*100,height:h/941*100,points:(p.shape==='round'?p.points:softened(p.points)).map(([x,y])=>[+((x-left)/w*100).toFixed(3),+((y-top)/h*100).toFixed(3)])};}
export const ADVENT_SPOTS=PROPS.map(p=>{const h=geometry(p);return [h.x,h.y] as const;});
export function adventEntryVisible(now=Date.now()){
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 return day>='2026-12-01'&&day<='2026-12-31';
}
export function frescoHatch(day:number){
 const prop=PROPS[day-1],{x,y,width,height,points:p}=geometry(prop);
 return {x,y,width,height,hingeRight:[7,14,16,21,23,24].includes(day),shape:prop.shape,name:prop.name,lining:['#81524d','#586b53','#46656b','#856742','#6f5874','#956b52'][(day-1)%6],clip:`polygon(${p.map(([a,b])=>`${a}% ${b}%`).join(',')})`,outline:p.map(([a,b],i)=>`${i?'L':'M'}${a} ${b}`).join(' ')+'Z',backgroundSize:`${10000/width}% ${10000/height}%`,backgroundPosition:`${(x-width/2)/(100-width)*100}% ${(y-height/2)/(100-height)*100}%`};
}
