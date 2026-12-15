export const TIERS = ['Bronze', 'Argent', 'Or', 'Platine', 'Diamant'] as const;

const mixedRooms=new Set(['general','quiz-general','quiz-general-qcm','quiz-general-rebus']);
export const isMixedRoom=(room:string)=>mixedRooms.has(room);
// A solve in a mixed room can advance both the room and the question's theme.
const roomBadgeLevels=[10,30,75,150,300] as const;
const mixedBadgeLevels=[20,60,150,300,600] as const;
const levelsForRoom=(id:string)=>isMixedRoom(id)?mixedBadgeLevels:roomBadgeLevels;

// Row order matches the four-column atlas of room illustrations.
const roomBadgeSubjects=[
 ['general','Le grand mélange'],['people','Voix célèbres'],['world','Tour du monde'],['animals','Drôles de bêtes'],
 ['videogames','À vos manettes'],['series','Encore un épisode'],['food','À table !'],['music','Sur la bonne piste'],
 ['characters','Têtes d’affiche'],['expressions','Façon de parler'],['objects','Sous votre nez'],['myths','Il était une légende'],
] as const;

export const ROOM_BADGES=[
 {id:'cinema',title:'Salle obscure',art:null},
 ...roomBadgeSubjects.map(([id,title],art)=>({id,title,art})),
].map(badge=>({...badge,category:'Salons' as const,levels:levelsForRoom(badge.id)}));

const quizSubjects=[
 ['general','Général'],['general-qcm','Général · QCM'],['general-rebus','Général · Rébus'],['cinema','Cinéma'],
 ['people','Personnalités'],['world','Voyage & lieux'],['animals','Animaux'],['videogames','Jeux vidéo'],
 ['series','Séries & dessins animés'],['food','Cuisine & gourmandises'],['music','Musique'],['characters','Personnages cultes'],
 ['expressions','Expressions françaises'],['objects','Objets du quotidien'],['myths','Mythes & légendes'],['science','Sciences & nature'],
] as const;
export const QUIZ_BADGES=quizSubjects.map(([key,subject])=>({
 id:`quiz-${key}` as const,title:'QUIZKALMO · '+subject,category:'QUIZKALMO' as const,
 goal:key.startsWith('general')?'Bonnes réponses dans le salon QUIZKALMO « '+subject+' »'
  :'Bonnes réponses sur le thème « '+subject+' » dans QUIZKALMO, y compris dans les salons généraux',levels:levelsForRoom('quiz-'+key),
}));

export const CHRISTMAS_BADGES=[
 {id:'noel',title:'Noël sans voyelles',category:'Événements',icon:'tree',goal:'Bonnes réponses de Noël dans Kikalmo, y compris dans le salon général',levels:[5,15,35,65,100]},
 {id:'quiz-noel',title:'Le grand quiz de Noël',category:'Événements',icon:'stocking',goal:'Bonnes réponses de Noël dans QUIZKALMO, y compris dans les salons généraux',levels:[5,15,35,65,100]},
] as const;
export const christmasCollectionSources=['noel','quiz-noel','avent','vestiaire-noel'] as const;
const christmasCollectionBadge={id:'collection-noel',title:'Collection de Noël 2026',category:'Événements',
 icon:'gifts',goal:'Chaque palier de Noël compte, y compris les quatre premiers de cette collection. Pour le Diamant, complète les quatre écussons.',levels:[1,4,9,15,23]} as const;
const overallCollectionBadge={id:'collection-ecussons',title:'Collectionneur d’écussons',category:'Collection',
 icon:'trophy',goal:'Obtiens 5 écussons différents pour débloquer le Bronze. Collectionneur compte alors dans ton total. À 40 écussons différents, le Diamant porte ton total à 41. Ensuite, chaque nouvel écusson ou palier ajoute 1 au compteur.',levels:[5,10,20,30,40]} as const;

