import type {Question} from './game';

type MusicQuestion={
 key:string;replaces:string;prompt:string;answer:string;others:string[];explain:string;source:string;
};
type ListeningQuestion=MusicQuestion & {audio:string;hit:boolean};

// Room decks and match history persist array positions. Retire the old QCM
// without changing their answers, and append the new edition in a fixed order.
export function addMusicEdition(bank:Question[],tracks:ListeningQuestion[],clues:MusicQuestion[]){
 const retired=new Set([...tracks,...clues].map(q=>q.replaces));
 for(const row of bank){
  if(row.quiz?.category==='music'&&retired.has(row.quiz.id))row.archived=true;
 }
 function append(entry:MusicQuestion,family:string,audio?:string){
  const {key,prompt,answer,others,explain,source}=entry;
  bank.push({
   theme:'quiz-music',wiki:'',hint:'',answer,aliases:[],
   quiz:{
    id:'music-dec26-'+key,category:'music',type:'qcm',family:family+key,
    prompt,answer,options:[answer,...others],explain,sources:[source],
    ...(audio?{audio,audioLabel:'Écouter l’extrait',audioRole:'title' as const}:{}),
   },
  });
 }
 for(const track of tracks)append(track,track.hit?'recording:hit:':'recording:air:',track.audio);
 for(const clue of clues)append(clue,'pop-history:clue:');
}
