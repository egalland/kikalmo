/** Embroidered numbers scattered over props, shelves and decorations, away from faces. */
export const ADVENT_SPOTS=[
 [25,8],[74,14],[7,27],[43,20],[84,9],[14,16],
 [36,35],[63,18],[44,31],[7,72],[39,68],[95,33],
 [13,38],[52,5],[70,35],[52,61],[25,82],[96,83],
 [5,91],[60,75],[95,70],[51,92],[20,72],[95,7],
] as const;
/** The public entry appears only during the live advent season, in Paris time. */
export function adventEntryVisible(now=Date.now()){
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 return day>='2026-12-01'&&day<='2026-12-31';
}

/** A hatch samples the exact area underneath it so its closed front is part of the fresco. */
export function frescoHatch(day:number){
 const [x,y]=ADVENT_SPOTS[day-1],width=4.8,height=8;
 return {x,y,width,height,backgroundSize:`${10000/width}% ${10000/height}%`,backgroundPosition:`${(x-width/2)/(100-width)*100}% ${(y-height/2)/(100-height)*100}%`};
}
