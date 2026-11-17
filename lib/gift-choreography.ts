/** A stable daily gesture: preview and real claims show the same opening. */
export const GIFT_GESTURES=['lift','sway','peek','unfold'] as const;
export function giftChoreography(day:number){
 const index=((Math.trunc(day)-1)%24+24)%24;
 const gesture=GIFT_GESTURES[index%GIFT_GESTURES.length];
 return {gesture,lootDelay:2.02+(index%4)*.08,stagger:gesture==='unfold'?.34:.23,
  caption:{lift:'Une petite surprise se soulève…',sway:'Les merveilles prennent leur envol…',peek:'Quelque chose se cache dans la laine…',unfold:'Les cadeaux se dévoilent un à un…'}[gesture]};
}
