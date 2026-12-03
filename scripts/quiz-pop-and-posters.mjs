import {readFileSync} from 'node:fs';

const media = JSON.parse(readFileSync(new URL('../data/quiz-media-2026-11-21.json', import.meta.url), 'utf8'));
const covers = [
  ['stressed-out', 'Quel duo a sorti « Stressed Out » en 2015 ?', 'Twenty One Pilots', ['Imagine Dragons', 'MGMT', 'The Black Keys'], 'Alex Terrible reprend « Stressed Out », extrait de l’album Blurryface.', 't_vOhQL1soU', 35],
  ['hurt', 'Quel groupe a enregistré « Hurt » avant que Johnny Cash la reprenne ?', 'Nine Inch Nails', ['Pearl Jam', 'Soundgarden', 'Alice in Chains'], '« Hurt » est paru sur The Downward Spiral en 1994. Voici la reprise de Johnny Cash.', '8AHCfZTRGiI', 38],
  ['the-sound-of-silence', 'Quel duo est à l’origine de « The Sound of Silence » ?', 'Simon & Garfunkel', ['The Everly Brothers', 'Hall & Oates', 'Seals & Crofts'], 'Disturbed a repris la chanson sur son album Immortalized en 2015.', 'u9Dg-g7t2l4', 55],
  ['smooth-criminal', 'Qui a sorti « Smooth Criminal » avant la reprise d’Alien Ant Farm ?', 'Michael Jackson', ['Prince', 'George Michael', 'Stevie Wonder'], '« Smooth Criminal » figure sur Bad. Alien Ant Farm a publié sa version en 2001.', 'CDl9ZMfj6aE', 40],
];
const popularMusic = [
  ['elvis-1956', 'Qui interprète « Hound Dog » dans sa version rock de 1956 ?', 'Elvis Presley', ['Chuck Berry', 'Jerry Lee Lewis', 'Bill Haley'], 'Elvis Presley enregistre sa version en 1956. Big Mama Thornton avait enregistré la chanson avant lui.', 'Hound_Dog_(song)'],
  ['becaud-1964', 'Qui chante « Nathalie », une chanson de 1964 qui évoque la place Rouge ?', 'Gilbert Bécaud', ['Charles Aznavour', 'Jacques Brel', 'Michel Polnareff'], 'Gilbert Bécaud chante cette rencontre à Moscou sur un texte de Pierre Delanoë.', 'Nathalie_(song)'],
  ['queen-1975', 'Quel groupe publie « Bohemian Rhapsody » en 1975 ?', 'Queen', ['Electric Light Orchestra', 'Supertramp', '10cc'], 'Freddie Mercury écrit ce titre pour l’album A Night at the Opera.', 'Bohemian_Rhapsody'],
  ['blondie-1979', 'Quel groupe mêle new wave et disco dans « Heart of Glass » ?', 'Blondie', ['Talking Heads', 'The B-52’s', 'The Pretenders'], 'Le titre figure sur Parallel Lines et sort en single en 1979.', 'Heart_of_Glass_(song)'],
  ['jackson-1983', 'Qui sort « Billie Jean » en single en 1983 ?', 'Michael Jackson', ['Prince', 'Lionel Richie', 'Stevie Wonder'], 'Ce titre figure sur l’album Thriller.', 'Billie_Jean'],
  ['goldman-1985', 'Avec qui Jean-Jacques Goldman chante-t-il « Je te donne » ?', 'Michael Jones', ['Francis Cabrel', 'Daniel Balavoine', 'Michel Berger'], 'Goldman et Jones alternent le français et l’anglais dans ce duo de 1985.', 'Je_te_donne_(song)'],
  ['nirvana-1991', 'Sur quel album de Nirvana trouve-t-on « Smells Like Teen Spirit » ?', 'Nevermind', ['Bleach', 'In Utero', 'Incesticide'], '« Smells Like Teen Spirit » ouvre Nevermind, paru en 1991.', 'Nevermind'],
  ['mylene-1991', 'Qui chante « Désenchantée » en 1991 ?', 'Mylène Farmer', ['Patricia Kaas', 'Elsa Lunghini', 'Vanessa Paradis'], 'Ce titre est le premier single de l’album L’Autre…', 'Désenchantée'],
  ['daft-2000', 'Quel duo français publie « One More Time » en 2000 ?', 'Daft Punk', ['Air', 'Cassius', 'Justice'], '« One More Time », chanté par Romanthony, ouvre l’album Discovery.', 'One_More_Time_(Daft_Punk_song)'],
  ['beyonce-2003', 'Quel rappeur accompagne Beyoncé sur « Crazy in Love » ?', 'Jay-Z', ['Kanye West', 'Nelly', 'Pharrell Williams'], 'Jay-Z intervient sur ce single de 2003, extrait de Dangerously in Love.', 'Crazy_in_Love'],
  ['stromae-2009', 'Quel artiste belge chante « Alors on danse » ?', 'Stromae', ['Damso', 'Loïc Nottet', 'Hamza'], 'Ce single de 2009 figure sur l’album Cheese.', 'Alors_on_danse'],
  ['adele-2011', 'Sur quel album d’Adele figure « Rolling in the Deep » ?', '21', ['19', '25', '30'], 'Le titre ouvre 21, sorti en 2011.', '21_(Adele_album)'],
  ['aya-2018', 'Qui chante « Djadja », sorti en 2018 ?', 'Aya Nakamura', ['Angèle', 'Yseult', 'Shay'], '« Djadja » est extrait de son album Nakamura.', 'Djadja'],
  ['weeknd-2019', 'Quel artiste sort « Blinding Lights » en 2019 ?', 'The Weeknd', ['Bruno Mars', 'Post Malone', 'Harry Styles'], 'Ce single aux synthés rétro figure sur After Hours.', 'Blinding_Lights'],
  ['miley-2023', 'Qui chante « Flowers », sorti en 2023 ?', 'Miley Cyrus', ['Taylor Swift', 'Dua Lipa', 'Olivia Rodrigo'], '« Flowers » ouvre l’album Endless Summer Vacation.', 'Flowers_(Miley_Cyrus_song)'],
  ['sabrina-2024', 'Quelle chanteuse publie « Espresso » en 2024 ?', 'Sabrina Carpenter', ['Ariana Grande', 'Chappell Roan', 'Billie Eilish'], '« Espresso » est le premier single de Short n’ Sweet.', 'Espresso_(song)'],
  ['lola-2025', 'Qui chante « Messy », devenu numéro un au Royaume-Uni en 2025 ?', 'Lola Young', ['Gracie Abrams', 'Raye', 'Tate McRae'], '« Messy » figure sur This Wasn’t Meant for You Anyway et atteint la première place britannique en 2025.', 'Messy_(Lola_Young_song)'],
];

