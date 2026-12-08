import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, statSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

const readJson = file => JSON.parse(readFileSync(file, 'utf8'));
const digest = value => createHash('sha256').update(value).digest('hex');
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .toLowerCase().replaceAll('œ','oe').replaceAll('æ','ae').replace(/[^a-z0-9]/g,'');
const bank = readJson('lib/question-bank.json');
const info = readJson('lib/quiz-bank-info.json');
const packed = readJson('lib/question-catalogue-packed.json');
const unpacked = gunzipSync(Buffer.from(packed.gzip, 'base64')).toString('utf8');
assert.equal(digest(unpacked), packed.sha256);
assert.deepEqual(JSON.parse(unpacked), bank, 'Worker payload matches editable source');

// Room state stores indexes. V116 already shipped these word rows and quiz identities.
const wordRows = bank.flatMap((entry, i) => entry.quiz || entry.theme==='noel' ? [] : [[i, entry]]);
const identities = bank.flatMap((entry, i) => entry.quiz && entry.theme!=='quiz-noel' ? [[i, entry.quiz.id, entry.quiz.category]] : []);
assert.equal(digest(JSON.stringify(wordRows)), '5404baa5adc74b3f4b2d894f0c01017d7ef3b4a6b8de8987597adb0ebb0a705a');
assert.equal(digest(JSON.stringify(identities)), 'ba4a3d652599647da80fa08ed3e5dccff4c71e4279cf1a43b4b2420457f58961');

const quizRows = bank.filter(entry => entry.quiz && entry.theme!=='quiz-noel');
const formats = new Map(), categories = new Map(), signatures = new Set(), families = new Set();
const rebuses = new Set(), images = new Set(), clips = new Set();
const mediaChecked = new Set();
function checkAsset(path, extensions, id) {
  assert.match(path, /^\/quiz\/[\w/-]+\.[a-z0-9]+$/, id);
  assert.match(path, extensions, id);
  if (mediaChecked.has(path)) return;
  assert.ok(statSync('public' + path).size > 100, id + ' has a local media file');
  mediaChecked.add(path);
}
for (const row of quizRows) {
  const q = row.quiz;
  assert.ok(q.prompt?.trim() && q.answer?.trim(), q.id);
  assert.equal(q.answer, row.answer, q.id);
  formats.set(q.type, (formats.get(q.type) ?? 0) + 1);
  categories.set(q.category, (categories.get(q.category) ?? 0) + 1);
  if (q.sources) {
    for (const source of q.sources) assert.match(source, /^https:\/\/[^\s]+$/, q.id);
  }
  if (q.id.startsWith('bank1000-')) {
    assert.ok(!q.hint && !q.clues && !row.hint, q.id);
    assert.ok(q.family, q.id);
    if (!q.image && !q.audio) assert.ok(q.sources?.length, 'Missing source for ' + q.id);
    const family = q.category + ':' + q.family;
    assert.ok(!families.has(family), 'Repeated family ' + family);
    families.add(family);
    const signature = JSON.stringify([q.category, q.type, q.prompt, q.image, q.audio, q.pairs || q.items || q.answer]);
    assert.ok(!signatures.has(signature), 'Repeated question ' + q.id);
    signatures.add(signature);
  }
  if (q.options) {
    assert.equal(q.options.length, q.type === 'tf' ? 2 : 4, q.id);
    assert.equal(new Set(q.options.map(normalize)).size, q.options.length, q.id);
    assert.ok(q.options.includes(q.answer), q.id);
    const accepted = new Set([q.answer, ...(q.aliases || [])].map(normalize));
    assert.equal(q.options.filter(option => accepted.has(normalize(option))).length, 1, q.id);
  }
  if (q.type === 'match') {
    assert.equal(q.pairs.length, 5, q.id);
    for (const side of [0, 1]) {
      const maxLength = side === 0 ? 38 : 45;
      assert.ok(q.pairs.every(pair => pair[side]?.trim() && pair[side].length <= maxLength), q.id);
      assert.equal(new Set(q.pairs.map(pair => normalize(pair[side]))).size, 5, q.id);
    }
  }
  if (q.type === 'order') {
    assert.equal(q.items.length, 4, q.id);
    assert.equal(new Set(q.items).size, 4, q.id);
    if (q.id.startsWith('bank1000-')) {
      const years = [...q.explain.matchAll(/: ((?:18|19|20)\d{2})/g)].map(match => Number(match[1]));
      assert.equal(years.length, 4, q.id);
      assert.deepEqual(years, [...years].sort((a,b) => a-b), q.id);
      assert.equal(new Set(years).size, 4, q.id);
    }
  }
  if (q.image) checkAsset(q.image, /\.(?:svg|png|webp|jpe?g|avif)$/, q.id);
  if (q.type === 'rebus') {
    assert.ok(q.image && !q.tiles && !q.visual, q.id + ' is exclusively illustrated');
    assert.ok(q.explain?.trim(), q.id + ' explains the sounds after reveal');
    rebuses.add(q.image);
    if (q.image.endsWith('.svg')) {
      const image = readFileSync('public' + q.image, 'utf8');
      assert.doesNotMatch(image, /<(?:text|foreignObject)\b|\p{Extended_Pictographic}/u, q.id);
    }
  } else if (q.image) images.add(q.image);
  if (q.audio) {
    checkAsset(q.audio, /\.(?:mp3|ogg|opus|wav|webm|m4a)$/, q.id);
    clips.add(q.audio);
  }
}
assert.equal(quizRows.length, 13000);
assert.equal(categories.size, 13);
for (const [category, count] of categories) {
  assert.equal(count, 1000, category);
  assert.equal(info.counts['quiz-' + category], count, category);
}
assert.equal(info.counts['quiz-general'], quizRows.length);
assert.equal(info.counts['quiz-general-qcm'], formats.get('qcm'));
assert.equal(info.counts['quiz-general-rebus'], formats.get('rebus'));
assert.ok(rebuses.size >= 20 && images.size > 2 && clips.size > 6, 'distinct local media for each new question format');
console.log(`Passed catalogue: 13 × 1000, durable indexes, matching compressed payload, 5-way associations, ${rebuses.size} rebus boards, ${images.size} other illustrations and ${clips.size} audio files.`);

