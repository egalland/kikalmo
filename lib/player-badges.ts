export const TIERS = ['Bronze', 'Argent', 'Or', 'Platine'] as const;

export const BADGES = [
 {id:'habitue', title:'Habitué des salons', category:'Kikalmo', icon:'sofa', goal:'Parties de Kikalmo terminées', levels:[5,25,100,250]},
 {id:'chasseur', title:'Chasseur de mots', category:'Kikalmo', icon:'search', goal:'Bonnes réponses dans Kikalmo', levels:[10,50,250,1000]},
 {id:'salons', title:'Tour des salons', category:'Kikalmo', icon:'compass', goal:'Salons différents avec une bonne réponse', levels:[3,6,10,13]},
 {id:'cinema', title:'Salle obscure', category:'Kikalmo', icon:'film', goal:'Bonnes réponses dans le salon Cinéma', levels:[10,30,75,150]},
 {id:'sans-pause', title:'Sans pause', category:'Kikalmo', icon:'bolt', goal:'Bonnes réponses consécutives dans un même salon', levels:[3,5,8,12]},
 {id:'quiz', title:'Quiz en série', category:'Quiz', icon:'bulb', goal:'Bonnes réponses en Quiz', levels:[10,50,250,1000]},
 {id:'sans-faute', title:'Sans faute', category:'Quiz', icon:'check', goal:'Bonnes réponses consécutives dans un même salon de quiz', levels:[3,5,8,12]},
 {id:'rendez-vous', title:'Rendez-vous du jour', category:'Mot du jour', icon:'calendar', goal:'Mots du jour résolus', levels:[3,10,30,100]},
 {id:'chaque-jour', title:'Tous les jours', category:'Mot du jour', icon:'flame', goal:'Jours consécutifs avec un mot résolu', levels:[3,7,14,30]},
 {id:'podium', title:'Sur le podium', category:'Mot du jour', icon:'trophy', goal:'Places dans le top 3 final', levels:[1,5,15,40]},
 {id:'premiere-marche', title:'Première marche', category:'Mot du jour', icon:'crown', goal:'Premières places au classement final', levels:[1,3,10,25]},
 {id:'avent', title:'Calendrier de l’Avent 2026', category:'Événements', icon:'gift', goal:'Cases de l’Avent 2026 ouvertes', levels:[1,6,12,24]},
 {id:'alpha', title:'Participant Alpha', category:'Événements', icon:'flag', goal:'Première partie avant le 1er décembre 2026', levels:[1]},
 {id:'beta', title:'Participant Bêta', category:'Événements', icon:'flag', goal:'Première partie en décembre 2026', levels:[1]},
] as const;

export type BadgeId = typeof BADGES[number]['id'];
export type Badge = typeof BADGES[number];
export type BadgeProgress = {id:BadgeId; value:number; tier:number};
export const profileVisibilities = ['private','friends','public'] as const;
export type ProfileVisibility = typeof profileVisibilities[number];
export const ALPHA_END = Date.parse('2026-12-01T00:00:00+01:00');
export const BETA_END = Date.parse('2027-01-01T00:00:00+01:00');

export function cohort(first:number|null) {
 if (first === null) return null;
 return first < ALPHA_END ? 'alpha' : first < BETA_END ? 'beta' : null;
}

export function badgeProgress(values:Partial<Record<BadgeId,number>>):BadgeProgress[] {
 return BADGES.map(({id,levels})=>{
  const value = values[id] ?? 0;
  return {id,value,tier:levels.filter(target=>value>=target).length};
 });
}

export function longestDailyStreak(days:string[]) {
 let best=0, streak=0, previous=NaN;
 for (const day of [...new Set(days)].sort()) {
  const stamp=Date.parse(day+'T00:00:00Z');
  streak=stamp-previous===86400000?streak+1:1;
  best=Math.max(best,streak);
  previous=stamp;
 }
 return best;
}

export type MatchOutcome = {room:string; game:string; endedAt:number; rank:number|null; score:number; outcomes:string; current:number};
export type RoomStats = {games:number; wins:number; correct:number; rounds:number; streak:number};
export function roomStats(matches:MatchOutcome[]):Map<string,RoomStats> {
 const rooms = new Map<string,RoomStats & {run:number}>();
 for (const match of matches) {
  const stats=rooms.get(match.room) ?? {games:0,wins:0,correct:0,rounds:0,streak:0,run:0};
  if (match.rank!==null) {
   stats.games++;
   if (match.rank===1 && match.score>0) stats.wins++;
  }
  let previous=0;
  for (const result of match.outcomes.split(',').filter(Boolean)) {
   const [round,solved]=result.split(':').map(Number);
   if (round!==previous+1) stats.run=0;
   stats.run=solved?stats.run+1:0;
   stats.correct+=solved;
   stats.rounds++;
   stats.streak=Math.max(stats.streak,stats.run);
   previous=round;
  }
  if (previous!==10 || match.rank===null) stats.run=0;
  rooms.set(match.room,stats);
 }
 return rooms;
}
