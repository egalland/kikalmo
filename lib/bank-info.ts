// Client-safe catalogue sizes; answers remain server-only.
export const BANK_VERSION='2026-10-24-1000';
export const QUESTION_COUNTS={"general":12000,"cinema":1000,"people":1000,"world":1000,"animals":1000,"videogames":1000,"series":1000,"food":1000,"music":1000,"characters":1000,"expressions":1000,"objects":1000,"myths":1000,"noel":146} as const;
// Accessible draw counts; the full bank remains for games already in progress.
export const ACCESSIBLE_QUESTION_COUNTS={"general":1430,"cinema":82,"people":79,"world":113,"animals":88,"videogames":110,"series":114,"food":130,"music":156,"characters":161,"expressions":108,"objects":172,"myths":117} as const;
