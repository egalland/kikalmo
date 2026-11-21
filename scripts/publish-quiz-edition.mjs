import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {packQuestionCatalogue} from './pack-question-catalogue.mjs';
import {refineCatalogue} from './refine-quiz-catalogue.mjs';
import {visualEdition} from './quiz-visual-edition.mjs';
import {rebusEdition} from './quiz-rebus-edition.mjs';
import {screenCultureEdition} from './quiz-screen-culture.mjs';
import {discoveryCultureEdition} from './quiz-discovery-culture.mjs';
import {musicEdition} from './quiz-music-edition.mjs';

import {licensedTracksEdition} from './quiz-licensed-tracks.mjs';
import {nameAliasesEdition} from './quiz-name-aliases.mjs';
import {musicListeningEdition} from './quiz-listening-edition.mjs';

import {classicPostersEdition} from './quiz-classic-posters.mjs';
import {ghanaPostersEdition} from './quiz-ghana-posters.mjs';
import {popAndPostersEdition} from './quiz-pop-and-posters.mjs';

const illustratedEdition = '2026-11-10-quiz-illustrated';
const listeningEdition = '2026-11-10-quiz-ecoute';
const firstPosterEdition = '2026-11-10-quiz-affiches';
const popEdition = '2026-11-21-quiz-pop-et-cinema';
const version = '2026-11-21-quiz-reprises-video';
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const write = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
const bankPath = 'lib/question-bank.json';
const auditPath = 'data/quiz-bank-audit.json';
const infoPath = 'lib/quiz-bank-info.json';
const previous = read(infoPath);
// An explicit v116 catalogue permits reproducing this edition after publication.
const originalPath = process.argv[2];
const baseline = read(originalPath || bankPath);
if (originalPath) {
  const digest = createHash('sha256').update(JSON.stringify(baseline)).digest('hex');
  if (digest !== '7634602646a16190b58db875838ffac5ea95beca6a9baf5d7d38f60e1352a8bb') throw Error('The supplied input is not the v116 catalogue');
}
const priorAudit = read(auditPath);
let bank = baseline;
if (originalPath || previous.version === '2026-11-09-quiz-1000') {
  bank = structuredClone(baseline);
  for (const revise of [refineCatalogue, visualEdition, rebusEdition, musicEdition, screenCultureEdition, discoveryCultureEdition]) bank = await revise(bank);
} else if (![illustratedEdition, listeningEdition, firstPosterEdition, popEdition, version].includes(previous.version)) {
  throw Error('Unexpected original quiz edition');
}
if (originalPath || ![listeningEdition,firstPosterEdition,popEdition,version].includes(previous.version)) {
  bank = await musicListeningEdition(bank);
  bank = await licensedTracksEdition(bank);
  bank = await nameAliasesEdition(bank);
}
if (originalPath || ![firstPosterEdition,popEdition,version].includes(previous.version)) bank = ghanaPostersEdition(classicPostersEdition(bank));
bank = popAndPostersEdition(bank);
if (bank.length !== baseline.length) throw Error('The room decks reference existing catalogue indices');
const themes = {};
const counts = {'quiz-general':0, 'quiz-general-qcm':0, 'quiz-general-rebus':0};
for (const [index, entry] of bank.entries()) {
  const old = baseline[index], q = entry.quiz;
  if (!q) {
    if (JSON.stringify(old) !== JSON.stringify(entry)) throw Error('A word record changed: ' + index);
    continue;
  }
  if (q.id !== old.quiz?.id || q.category !== old.quiz.category || entry.answer !== q.answer) throw Error('Invalid quiz migration at ' + index);
  const theme = themes[q.category] ??= {total:0, formats:{}, illustrated:0, audio:0};
  theme.total++;
  theme.formats[q.type] = (theme.formats[q.type] || 0) + 1;
  if (q.image || q.src || q.posterCard) theme.illustrated++;
  if (q.audio || q.tune) theme.audio++;
  counts['quiz-general']++;
  if (q.type === 'qcm') counts['quiz-general-qcm']++;
  if (q.type === 'rebus') counts['quiz-general-rebus']++;
}
for (const [category, theme] of Object.entries(themes)) {
  if (theme.total !== 1000) throw Error(category + ': expected 1000 questions');
  counts['quiz-'+category] = theme.total;
}
if (counts['quiz-general'] !== 13000) throw Error('Expected 13000 quiz questions');
write(bankPath,bank);
write(auditPath,{version, targetPerTheme:1000, total:13000, source:priorAudit.source, license:priorAudit.license, media:"Enregistrements d’artistes sous licence Creative Commons et affiches d’exploitation recadrées, crédités dans les corrections. Les anciens médias sont conservés pour les parties déjà lancées.", themes});
write(infoPath,{version, counts});
packQuestionCatalogue();
console.log(JSON.stringify({version, counts, themes}));
