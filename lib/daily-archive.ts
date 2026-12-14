import 'server-only';
import {CHRISTMAS_QUESTIONS,DAILY_QUESTIONS,christmasQuestion} from './daily-bank';
import {dailyDay} from './daily-ranking';
import {mask,normalize} from './game';

export type ArchivedChallenge={
  day:string;
  category:string;
  prompt:string;
  answer:string;
  attribution?:string;
  source?:string;
};

// Only publish reviewed texts and titles. Never copy free text, URLs or clues
// from a legacy record, and keep film dialogue out of the public archive.
const publishable=new Map([
  ...DAILY_QUESTIONS.filter(q=>['Poésie','Citation','Chanson','Expression ou proverbe'].includes(q.category)),
  ...CHRISTMAS_QUESTIONS.filter(q=>['Titre de chanson','Titre de film','Tradition de Noël'].includes(q.attribution))
].map(q=>[q.answer,q]));

type StoredQuestion={answer:string;aliases?:string[]};
function readQuestion(value:string):StoredQuestion|undefined {
  try {
    const q=JSON.parse(value);
    if(typeof q?.answer==='string' && normalize(q.answer) &&
      (q.aliases===undefined || (Array.isArray(q.aliases) && q.aliases.every((a:unknown)=>typeof a==='string'))))return q;
  } catch {
    // Older rows can be incomplete. Never use an unreadable active challenge.
  }
}

export async function pastChallenges(db:D1Database,now=Date.now()):Promise<ArchivedChallenge[]> {
  if(!db)return [];
  const today=dailyDay(now);
  type Row={day:string;question:string};
  let rows:Row[];
  try {
    // Include the active record in the same snapshot only to exclude repeats.
    rows=(await db.prepare(`
      SELECT day, question FROM daily_challenges
      WHERE day BETWEEN date(?1, '-365 days') AND ?1 AND day=date(day, '+0 days')
      ORDER BY day DESC LIMIT 366
    `).bind(today).all<Row>()).results;
  } catch {
    // A preview may have no D1 binding or no migrated table.
    return [];
  }
  const active=rows[0]?.day===today ? readQuestion(rows[0].question) : christmasQuestion(today);
  if(!active)return [];
  const seen=new Set([active.answer,...(active.aliases??[])].map(normalize));
  const archive:ArchivedChallenge[]=[];
  for(const row of rows) {
    if(row.day>=today)continue;
    const stored=readQuestion(row.question);
    const q=stored && publishable.get(stored.answer);
    if(!q)continue;
    const keys=[q.answer,...(q.aliases??[]),...(stored.aliases??[])].map(normalize);
    if(keys.some(key=>seen.has(key)))continue;
    for(const key of keys)seen.add(key);
    const {category,answer,attribution,wiki}=q;
    const entry:ArchivedChallenge={day:row.day,category,answer,prompt:mask(answer)};
    if(attribution && attribution!==category)entry.attribution=attribution;
    if(/^https:\/\/fr\.(wikipedia|wikisource|wiktionary)\.org\/wiki\/\S+$/.test(wiki))entry.source=wiki;
    archive.push(entry);
  }
  return archive;
}