function installQuestions(bank, category, questions) {
  const existing = new Map();
  const slots = [];
  for (const [index, {quiz}] of bank.entries()) {
    if (quiz?.category !== category) continue;
    existing.set(quiz.family, index);
    if (quiz.id.startsWith('bank1000-') && quiz.family?.startsWith('fact:') &&
        quiz.type === 'qcm' && !quiz.poster && !quiz.image && !quiz.src && !quiz.audio) slots.push(index);
  }
  for (const question of questions) {
    const index = existing.get(question.family) ?? slots.pop();
    if (index === undefined) throw Error('Missing quiz slot for ' + question.family);
    const {theme, quiz: previous} = bank[index];
    const quiz = {id:previous.id, category, type:'qcm', ...question};
    bank[index] = {theme, wiki:'', hint:'', answer:quiz.answer, aliases:quiz.aliases || [], quiz};
  }
}

export function popAndPostersEdition(baseline) {
  const bank = baseline.slice();
  const tracks = media.music.map((track, index) => {
    const otherTracks = media.music.filter(other => other.artist !== track.artist);
    const options = [track.title, ...otherTracks.map(other => other.title)];
    const distractors = [0, 2, 4].map(offset => options[1 + (index + offset) % otherTracks.length]);
    return {
      family:'recording:' + track.key, audio:track.audio, audioRole:'title', audioLabel:'Écouter l’extrait',
      prompt:'Quel morceau entends-tu ?', answer:track.title, options:[track.title, ...distractors],
      explain:'« ' + track.title + ' », par ' + track.artist + '. Extrait de 11 secondes avec fondus et volume ajusté.',
      sources:[track.source, track.license],
    };
  });
  const hits = popularMusic.map(([key,prompt,answer,distractors,explain,source]) => ({
    family:'pop-history:' + key, prompt, answer, options:[answer, ...distractors], explain,
    sources:['https://en.wikipedia.org/wiki/' + encodeURIComponent(source)],
  }));
  const coverQuestions = covers.map(([key,prompt,answer,distractors,explain,id,start]) => ({
    family:'cover:' + key, prompt, answer, options:[answer, ...distractors], explain,
    revealVideo:{id,start}, sources:['https://www.youtube.com/watch?v=' + id],
  }));
  installQuestions(bank, 'music', [...tracks, ...hits, ...coverQuestions]);
  const posters = media.posters.map(poster => ({
    family:'poster-title:' + poster.key, poster:true, prompt:'Quel film reconnais-tu sur cette affiche ?',
    answer:poster.title, aliases:poster.aliases, options:[poster.title, ...poster.choices], image:poster.image,
    imageAlt:poster.alt, revealImage:poster.reveal,
    imageCredit:[poster.credit, poster.license ? 'CC BY 4.0 · détail recadré' : 'Domaine public aux États-Unis · détail recadré'].join(' · '),
    explain:'L’affiche représente « ' + poster.title + ' », sorti en ' + poster.year + '.',
    sources:[poster.source, ...[poster.film,poster.license].filter(Boolean)],
  }));
  installQuestions(bank, 'cinema', posters);
  return bank;
}