const individualBadges = [
 {id:'habitue', title:'Habitué des salons', category:'Kikalmo', icon:'sofa', goal:'Parties de Kikalmo terminées', levels:[5,25,100,250,500]},
 {id:'chasseur', title:'Chasseur de mots', category:'Kikalmo', icon:'search', goal:'Bonnes réponses dans Kikalmo', levels:[10,50,250,1000,2000]},
 {id:'salons', title:'Tour des salons', category:'Kikalmo', icon:'compass', goal:'Salons différents avec une bonne réponse', levels:[3,6,10,13,65]},
 {id:'sans-pause', title:'Sans pause', category:'Kikalmo', icon:'bolt', goal:'Bonnes réponses consécutives dans un même salon', levels:[3,5,8,12,20]},
 ...ROOM_BADGES,
 {id:'quiz', title:'QUIZKALMO en série', category:'QUIZKALMO', icon:'bulb', goal:'Bonnes réponses dans QUIZKALMO', levels:[10,50,250,1000,2000]},
 {id:'sans-faute', title:'Sans faute', category:'QUIZKALMO', icon:'check', goal:'Bonnes réponses consécutives dans un même salon QUIZKALMO', levels:[3,5,8,12,20]},
 ...QUIZ_BADGES,
 {id:'rendez-vous', title:'Rendez-vous du jour', category:'Mot du jour', icon:'calendar', goal:'Mots du jour résolus', levels:[3,10,30,100,200]},
 {id:'chaque-jour', title:'Tous les jours', category:'Mot du jour', icon:'flame', goal:'Jours consécutifs avec un mot résolu', levels:[3,7,14,30,60]},
 {id:'podium', title:'Sur le podium', category:'Mot du jour', icon:'trophy', goal:'Places dans le top 3 final', levels:[1,5,15,40,80]},
 {id:'premiere-marche', title:'Première marche', category:'Mot du jour', icon:'crown', goal:'Premières places au classement final', levels:[1,3,10,25,50]},
 {id:'oeuf-365', title:'Il est où mon œuf ?', category:'Mot du jour', icon:'egg', goal:'Résous 365 mots du jour différents, à ton rythme.', levels:[365]},
 ...CHRISTMAS_BADGES,
 {id:'missions', title:'Au fil des quêtes', category:'Collection', icon:'compass', goal:'Missions hebdomadaires terminées', levels:[1,5,15,30,60]},
 {id:'vestiaire-noel',title:'Vestiaire de Noël',category:'Événements',icon:'costume',goal:'Costumes de Noël distincts achetés en boutique avec des pièces ou des étoiles de laine.',levels:[1,2,4,6,9]},
 {id:'grand-vestiaire',title:'Grand vestiaire',category:'Collection',icon:'wardrobe',
  goal:'Débloque des cosmétiques différents pour ton personnage. Achats, cadeaux et récompenses comptent chacun une seule fois par article.',levels:[5,15,35,70,120]},
 {id:'avent', title:'Calendrier de l’Avent 2026', category:'Événements', icon:'gift', goal:'Cases de l’Avent 2026 ouvertes', levels:[1,6,12,24]},
 {id:'alpha', title:'Participant Alpha', category:'Événements', icon:'flag', goal:'Avoir joué une partie ou lancé un Mot du jour avant le 1er décembre 2026', levels:[1]},
 {id:'beta', title:'Participant Bêta', category:'Événements', icon:'flag', goal:'Avoir joué une partie ou lancé un Mot du jour en décembre 2026, même avec le badge Alpha', levels:[1]},
 {id:'j-etais-la-avant', title:'J’étais là avant', category:'Événements', icon:'trex', goal:'Avoir joué une partie ou lancé un Mot du jour avant la sortie des écussons, le 3 décembre 2026 à 7 h 01 min 30 s (heure de Paris).', levels:[1]},
] as const;

export const BADGES=[...individualBadges,christmasCollectionBadge,overallCollectionBadge] as const;

export type BadgeId = typeof BADGES[number]['id'];
export type Badge = typeof BADGES[number];
// The fourth Christmas milestone used to pay Platinum. Its receipt stays valid
// as proof of completion. The four active milestones now pay tiers 1, 2, 3 and 5.
export function badgeTierAt(badge:Badge,step:number){
 return step;
}

export type BadgeProgress = {id:BadgeId; value:number; tier:number};
export const ALPHA_END = Date.parse('2026-12-01T00:00:00+01:00');
export const BETA_END = Date.parse('2027-01-01T00:00:00+01:00');
// Première publication des écussons, version 185.
export const BADGES_LAUNCHED_AT = Date.parse('2026-12-03T06:01:30.155Z');

export function participatedInBeta(stamp:number|null|undefined) {
 return stamp!=null&&stamp>=ALPHA_END&&stamp<BETA_END;
}

export function badgeProgress(values:Partial<Record<BadgeId,number>>, credited:ReadonlyMap<string,number>=new Map(),
 thematic:ReadonlyMap<string,number>=new Map()):BadgeProgress[] {
 function progressFor(badge:Badge,value:number):BadgeProgress {
  const {id,levels}=badge;
  const earned=Math.min(levels.length,credited.get(id)??0);
  const updated=Math.max(value,levels[earned-1]??0);
  return {id,value:updated,tier:badgeTierAt(badge,levels.filter(target=>updated>=target).length)};
 }
 const progress=individualBadges.map(badge=>{
  // After visiting all 13 rooms, count at most five correct answers per room.
  const value=badge.id==='salons'&&values.salons===ROOM_BADGES.length
   ? Math.max(ROOM_BADGES.length,ROOM_BADGES.reduce((sum,room)=>sum+Math.min(5,values[room.id]??0),0))
   : (values[badge.id]??0)+(thematic.get(badge.id)??0);
  return progressFor(badge,value);
 });
 let points=progress.filter(({id})=>christmasCollectionSources.some(source=>source===id)).reduce((sum,b)=>sum+b.tier,0);
 // Count each lower tier only after independently reaching its threshold.
 let christmasTier=0;
 for(const threshold of christmasCollectionBadge.levels){
  if(points<threshold)break;
  if(++christmasTier<christmasCollectionBadge.levels.length)points++;
 }
 progress.push({id:'collection-noel',tier:christmasTier,value:points});
 // Bronze requires five other badges. Once unlocked, Collectionneur itself counts once.
 const others=progress.filter(({tier})=>tier>0).length;
 const unlocked=others>=overallCollectionBadge.levels[0]||(credited.get(overallCollectionBadge.id)??0)>0;
 const total=others+Number(unlocked);
 // Only distinct badges can trigger Diamond. Later upgrades never feed back into eligibility.
 const collector=progressFor(overallCollectionBadge,total);
 progress.push(collector);
 collector.value=profileBadgeCount(progress);
 return progress;
}

