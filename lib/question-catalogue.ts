// The readable JSON is the editorial source. Only its compressed copy enters the Worker build.
import {gunzipSync} from 'node:zlib';
import {Buffer} from 'node:buffer';
import packed from './question-catalogue-packed.json';
import christmas from './christmas-illustrations.json';
import type {Question} from './game';
import {addMusicEdition} from './music-edition';
import tracks from './blind-test.json';
import musicClues from './tubes.json';

const bank:Question[]=JSON.parse(gunzipSync(Buffer.from(packed.gzip,'base64')).toString('utf8'));
addMusicEdition(bank,tracks,musicClues);
// Quiz answers such as "Vrai" need the question's own source. Never match by title across themes.
const byKey:Record<string,{url:string;page:string;fallback:string}>=christmas;
for(const q of bank){
 if(q.archived||(q.theme!=='noel'&&q.theme!=='quiz-noel'))continue;
 const art=byKey[q.quiz?.id??q.answer];
 if(!art)continue;
 q.wiki=decodeURIComponent(art.page.split('/wiki/')[1]);
 q.illustration={...art,credit:'Wikipédia — source et crédits sur la fiche'};
}
export default bank;
