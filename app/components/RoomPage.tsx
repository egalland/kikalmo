import {notFound} from 'next/navigation';
import {ArrowRight,Gamepad2,Play,WholeWord} from 'lucide-react';
import {publicMetadata} from '../../lib/seo';
import {publicRooms,roomPath} from '../../lib/themes';
import {ROOM_EXAMPLES} from '../../lib/room-examples';
import {RoomSchema} from './SearchSchema';
import SiteHeader from './SiteHeader';
import SampleRound from './SampleRound';
import './room-page.css';

export type RoomProps={params:Promise<{theme:string}>};

function resolveRoom(slug:string,quiz:boolean){
 const path=(quiz?'/quiz/':'/salons/')+slug;
 const room=publicRooms.find(t=>roomPath(t.id)===path);
 if(!room||!ROOM_EXAMPLES[room.id])notFound();
 return {path,room,example:ROOM_EXAMPLES[room.id]};
}

export async function roomMetadata({params}:RoomProps,quiz:boolean){
 const {path,example}=resolveRoom((await params).theme,quiz);
 return publicMetadata(example.title,example.description,path,quiz?'quiz':'home');
}

export async function RoomPage({params,quiz}:RoomProps & {quiz:boolean}){
 const {path,room:{id,label},example}=resolveRoom((await params).theme,quiz);
 const {description,prompt,answer,options}=example;
 const other=publicRooms.find(t=>t.id===(quiz?id.slice(5):'quiz-'+id));
 const mode=quiz?'QUIZKALMO':'Kikalmo';
 const lobby=quiz?'/quiz':'/';
 return <>
  <SiteHeader quiz={quiz}/>
  <main className="theme-preview" data-quiz={quiz}>
   <article>
    <header>
     <img src={quiz?'/branding/quiz-wool/'+id+'.webp':'/branding/rooms/'+id+'.webp'}
      alt="" width={quiz?192:380} height={quiz?192:252} fetchPriority="high"/>
     <div>
      <a href={lobby}>{quiz?<Gamepad2 aria-hidden="true"/>:<WholeWord aria-hidden="true"/>}{mode}</a>
      <h1>{label}</h1>
     </div>
    </header>
    <div className="theme-sample">
     <p>{description}</p>
     <SampleRound prompt={prompt} answer={answer} options={options}/>
     <form action={lobby} method="get">
      <input type="hidden" name="jouer" value={id}/>
      <button className="theme-play" type="submit"><Play size={16} fill="currentColor" aria-hidden="true"/>Jouer dans ce salon</button>
     </form>
    </div>
   </article>
   <nav aria-label="Autour du salon">
    <a href={quiz?'/regles-du-jeu#quiz-rules':'/regles-du-jeu#quick-rules'}>Règles du jeu</a>
    {other&&<a href={roomPath(other.id)}>{quiz?'Mots sans voyelles':'Quiz'} · {other.label}<ArrowRight size={16} aria-hidden="true"/></a>}
   </nav>
  </main>
  <RoomSchema path={path} quiz={quiz} label={label} description={description}/>
 </>;
}