const christmasWords=bank.filter(row=>row.theme==='noel');
const christmasQuiz=bank.filter(row=>row.theme==='quiz-noel'&&!row.archived).map(row=>row.quiz);
const tunes=readJson('lib/quiz-tunes.json');
assert.equal(christmasWords.length,146);
assert.equal(new Set(christmasWords.map(q=>normalize(q.answer))).size,christmasWords.length);
assert.equal(christmasQuiz.length,info.counts['quiz-noel']);
for(const word of christmasWords.filter(q=>!q.archived)){
 assert.doesNotMatch(word.answer,/[()\[\]]/u);
 assert.ok(word.hint.length>=15,word.answer);
 const answerForms=[word.answer,...word.aliases||[]].map(normalize).filter(form=>form.length>=3);
 assert.ok(!answerForms.some(form=>normalize(word.hint).includes(form)),word.answer);
}
assert.equal(new Set(christmasQuiz.map(q=>q.id)).size,christmasQuiz.length);
assert.equal(christmasQuiz.filter(q=>q.poster).length,8);
assert.equal(christmasQuiz.filter(q=>q.tune).length,8);
for(const q of christmasQuiz){
 assert.ok(q.prompt?.trim()&&q.answer?.trim(),q.id);
 if(q.image)checkAsset(q.image,/\.webp$/,q.id);
 if(q.tune)assert.ok(tunes[q.tune]?.notes.length,q.id);
 if(q.options){
  assert.equal(q.options.length,q.type==='tf'?2:4,q.id);
  assert.equal(new Set(q.options.map(normalize)).size,q.options.length,q.id);
  assert.ok(q.options.includes(q.answer),q.id);
 }
}
