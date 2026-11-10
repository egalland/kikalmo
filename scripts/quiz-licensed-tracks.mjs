// The artist identifies both recordings and supplies the licence on the cited ISRC pages.
const license = 'https://creativecommons.org/licenses/by/4.0/';
const recordings = [
  {id:'bank1000-music-ffcfca8ff979a650',isrc:'USUAN1400011',title:'Monkeys Spinning Monkeys',
   audio:'/quiz/music/cd422baac793.mp3',otherTitles:['Fluffing a Duck','Mischief Maker','Sneaky Snitch']},
  {id:'bank1000-music-ffb6da8c0ee04564',isrc:'USUAN1100772',title:'Sneaky Snitch',
   audio:'/quiz/music/3c96c164bd58.mp3',otherTitles:['Investigations','Marty Gots a Plan','Monkeys Spinning Monkeys']},
];

export function licensedTracksEdition(bank) {
  const tracks = new Map(recordings.map(track => [track.id, track]));
  let installed = 0;
  const revised = bank.map(row => {
    const track = tracks.get(row.quiz?.id);
    if (!track) return row;
    const family = 'incompetech:' + track.isrc;
    if (row.quiz.category !== 'music' || row.quiz.type !== 'qcm' || row.quiz.image ||
        (row.quiz.audio && row.quiz.family !== family)) {
      throw Error('Music question slot already used for a different media question: ' + track.id);
    }
    installed++;
    const page = 'https://incompetech.com/music/royalty-free/index.html?isrc=' + track.isrc;
    const quiz = {
      id:track.id, family, category:'music', type:'qcm', audio:track.audio, audioRole:'title',
      audioLabel:'Écouter l’extrait', prompt:'Quel titre de Kevin MacLeod entends-tu ?',
      answer:track.title, options:[track.title,...track.otherTitles],
      explain:'« ' + track.title + ' », de Kevin MacLeod (incompetech.com). Extrait de 8 secondes avec fondus, sous licence Creative Commons Attribution 4.0.',
      sources:[page,license],
    };
    return {theme:row.theme, wiki:'', hint:'', answer:track.title, aliases:[], quiz};
  });
  if (installed !== recordings.length) throw Error('Missing music question slots');
  return revised;
}
