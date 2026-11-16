/** Die-cut flaps follow individual knitted props, away from the puppets' faces. */
export const ADVENT_SPOTS=[
 [41,7],[45,9],[49,16],[53,10],[59,9],[86,8],
 [94,7],[10,32],[8,46],[12,47],[16,47],[23,40],
 [19,89],[25,90],[37,86],[43,93],[48,84],[65,88],
 [39,69],[55,69],[93,39],[89,53],[97,56],[90,33],
] as const;
const PROPS:[number,number,string][]=[
 [4.8,10,'round'],[5.2,11,'round'],[5.2,11,'round'],[6,18,'stocking'],[6.4,12,'star'],[5,10,'round'],
 [7,13,'star'],[7.5,15,'round'],[6,16,'stocking'],[5.5,15,'stocking'],[5.5,15,'stocking'],[5.5,11,'bell'],
 [8,17,'moon'],[7,14,'star'],[8,22,'bag'],[7,12,'parcel'],[6,13,'cookie'],[10,21,'mushroom'],
 [6,13,'bag'],[10,12,'parcel'],[5,11,'round'],[5,11,'round'],[5,10,'round'],[6,12,'star'],
];
const outlines:Record<string,number[][]>={
 stocking:[[8,3],[76,2],[80,56],[98,70],[96,88],[80,98],[35,96],[13,82],[17,64]],
 bell:[[48,2],[64,8],[71,30],[76,64],[95,81],[93,90],[7,90],[5,81],[23,64],[29,30],[36,8]],
 moon:[[73,2],[48,12],[33,32],[32,55],[45,75],[68,83],[93,77],[80,96],[53,99],[26,87],[9,64],[4,38],[18,15],[44,3]],
 bag:[[37,3],[63,3],[67,22],[84,46],[97,75],[90,93],[65,99],[31,98],[8,90],[3,74],[17,45],[34,23]],
 parcel:[[12,8],[47,3],[86,8],[98,27],[96,84],[84,97],[16,96],[3,82],[3,26]],
 cookie:[[45,2],[61,8],[65,25],[88,25],[98,38],[88,51],[73,49],[69,62],[88,82],[84,96],[67,98],[50,78],[31,98],[14,93],[13,79],[31,60],[26,49],[11,53],[2,40],[10,26],[34,26],[33,11]],
 mushroom:[[49,2],[73,5],[92,20],[99,38],[90,48],[64,51],[68,90],[60,98],[38,98],[31,89],[35,51],[10,48],[1,36],[9,20],[28,6]],
};
function points(shape:string){if(shape==='star')return Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,r=i%2?22:48;return [50+Math.cos(a)*r,50+Math.sin(a)*r];});if(shape==='round')return Array.from({length:40},(_,i)=>{const a=i/40*Math.PI*2,r=47+Math.sin(i*1.7)*1.1;return [50+Math.cos(a)*r,50+Math.sin(a)*r];});return outlines[shape];}
export function adventEntryVisible(now=Date.now()){
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 return day>='2026-12-01'&&day<='2026-12-31';
}
export function frescoHatch(day:number){
 const [x,y]=ADVENT_SPOTS[day-1],[width,height,shape]=PROPS[day-1],p=points(shape);
 return {x,y,width,height,shape,clip:`polygon(${p.map(([a,b])=>`${a}% ${b}%`).join(',')})`,outline:p.map(([a,b],i)=>`${i?'L':'M'}${a} ${b}`).join(' ')+'Z',backgroundSize:`${10000/width}% ${10000/height}%`,backgroundPosition:`${(x-width/2)/(100-width)*100}% ${(y-height/2)/(100-height)*100}%`};
}