export function profileBadgeCount(badges:readonly BadgeProgress[],history?:ReadonlyMap<BadgeId,ReadonlyMap<number,number>>){
 const distinct=badges.filter(b=>b.tier>0).length;
 const diamondTier=overallCollectionBadge.levels.length;
 const diamond=badges.find(b=>b.id===overallCollectionBadge.id&&b.tier===diamondTier);
 if(!diamond)return distinct;
 let total=distinct+1;
 const diamondAt=history?.get(diamond.id)?.get(diamondTier);
 if(diamondAt===undefined)return total;
 // Compare award timestamps before converting them to Paris calendar dates.
 // Tier 1 is already included in distinct. Ignore the batch that unlocked Diamond.
 for(const {id,tier} of badges){
  const awards=history?.get(id);
  if(!awards||id===diamond.id)continue;
  for(const [level,stamp] of awards){
   if(level>1&&level<=tier&&stamp>diamondAt)total++;
  }
 }
 return total;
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

export type BadgeCurrency='room'|'daily';

// Keep credited amounts stable for each existing palier.
export function badgeReward(badge:Badge,tier:number):{currency:BadgeCurrency;amount:number}{
 if(!Number.isInteger(tier)||tier<1||tier>badgeTierAt(badge,badge.levels.length)) return {currency:badge.category==='Mot du jour'?'daily':'room',amount:0};
 if(badge.id==='oeuf-365') return {currency:'daily',amount:80};
 if(badge.levels.length===1) return {currency:'room',amount:25};
 if(badge.category==='Mot du jour') return {currency:'daily',amount:[5,10,20,40,80][tier-1]??0};
 return {currency:'room',amount:(badge.id==='avent'?[15,35,70,120]:[20,50,100,200,400])[tier-1]??0};
}

export type MatchOutcome = {room:string; game:string; endedAt:number; rank:number|null; score:number; outcomes:string; current:number};
const roomBadges=[...ROOM_BADGES,...QUIZ_BADGES,...CHRISTMAS_BADGES];

// Keep a newly completed tier full until the next question.
export function roomBadgeMeter({id,value,tier}:BadgeProgress,solved=false){
 const badge=roomBadges.find(b=>b.id===id);
 if(!badge)return;
 const maxed=tier===badge.levels.length;
 const reached=solved&&tier>0&&value===badge.levels[tier-1];
 const step=maxed||reached?tier-1:tier;
 const target=badge.levels[step];
 return {target,level:TIERS[step],value:Math.min(value,target),maxed,reached,title:badge.title};
}

const thematicBadges=new Set<string>(roomBadges
 .map(b=>b.id).filter(id=>!mixedRooms.has(id)));

// The reveal and the score calculation must select the same thematic badge.
export function answerBadgeId(room:string,theme?:string):string {
 return mixedRooms.has(room)&&theme&&thematicBadges.has(theme)&&theme.startsWith('quiz-')===room.startsWith('quiz-')
  ? theme : room;
}

// Mixed-room answers count for a second badge, never a second game, visit, streak or point.
export function thematicSolves(matches:MatchOutcome[],questions:readonly {theme:string}[]){
 const counts=new Map<string,number>();
 for(const match of matches){
  if(!mixedRooms.has(match.room))continue;
  for(const entry of match.outcomes.split(',')){
   const [,solved,index]=entry.split(':');
   if(solved!=='1'||!index)continue; // Earlier outcomes may have no catalogue index.
   const theme=answerBadgeId(match.room,questions[Number(index)]?.theme);
   if(theme===match.room)continue;
   counts.set(theme,(counts.get(theme)??0)+1);
  }
 }
 return counts;
}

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


// Only committed room records count. A null rank keeps unfinished games out of totals.
export function liveMatch(room:string,state:Pick<import("./game").State,"game"|"matchRounds"|"deck">,player:string,now:number):MatchOutcome|undefined {
 const rounds=state.matchRounds?.[player];
 if(!state.game||!rounds||!Object.values(rounds).some(r=>r.points>0))return;
 const outcomes=Object.entries(rounds).sort(([a],[b])=>Number(a)-Number(b))
  .map(([round,r])=>{
   const index=state.deck?.[Number(round)-1];
   const includeIndex=r.points>0&&mixedRooms.has(room)&&Number.isInteger(index);
   return round+':'+Number(r.points>0)+(includeIndex?':'+index:'');
  }).join(',');
 return {room,game:state.game,endedAt:now,rank:null,score:0,outcomes,current:0};
}

export function includeLive(matches:MatchOutcome[],live?:MatchOutcome){
 return live&&!matches.some(m=>m.room===live.room&&m.game===live.game)?[...matches,live]:matches;
}
