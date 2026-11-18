/** Shared by the real claim and the admin demo. Timings are in milliseconds. */
export const GIFT_RECAP_MS = 4500;
export const GIFT_LOOT_MS = 1250;
export const GIFT_GESTURES = ['lift', 'sway', 'peek', 'unfold'] as const;

const timings = {
 lift: { burstAt: 1570, direction: 1, stagger: 120 },
 sway: { burstAt: 1660, direction: -1, stagger: 145 },
 peek: { burstAt: 1780, direction: 1, stagger: 120 },
 unfold: { burstAt: 1610, direction: -1, stagger: 210 },
} as const;

export function giftChoreography(day: number) {
 const index = ((Math.trunc(day) - 1) % 24 + 24) % 24;
 const gesture = GIFT_GESTURES[index % GIFT_GESTURES.length];
 return { gesture, ...timings[gesture] };
}
