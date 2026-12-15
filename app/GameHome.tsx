'use client';
import LobbyMetadata from './components/LobbyMetadata';
import WeeklyMissions from './components/WeeklyMissions';
import LiveBadges from './components/LiveBadges';
import useRoomProgress from './hooks/useRoomProgress';
import QuizQuestion,{type QuizPrompt} from './components/QuizQuestion';
import SkipWait from './components/SkipWait';
import PersonalRecap, {type PersonalRecapData} from './components/PersonalRecap';
import {useSeason} from './components/SeasonTheme';
import SiteHeader from './components/SiteHeader';
import LobbyRooms from './components/LobbyRooms';
import LegacyProfileNotice from './components/LegacyProfileNotice';
import {playAnswerCue,type AnswerCue} from '../lib/answer-sound';
import {useAccount} from './components/AccountProvider';
import {lazy,Suspense,useState,useEffect,useRef,type MouseEvent} from 'react';
import {ArrowLeft,ArrowRight,Check,X,Search,Users,Timer,Trophy,Volume2,VolumeX,Copy,Sparkles,Send,Info,Pencil,ShoppingBag,UserRound,Gamepad2,WholeWord,CircleHelp} from 'lucide-react';
import {EMOTE_OPTIONS,messageTime,playEmoteSound,preloadEmoteSounds,stopEmoteSounds} from '../lib/emote-sound';
import {playerExpression} from '../lib/puppet';
import {sortRooms,watchRoomDirectory} from '../lib/lobby.mjs';
import {THEMES,isChristmasRoom} from '../lib/themes';
import Avatar from './components/Avatar';
import ProfilePeek from './components/ProfilePeek';
import DailyWord from './components/DailyWord';
import AdventBanner from './components/AdventBanner';
import AppInstallBanner from './components/AppInstallBanner';

import useGameViewport from './hooks/useGameViewport';
import useSiteKeyboard from './hooks/useSiteKeyboard';
import MobileKeyboard,{physicalSiteKey,applyKeyboardKey} from './components/MobileKeyboard';
import GuessFeedback,{type Feedback} from './components/GuessFeedback';
import {answerFeedback} from '../lib/answer-feedback.mjs';
import AvatarEmote from './components/AvatarEmote';
import {EMOTE_DETAILS,liveReaction} from '../lib/emotes';
import AnswerReveal,{type Art} from './components/AnswerReveal';
import FriendsPanel from './components/FriendsPanel';
import RoomFriendButton from './components/RoomFriendButton';
import MobileRoomPlayers from './components/MobileRoomPlayers';
import PrivateMessenger from './components/PrivateMessenger';
import ReportControl from './components/ReportControl';
import ModerationNotice from './components/ModerationNotice';
import useModeration from './hooks/useModeration';
import MenuRooms from './components/MenuRooms';
import useFriends,{FriendsContext} from './hooks/useFriends';
import CountdownBar from './components/CountdownBar';
import {synchronizeCountdown,countdownRemaining,type CountdownClock} from '../lib/countdown';
import {PROFILE_KEY,parseProfile,type Profile,type Avatar as AvatarData} from '../lib/profile';
type Snapshot={recap?:PersonalRecapData;roundDurationMs?:number;revealDurationMs?:number;skipVote?:{votes:number;required:number;total:number;voted:boolean};roomCoinProgress?:{attemptedRounds:number;soloSolved:number;earned:number;completionEarned:number};champion?:string;phase:string;round:number;deadline:number;serverNow:number;game:string;players:{id:string;name:string;avatar?:AvatarData;score:number;solved:boolean;answered?:boolean;solveRank?:number;gain:number;reaction?:{id:string;text:string;at:number}}[];question?:{quiz?:QuizPrompt;illustration?:Art;masked:string;guides?:number[];theme:string;words:number;clue?:string;answer?:string;wiki?:string;hint?:string;hintSource?:string};result?:string;revision:number;messages?:{id:string;player:string;name:string;text:string;kind:string;game:string;round:number;private:boolean;at?:number;solveRank?:number;result?:string}[]};
const ProfileEditor=lazy(()=>import('./components/ProfileEditor'));
export function GameHome({initialQuiz=false}:{initialQuiz?:boolean}){const [quizMode,setQuizMode]=useState(initialQuiz);const {christmas}=useSeason();const [joiningRoom,setJoiningRoom]=useState('');const account=useAccount();const moderation=useModeration(account.ready,`${account.connected}:${account.profile?.name||''}`);const initialized=useRef(false);const [profile,setProfile]=useState<Profile|null>(null);const [profileReady,setProfileReady]=useState(false);const [editorOpen,setEditorOpen]=useState(false);const [profileNotice,setProfileNotice]=useState('');const pendingRoom=useRef('');const [room,setRoom]=useState('');const [name,setName]=useState('');const [rooms,setRooms]=useState<any[]>(THEMES);const [roomsLoaded,setRoomsLoaded]=useState(false);const [directoryError,setDirectoryError]=useState(false);const [s,setS]=useState<Snapshot|null>(null);const [answer,setAnswer]=useState('');const [feedback,setFeedback]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [tick,setTick]=useState(0);const [sound,setSound]=useState(true);const [rules,setRules]=useState(false);const [art,setArt]=useState<Art|null>(null);const [copied,setCopied]=useState(false);const latest=useRef(-1);const countdown=useRef<CountdownClock|null>(null);const input=useRef<HTMLInputElement>(null);const lastMessage=useRef('');const active=useRef('');const session=useRef(0);const lastPhase=useRef('');const joining=useRef(false);const [burst,setBurst]=useState(false);const audio=useRef<AudioContext|null>(null);const chatLog=useRef<HTMLDivElement>(null);const chatAtBottom=useRef(true);const soundEnabled=useRef(sound);soundEnabled.current=sound;const heardSolves=useRef<Set<string>|null>(null);const heardEmotes=useRef(new Map<string,string>());const pendingEmotes=useRef(0);const [emotePicker,setEmotePicker]=useState(false);const receivedAt=useRef(0);const snapshot=useRef<Snapshot|null>(null);snapshot.current=s;
const [quizVerdict,setQuizVerdict]=useState<Feedback|null>(null);
const [connection,setConnection]=useState<'connected'|'reconnecting'|'offline'|'restored'>('connected');const currentProfile=useRef(profile);currentProfile.current=profile;
const friends=useFriends(profile);const [friendsOpen,setFriendsOpen]=useState(false);const [privateOpen,setPrivateOpen]=useState(false);
const [privatePeer,setPrivatePeer]=useState('');
const rulesDialog=useRef<HTMLElement>(null);
function openPrivate(code:string){setPrivatePeer(code);setPrivateOpen(true);setFriendsOpen(false);}
const keyboard=useSiteKeyboard(!!room&&!privateOpen&&!editorOpen&&!rules&&!friendsOpen);const [verdict,setVerdict]=useState<Feedback|null>(null),[sending,setSending]=useState(false);const sendLock=useRef(false);
const badgeScope=account.ready&&!account.error?(account.scope??'guest'):undefined;
const badgeProgress=useRoomProgress(badgeScope,room,s?.game??'');
useGameViewport(room);
useEffect(()=>{if(!account.ready)return;const saved=account.profile;setProfile(saved);setName(saved?.name||'');setProfileReady(true);if(initialized.current)return;initialized.current=true;const query=new URLSearchParams(location.search);const requested=query.get('room')??query.get('jouer');if(THEMES.some(t=>t.id===requested)){pendingRoom.current=requested!;setQuizMode(requested!.startsWith('quiz-'));}if(new URLSearchParams(location.search).has('character'))setEditorOpen(true);if(new URLSearchParams(location.search).get('messages')==='1')setPrivateOpen(true);if(!saved&&pendingRoom.current)setEditorOpen(true);else if(saved&&pendingRoom.current){const r=pendingRoom.current;pendingRoom.current='';void join(r,saved);}},[account.ready,JSON.stringify(account.profile)]);
useEffect(()=>watchRoomDirectory(room?10000:3000,(updated:typeof rooms)=>{
 setRooms(updated);setRoomsLoaded(true);setDirectoryError(false);
},()=>setDirectoryError(true)),[room]);
function unlockAudio(){try{const ac=audio.current||(audio.current=new AudioContext());ac.resume();preloadEmoteSounds(ac);return ac;}catch{return null;}}
useEffect(()=>()=>{
 if(audio.current)stopEmoteSounds(audio.current);
},[room,sound]);
function reactionSound(emoji:string){
 if(!soundEnabled.current)return;
 const ac=unlockAudio();
 if(!ac)return;
 const current=session.current, frame=snapshot.current, quiz=frame?.question?.quiz;
 const duringMusic=frame?.phase==='guess'&&Boolean(quiz?.audio||quiz?.tune);
 void playEmoteSound(ac,emoji,()=>soundEnabled.current&&session.current===current,duringMusic).catch(()=>{});
}
function tone(own=true){if(!soundEnabled.current)return;try{const ac=audio.current||(audio.current=new AudioContext());ac.resume();(own?[523,659,784]:[659,880]).forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.connect(g);g.connect(ac.destination);o.frequency.value=f;g.gain.setValueAtTime(.035,ac.currentTime+i*.09);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+i*.09+.22);o.start(ac.currentTime+i*.09);o.stop(ac.currentTime+i*.09+.23);});}catch{}}
function answerCue(kind:AnswerCue){const ac=audio.current;if(ac)try{playAnswerCue(ac,kind,soundEnabled.current);}catch{}}
function receive(d:Snapshot){if(d.revision<latest.current)return;latest.current=d.revision;const previous=snapshot.current;snapshot.current=d;const correct=(d.messages||[]).filter(m=>m.kind==='correct'),fresh=heardSolves.current?correct.filter(m=>!heardSolves.current!.has(m.id)):[];if(fresh.length)tone(fresh.some(m=>m.player==='me'));heardSolves.current=new Set(correct.map(m=>m.id));if(d.phase==='reveal'&&previous?.phase==='guess'&&previous.game===d.game&&previous.round===d.round&&!fresh.length)answerCue('reveal');const now=performance.now();countdown.current=synchronizeCountdown(countdown.current,d,now);setTick(now);receivedAt.current=now;for(const p of d.players){const reaction=p.reaction;if(reaction&&d.serverNow-reaction.at<4500&&heardEmotes.current.get(p.id)!==reaction.id){heardEmotes.current.set(p.id,reaction.id);if(p.id!=='me'||pendingEmotes.current===0)reactionSound(reaction.text);}}setS(d);setError('');const key=d.game+':'+d.round+':'+d.phase;if(key!==lastPhase.current){lastPhase.current=key;if(d.phase==='podium'){setVerdict(null);setFeedback('');if(window.matchMedia('(max-width: 900px)').matches&&document.activeElement===input.current)input.current?.blur();}if(d.phase==='guess'){setQuizVerdict(null);setAnswer('');setFeedback('');setVerdict(null);setArt(null);}}}
async function call(action:string,r=active.current,extra:any={}){const res=await fetch('/api/game',{method:'POST',signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json'},body:JSON.stringify({room:r,action,...extra})});const d:any=await res.json();if(d.missions){
 if(r===active.current)window.dispatchEvent(new CustomEvent('kikalmo-missions',{detail:{...d.missions,credits:d.credits}}));
 if(d.credits?.length)window.dispatchEvent(new Event('kikalmo-notifications-changed'));
}
if(d.roomCoinsEarned>0||d.credits?.length)window.dispatchEvent(new Event('wallet-change'));if(d.moderation&&(r===active.current||action==='join'))moderation.receive(d.moderation);if(!res.ok){if(d.seasonClosed)history.replaceState(null,'',location.pathname);if((d.suspended||d.seasonClosed)&&r===active.current){active.current='';lastMessage.current='';countdown.current=null;setRoom('');setS(null);setError(d.error);void call('leave',r).catch(()=>{});}if(d.expired&&action!=='sync'&&r===active.current){active.current='';lastMessage.current='';countdown.current=null;setRoom('');setS(null);}throw Object.assign(Error(d.error||'Une erreur est survenue.'),{expired:!!d.expired});}return d;}
async function join(id:string,chosenProfile=profile){
 if(busy||joining.current||active.current===id)return;
 if(!chosenProfile){pendingRoom.current=id;setEditorOpen(true);return;}
 joining.current=true;setJoiningRoom(id);setBusy(true);setError('');
 if(sound)unlockAudio();
 try{
  const previousRoom=active.current;
  const d=await call('join',id,{name:chosenProfile.name,avatar:chosenProfile.avatar,invited:new URLSearchParams(location.search).get('room')===id});
  session.current++;active.current=id;
  if(previousRoom&&previousRoom!==id)void call('leave',previousRoom).catch(()=>{});
  heardEmotes.current.clear();heardSolves.current=null;lastPhase.current='';lastMessage.current='';
  countdown.current=null;snapshot.current=null;latest.current=-1;
  setAnswer('');setFeedback('');setQuizVerdict(null);setVerdict(null);setArt(null);setBurst(false);
  setQuizMode(id.startsWith('quiz-'));setRoom(id);receive(d);
  history.replaceState(null,'',(id.startsWith('quiz-')?'/quiz':'/')+'?room='+id);
 }catch(e:any){setError(e.message)}finally{joining.current=false;setJoiningRoom('');setBusy(false)}
}
async function saveProfile(next:Profile,revision?:number){next=await account.save(next,revision);if(active.current){const d=await call('profile',active.current,{name:next.name,avatar:next.avatar});receive(d);}let stored=true;try{localStorage.setItem(PROFILE_KEY,JSON.stringify(next));}catch{stored=false;}setProfile(next);setName(next.name);setEditorOpen(false);setProfileNotice(stored?(account.connected?'Profil enregistré.':'Profil enregistré sur cet appareil.'):'Sauvegarde bloquée. Ton profil reste actif pour cette session.');if(stored)setTimeout(()=>setProfileNotice(''),4500);if(pendingRoom.current){const r=pendingRoom.current;pendingRoom.current='';await join(r,next);}}

useEffect(()=>{
 if(!room)return;const n=session.current;let cancelled=false,fetching=false,trouble=false,restoredTimer:ReturnType<typeof setTimeout>|undefined;
 const valid=()=>!cancelled&&session.current===n&&active.current===room;
 async function sync(){
  if(!valid()||fetching)return;
  if(!navigator.onLine){trouble=true;setConnection('offline');return;}
  fetching=true;
  try{
   let d:Snapshot;
   try{d=await call('sync',room);}catch(e:any){
    if(!e.expired||!valid()||!currentProfile.current)throw e;
    setConnection('reconnecting');trouble=true;
    d=await call('join',room,{name:currentProfile.current.name,avatar:currentProfile.current.avatar});
    if(valid()){latest.current=-1;setFeedback('Salon rejoint après la coupure. La manche peut avoir avancé.');}
   }
   if(valid()){receive(d);setConnection(trouble?'restored':'connected');if(trouble){trouble=false;clearTimeout(restoredTimer);restoredTimer=setTimeout(()=>{if(valid())setConnection('connected');},4000);}}
  }catch{if(valid()){trouble=true;setConnection(navigator.onLine?'reconnecting':'offline');}}
  finally{fetching=false;}
 }
 const offline=()=>{trouble=true;if(valid())setConnection('offline');};
 const visible=()=>{if(!document.hidden)void sync();};
 const t=setInterval(()=>void sync(),900),clock=setInterval(()=>setTick(performance.now()),100);
 window.addEventListener('online',sync);window.addEventListener('offline',offline);document.addEventListener('visibilitychange',visible);void sync();
 return()=>{cancelled=true;clearInterval(t);clearInterval(clock);clearTimeout(restoredTimer);window.removeEventListener('online',sync);window.removeEventListener('offline',offline);document.removeEventListener('visibilitychange',visible);};
},[room]);
useEffect(()=>{
 const question=s?.question;
 if(s?.phase!=='reveal'||!question){setArt(null);return;}
 // Christmas images are already resolved by the server, including for mixed rooms.
 if(question.illustration){setArt(question.illustration);return;}
 if(!question.wiki||question.quiz){setArt({url:null});return;}
 setArt(null);
 const controller=new AbortController();
 fetch('/api/illustration?title='+encodeURIComponent(question.wiki),{signal:controller.signal})
  .then(r=>r.json()).then(data=>{if(!controller.signal.aborted)setArt(data as Art);})
  .catch(()=>{if(!controller.signal.aborted)setArt({url:null});});
 return()=>controller.abort();
},[room,s?.phase,s?.round,s?.game,s?.question?.wiki,s?.question?.illustration?.url]);
function imageFailed(){
 setArt(current=>({url:current?.fallback??null}));
}
useEffect(()=>{if(room&&!quizMode&&snapshot.current?.phase!=='podium'&&!editorOpen&&!rules&&!privateOpen&&!friendsOpen)input.current?.focus({preventScroll:true});},[room,editorOpen,rules,privateOpen,friendsOpen]);
useEffect(()=>{
 if(!rules)return;
 const previous=document.activeElement as HTMLElement|null,overflow=document.body.style.overflow;
 document.body.style.overflow='hidden';
 const keyboard=(e:KeyboardEvent)=>{
  if(e.key==='Escape'){e.preventDefault();setRules(false);return;}
  if(e.key!=='Tab')return;
  const items=Array.from(rulesDialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],[tabindex="0"]')||[]).filter(el=>el.getClientRects().length),first=items[0],last=items.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
 };
 document.addEventListener('keydown',keyboard);
 return()=>{document.body.style.overflow=overflow;document.removeEventListener('keydown',keyboard);previous?.focus({preventScroll:true});};
},[rules]);

useEffect(()=>{if(chatAtBottom.current&&chatLog.current)chatLog.current.scrollTop=chatLog.current.scrollHeight;},[s?.messages?.at(-1)?.id]);
async function voteToSkipWait(){const state=snapshot.current,r=active.current,n=session.current;if(!state||state.phase!=='podium'||!r)return;const d=await call('skip',r,{game:state.game,round:state.round});if(n===session.current&&r===active.current)receive(d);}
async function sendEmote(message:string){const n=session.current;pendingEmotes.current++;reactionSound(message);try{const d=await call('emote',room,{message,game:s?.game,round:s?.round});if(n===session.current)receive(d);}catch(e:any){if(n===session.current)setError(e.message)}finally{pendingEmotes.current--;}if(!quizMode)input.current?.focus({preventScroll:true});}
async function converse(e?:React.FormEvent,quizAnswer?:string) {
 e?.preventDefault();
 const text = quizAnswer ?? answer.trim(), state = snapshot.current;
 if (!text || !state || sendLock.current) return;
 const player = state.players.find(p => p.id === 'me');
 const accepting = state.phase === 'guess' && !player?.solved && !player?.answered;
 const fromQuestion = quizAnswer !== undefined;
 if ((fromQuestion && !accepting) || (quizMode && !fromQuestion && accepting)) return;
 const action = fromQuestion || (!quizMode && accepting) ? 'answer' : 'chat';
 const report = fromQuestion ? setQuizVerdict : setVerdict;
 sendLock.current = true;
 setSending(true);
 if (!fromQuestion) {
  lastMessage.current = text;
  input.current?.focus({preventScroll:true});
 }
 report(answerFeedback('sending'));
 setError('');
 const n = session.current;
 try {
  const payload = action === 'answer' ? {answer:text} : {message:text};
  const d = await call(action,room,{...payload,game:state.game,round:state.round});
  if (n !== session.current || snapshot.current?.game !== state.game || snapshot.current?.round !== state.round) return;
  receive(d);
  const solvedMe = d.players.find((p:any) => p.id === 'me');
  if (d.phase !== 'podium') report(answerFeedback(d.result,{answer:text,gain:solvedMe?.gain,rank:solvedMe?.solveRank}));
  if (d.result === 'incorrect' || d.result === 'close') {
   answerCue(d.result);
   if (!fromQuestion && input.current?.value.trim() === text) {
    setAnswer(text);
    requestAnimationFrame(() => input.current?.setSelectionRange(0,text.length));
   }
  } else if (!fromQuestion && input.current?.value.trim() === text) {
   setAnswer('');
  }
  if (action === 'answer' && solvedMe?.answered && !solvedMe.solved) report({kind:'incorrect',title:'Ce n’est pas ça',text:'Tu verras la correction à la fin de la manche.'});
  if (d.result === 'invalid') report({kind:'error',title:'Réponse incomplète',text:'Vérifie ta réponse.'});
  if (d.result === 'correct' && d.phase !== 'podium') {
   setFeedback((solvedMe?.solveRank===1?'Premier à trouver !':'Bien joué !')+' +'+(solvedMe?.gain||0)+' points'+(d.roomCoinsEarned?' · +'+d.roomCoinsEarned+' pièce'+(d.roomCoinsEarned>1?'s':'')+' de laine':''));
   setBurst(true);setTimeout(()=>setBurst(false),1000);
  }
 } catch (e:any) {
  if (n === session.current && snapshot.current?.game === state.game && snapshot.current?.round === state.round) report({kind:'error',title:'Non envoyé',text:e.message});
 } finally {sendLock.current=false;setSending(false);}
}
async function leave(){setBusy(true);session.current++;const old=active.current;active.current='';lastMessage.current='';countdown.current=null;setRoom('');setS(null);setFeedback('');setVerdict(null);history.replaceState(null,'',location.pathname);try{await call('leave',old)}catch(e:any){setError(e.message)}finally{setBusy(false)}}
function selectLobbyMode(event:MouseEvent<HTMLAnchorElement>,quiz:boolean){
 if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
 event.preventDefault();
 if(busy)return;
 if(room||joining.current||quiz===quizMode)return;
 setQuizMode(quiz);setError('');setFeedback('');
 const url=new URL(location.href);
 url.pathname=quiz?'/quiz':'/';
 url.searchParams.delete('room');
 url.searchParams.delete('jouer');
 history.replaceState(history.state,'',url);
}
const visibleThemes=THEMES.filter(t=>t.id.startsWith('quiz-')===quizMode&&(!isChristmasRoom(t.id)||(roomsLoaded?rooms.some(r=>r.id===t.id):christmas)));const visibleRooms=rooms.filter(t=>t.id.startsWith('quiz-')===quizMode);
const sortedRooms:typeof rooms=sortRooms(visibleRooms);
const theme=THEMES.find(t=>t.id===room);const me=s?.players.find(p=>p.id==='me');const ranking=(s?.players||[]).map(p=>({...p,reaction:liveReaction(p.reaction,s!.serverNow+Math.max(0,tick-receivedAt.current))})).sort((a,b)=>b.score-a.score||b.gain-a.gain);const remaining=countdownRemaining(countdown.current,tick)/1000;const reveal=s?.phase==='reveal';const podium=s?.phase==='podium';const done=me?.solved||me?.answered;
const pendingGuess=s?.phase==='guess'&&!done;
const wordEntry=!quizMode&&pendingGuess;
const chatLocked=quizMode&&pendingGuess;
return <FriendsContext.Provider value={friends}>
<LobbyMetadata quiz={quizMode}/>
<SiteHeader home={!room} quiz={quizMode} onLeave={room?()=>void leave():undefined}
 actions={<button type="button" className="site-action site-friends" aria-label={'Amis'+(friends.data.incoming.length?' · '+friends.data.incoming.length+' demandes':'')} onClick={()=>setFriendsOpen(true)}>
  <Users size={19} aria-hidden="true"/><span>Amis</span>{friends.data.incoming.length>0&&<b>{friends.data.incoming.length}</b>}
 </button>}
 menu={<>
  {account.transferLink&&<a href={account.transferLink.href}><ArrowRight size={18} aria-hidden="true"/>{account.transferLink.label}</a>}
  {room&&<button type="button" disabled={!profileReady} onClick={()=>setEditorOpen(true)}><Pencil size={18} aria-hidden="true"/>Vestiaire</button>}
  <button type="button" aria-pressed={sound} onClick={()=>{if(!sound)unlockAudio();setSound(!sound);}}>
   {sound?<Volume2 size={18} aria-hidden="true"/>:<VolumeX size={18} aria-hidden="true"/>}{sound?'Son activé':'Son coupé'}
  </button>
  <button type="button" onClick={()=>setRules(true)}><CircleHelp size={18} aria-hidden="true"/>Règles du jeu</button>
  {room&&<details className="switch-rooms"><summary>Changer de salon</summary><MenuRooms rooms={sortedRooms} friends={friends.data.friends} currentRoom={room} busy={busy} onJoin={id=>void join(id)}/></details>}
 </>}/>
{profileNotice&&<div className="profile-notice" role="status">{profileNotice}</div>}
{!room?<main className={christmas?"lobby christmas-home lobby-home":"lobby lobby-home"} data-mode={quizMode?"quiz":"kikalmo"}>
 <section className="rooms-section" aria-labelledby="lobby-title">
  <LegacyProfileNotice/>
  <ModerationNotice controller={moderation}/>
  <div className="lobby-toolbar" id="choose-theme" tabIndex={-1}>
   <h1 id="lobby-title">Salons<span className="sr-only">{quizMode?' de quiz en français · QUIZKALMO':' de mots sans voyelles · Kikalmo'}</span></h1>
   <div className="lobby-mode" data-mode={quizMode?"quiz":"kikalmo"} role="group" aria-label="Mode de jeu">
    <a href="/" onClick={event=>selectLobbyMode(event,false)} aria-current={!quizMode?'page':undefined} aria-disabled={busy||undefined}><WholeWord size={18} aria-hidden="true"/>Kikalmo</a>
    <a href="/quiz" onClick={event=>selectLobbyMode(event,true)} aria-current={quizMode?'page':undefined} aria-disabled={busy||undefined}><Gamepad2 size={18} aria-hidden="true"/>QUIZKALMO</a>
   </div>
   <div className="lobby-shortcuts">
    <DailyWord profile={profile} onProfile={()=>setEditorOpen(true)}/>
    <AdventBanner/>
   </div>
   <button type="button" className="lobby-help" onClick={()=>setRules(true)} aria-haspopup="dialog"><CircleHelp size={18} aria-hidden="true"/>Règles</button>
  </div>
  <div className="lobby-games">
   <WeeklyMissions key={account.scope??"guest"}/>
   {(directoryError||!roomsLoaded)&&<p className="lobby-presence" role="status">{directoryError
    ? (roomsLoaded?'Liste des salons en attente de mise à jour.':'Connexion interrompue. Nouvelle tentative…')
    : 'Chargement des salons…'}</p>}
   {error&&<div className="notice error" role="alert">{error}</div>}
   {feedback&&<div className="notice">{feedback}</div>}
   <LobbyRooms badgeProgress={badgeProgress} themes={visibleThemes} rooms={visibleRooms} friends={friends.data.friends} loaded={roomsLoaded}
    disabled={busy||!profileReady} joiningRoom={joiningRoom} onJoin={id=>void join(id)}/>
  </div>
  <AppInstallBanner/>
 </section>
</main>:<main className={'game-wrap'+(quizMode?' quiz-game':'')} data-phase={s?.phase} onPointerDown={e=>{const target=e.target as HTMLElement;if(!quizMode&&keyboard.mobile&&snapshot.current?.phase==='guess'&&!editorOpen&&!rules&&!privateOpen&&!friendsOpen&&target.closest('.arena')&&!target.closest('button,a,input,summary,select,textarea')){e.preventDefault();input.current?.focus({preventScroll:true});}}}>{connection!=='connected'&&<div className={'connection-status '+connection} role="status" aria-live="polite">{connection==='offline'?'Hors connexion. Reconnexion automatique…':connection==='restored'?'Connexion rétablie.':'Reconnexion… Renvoie tes messages en attente.'}</div>}<div className="game-nav"><button className="text-button game-back-button" onClick={leave}><ArrowLeft size={17}/> Salons</button><span style={{color:theme?.color}}>{theme?.icon} {theme?.label}</span><button className="text-button" onClick={async()=>{try{await navigator.clipboard.writeText(location.href);setCopied(true);setTimeout(()=>setCopied(false),2000)}catch{setError('Copie le lien dans la barre d’adresse pour inviter.')}}}><Copy size={15}/>{copied?'Lien copié':'Inviter'}</button></div>{keyboard.mobile&&<MobileRoomPlayers key={room} players={ranking} room={room} phase={s?.phase||'empty'} champion={s?.champion}
  actionError={friends.error} renderActions={(p,close)=><RoomFriendButton player={p} room={room} controller={friends} onChat={code=>{close();openPrivate(code);}}/>}/>}{error&&<div className="notice error" role="alert">{error}</div>}<div className="game-layout"><aside className="leaderboard"><div className="board-title"><h2><Trophy size={19}/> Classement</h2><span>{s?.players.length} <Users size={14}/></span></div>{friends.error&&<p className="notice error" role="alert">{friends.error}</p>}<ol>{ranking.map((p,i)=><li key={p.id} className={(p.id==='me'?'self ':'')+(p.solved?(p.solveRank===1?'solved-first':'solved-player'):'')}><span className="rank">{String(i+1).padStart(2,'0')}</span><div className="avatar">{p.reaction?<AvatarEmote key={p.reaction.id} avatar={p.avatar} emoji={p.reaction.text} name={p.name}/>:<Avatar value={p.avatar} label={'Avatar de '+p.name} emotion={playerExpression(s?.phase||'',s?.champion,p)}/>}{s?.champion===p.id&&<span className="champion-crown" role="img" aria-label="Vainqueur de la partie précédente" title="Vainqueur de la partie précédente">👑</span>}</div><div className="player-name"><strong title={p.name}><ProfilePeek query={p.id==='me'?'':'?salon='+encodeURIComponent(room)+'&joueur='+p.id} name={p.name}>{p.name}</ProfilePeek>{p.id==='me'&&<small> toi</small>}</strong><span>{podium?(s?.champion===p.id?'Victoire':''):p.solved?(p.solveRank===1?'Premier à trouver !':'Trouvé'):p.answered?'Réponse envoyée':''}</span></div><b className="player-score">{p.score}<small>pts</small>{p.solved&&<Check size={14} className="solved-check"/>}</b>{p.id!=='me'&&<RoomFriendButton key={room+':'+p.id} player={p} room={room} controller={friends} onChat={openPrivate}/>}</li>)}</ol><div className="my-reactions"><button type="button" className="reaction-toggle" aria-label="Réagir avec mon personnage" aria-expanded={emotePicker} onMouseDown={e=>e.preventDefault()} onClick={()=>setEmotePicker(!emotePicker)}><Avatar value={me?.avatar||profile?.avatar} animated={false}/><span className="reaction-label">Réagir</span><span className="reaction-short" aria-hidden="true">Réagir</span></button>{emotePicker&&<div className="avatar-emotes" aria-label="Choisir une émote">{EMOTE_OPTIONS.map(emoji=><button key={emoji} type="button" aria-label={'Réagir : '+EMOTE_DETAILS[emoji].label} title={EMOTE_DETAILS[emoji].label} onMouseDown={e=>e.preventDefault()} onClick={()=>sendEmote(emoji)}><AvatarEmote avatar={me?.avatar||profile?.avatar} emoji={emoji} preview/><span className="emote-option-label">{EMOTE_DETAILS[emoji].label}</span></button>)}</div>}</div></aside><section className={'arena '+(reveal?'revealing':podium?'showing-podium':'')}><div className="arena-top"><span className="eyebrow">{podium?'Prochaine partie dans':s?.phase==='countdown'?(quizMode?'QUIZKALMO':'Kikalmo'):`Manche ${s?.round||0} / 10`}</span>
 <ReportControl compact room={room} game={s?.game} round={s?.round}
  showTrigger={!!s?.question&&(s.phase==='guess'||reveal)}
  target={s?.question?{name:'Question',text:s.question.quiz?.prompt||s.question.answer||s.question.masked}:undefined}/>
 {s?.phase!=='countdown'&&<div className={'timer '+(remaining<4&&!reveal?'urgent':'')}>{reveal&&<span className="timer-context">{s?.round===10?'Podium dans':'Suite dans'}</span>}<Timer size={19}/><b>{Math.ceil(remaining)}</b><span>s</span></div>}</div><CountdownBar clock={countdown.current} remaining={remaining}/>
<WeeklyMissions key={(account.scope??'guest')+room} room={room} solved={!!me?.solved&&(reveal||s?.phase==='guess')}/>
<LiveBadges key={account.scope??'guest'} room={room} game={s?.game??''} round={s?.round??0}
 theme={s?.question?.theme} solved={!!me?.solved} podium={podium}
 initialProgress={badgeProgress} answered={!!done||reveal}
 showProgress={!!me&&(reveal||s?.phase==='guess')}/>
{s?.phase==='countdown'?<div className="countdown">
 <h2>Prêt à jouer ?</h2>
 <div className="countdown-num">{Math.ceil(remaining)}</div>
 <p>{quizMode?'Réponds avant la fin du chrono.':'Retrouve les voyelles. BNJR → Bonjour'}</p>
</div>:podium?<div className="podium">
 <Trophy size={32} aria-hidden="true"/>
 <h2>{ranking[0]?.score&&ranking.length>1?ranking[0].name+' remporte la partie !':'Partie terminée'}</h2>
 <div className="podium-bars" data-players={Math.min(3,ranking.length)}>{ranking.slice(0,3).map((p,i)=><div key={p.id} style={{'--height':(130-i*30)+'px'} as any}><b>{['①','②','③'][i]}</b><Avatar value={p.avatar} label={'Avatar de '+p.name} emotion={playerExpression(s?.phase||'',s?.champion,p)}/><strong><ProfilePeek query={p.id==='me'?'':'?salon='+encodeURIComponent(room)+'&joueur='+p.id} name={p.name}>{p.name}</ProfilePeek></strong><span>{p.score} pts</span></div>)}</div>
 {!!s?.roomCoinProgress?.earned&&<p className="podium-coins">+{s.roomCoinProgress.earned} pièce{s.roomCoinProgress.earned>1?'s':''} de laine</p>}
 {s?.skipVote&&<SkipWait key={s.game} status={s.skipVote} onVote={voteToSkipWait}/>}
{s?.recap&&<PersonalRecap recap={s.recap} mode={quizMode?'quiz':'words'}/>}
<a className="podium-history-link" href={quizMode?'/profil?vue=parties&mode=quiz':'/profil?vue=parties&mode=words'}>Historique <ArrowRight size={14} aria-hidden="true"/></a></div>:<>{s?.question?.quiz?<><QuizQuestion key={room+':'+s.game+':'+s.round} roundKey={room+':'+s.game+':'+s.round} question={s.question.quiz} art={art} onImageError={imageFailed} disabled={!!done} sending={sending} feedback={quizVerdict} sound={sound} context={unlockAudio} onAnswer={text=>converse(undefined,text)} reveal={reveal} answer={s.question.answer}/></>:reveal?<AnswerReveal question={s?.question} label={THEMES.find(t=>t.id===s?.question?.theme)?.label} art={art} outcome={{solved:!!me?.solved,gain:me?.gain||0,rank:me?.solveRank}} onImageError={imageFailed}/>:<div className="puzzle"><div className="category-chip">{THEMES.find(t=>t.id===s?.question?.theme)?.label} <span>•</span> {s?.question?.words} mot{s?.question?.words!==1?'s':''}</div><div className="masked" key={s?.round}>{s?.question?.masked?.split(' ').map((w,i)=><span key={i} className={s?.question?.guides?.includes(i)?'masked-guide':undefined}>{w||'·'}</span>)}</div>{!done&&!!s?.question?.guides?.length&&<p className="puzzle-prompt">Garde les mots déjà visibles.</p>}<div className="round-clue" role="status">{s?.question?.clue?<><Sparkles size={15}/><span><strong>Indice</strong> {s.question.clue}</span></>:<span className="clue-wait">Indice après 10 s</span>}</div></div>}{reveal&&s.players.length>1&&<div className="reveal-footer"><div className="reveal-caption">
 <Check size={18} aria-hidden="true"/>Bonnes réponses · {s.players.filter(p=>p.solved).length} / {s.players.length}
</div></div>}</>}

{burst&&<div className="particles" aria-hidden="true">{Array.from({length:22},(_,i)=><i key={i} style={{'--x':Math.cos(i*2.4)*220+'px','--y':Math.sin(i*2.4)*180+'px','--r':i*35+'deg','--c':i%2?'#cfb372':'#93ab94'} as any}/>)}</div>}</section><section className="room-chat" aria-label={quizMode?'Discussion du salon':'Réponses et discussion'}><div className="chat-heading"><h2>{wordEntry?'Réponses':'Discussion'}</h2>
 {s?.phase==='guess'&&<span>{done?(quizMode?'Entre joueurs ayant répondu':'Entre gagnants'):quizMode?'Après ta réponse':'Visibles par tous'}</span>}</div><ModerationNotice controller={moderation}/><div className="chat-log" data-nosnippet="" ref={chatLog} role="log" aria-label="Messages du salon" aria-live="polite" aria-relevant="additions" onScroll={()=>{const el=chatLog.current;if(el)chatAtBottom.current=el.scrollHeight-el.scrollTop-el.clientHeight<45;}}>{!s?.messages?.length?<p className="chat-empty">{wordEntry?'Propose une réponse.':'Aucun message.'}</p>:s.messages.filter(m=>m.kind!=='emote'&&!(m.kind==='chat'&&friends.data.blocked.some(p=>p.playerKey===m.player))).map(m=><div className={'chat-line '+m.kind+' '+(m.kind==='correct'&&m.solveRank===1?'first-solve':m.result||(m.kind==='guess'?'incorrect':''))} key={m.id}><strong>{m.name}</strong><span>{m.kind==='correct'?(m.solveRank===1?<Trophy size={14} className="chat-result-icon" aria-hidden="true"/>:<Check size={14} className="chat-result-icon" aria-hidden="true"/>):m.private?'🔒 ':''}{m.text}{m.kind==='guess'&&<em>{m.result==='close'?<Search size={13} aria-hidden="true"/>:<X size={13} aria-hidden="true"/>}{m.result==='close'?'Proche !':'Incorrect'}</em>}</span><small><time dateTime={m.at===undefined?undefined:new Date(m.at).toISOString()} title="Heure du message">{messageTime(m.at)}</time> · M{m.round||'–'}</small>{m.kind==='chat'&&m.player!=='me'&&<ReportControl room={room} message={m.id} target={{name:m.name,text:m.text}}/>}</div>)}</div>{(!quizMode||verdict)&&<GuessFeedback feedback={verdict} fallback={wordEntry?'Écris la réponse complète.':'Écris au salon.'}/>}{!chatLocked&&<form className={'answer-form chat-composer '+(done?'success-form':'')} onSubmit={converse}><label className="sr-only" htmlFor="answer">{wordEntry?'Ta réponse':'Ton message'}</label><input id="answer" ref={input} onPaste={e=>{if(keyboard.custom){e.preventDefault();applyKeyboardKey(e.clipboardData.getData('text'),answer,setAnswer,input)}}} readOnly={keyboard.custom} inputMode={keyboard.custom?'none':'text'} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="send" maxLength={200} value={answer} onChange={e=>setAnswer(e.target.value)} onKeyDown={e=>{if(keyboard.custom&&physicalSiteKey(e,answer,setAnswer,input))return;if(e.key!=='ArrowUp'||e.nativeEvent.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.currentTarget.value!==''||!lastMessage.current)return;e.preventDefault();const text=lastMessage.current;setAnswer(text);requestAnimationFrame(()=>input.current?.setSelectionRange(text.length,text.length));}} placeholder={wordEntry?'Ta réponse…':'Ton message…'}/><button aria-label={wordEntry?'Envoyer la réponse':'Envoyer le message'} disabled={sending||!answer.trim()} onPointerDown={e=>{e.preventDefault();input.current?.focus({preventScroll:true});}} onMouseDown={e=>e.preventDefault()}><Send size={21}/></button></form>}{!quizMode&&feedback&&!verdict&&<p className="composer-status has-feedback" role="status">{feedback}</p>}{!chatLocked&&!privateOpen&&!editorOpen&&!rules&&!friendsOpen&&<MobileKeyboard mobile={keyboard.mobile} custom={keyboard.custom} value={answer} onChange={setAnswer} input={input} disabled={sending} onSubmit={()=>void converse()} onNative={keyboard.setNative} onLast={()=>{setAnswer(lastMessage.current);requestAnimationFrame(()=>{input.current?.focus({preventScroll:true});input.current?.select();})}}/>}</section></div></main>}
<PrivateMessenger controller={friends} profile={profile} open={privateOpen} onOpen={setPrivateOpen} selectedCode={privatePeer} onSelect={setPrivatePeer} onFriends={()=>setFriendsOpen(true)} onProfile={()=>setEditorOpen(true)}/>
{friendsOpen&&<FriendsPanel onChat={openPrivate} controller={friends} profile={profile} currentRoom={room} onClose={()=>setFriendsOpen(false)} onProfile={()=>setEditorOpen(true)} onJoin={id=>{setFriendsOpen(false);void join(id);}}/>}{editorOpen&&profileReady&&<Suspense fallback={<div className="modal-backdrop" role="status">Chargement…</div>}><ProfileEditor quiz={quizMode} quickStart={!profile&&!!pendingRoom.current} accountRevision={account.connected?account.revision:undefined} initial={profile} legacyName={name} onSave={saveProfile} onCancel={()=>{setEditorOpen(false);pendingRoom.current='';}} inRoom={!!room}/></Suspense>}{rules&&<div className="modal-backdrop" onClick={()=>setRules(false)}><section ref={rulesDialog} className="rules-modal" role="dialog" aria-modal="true" aria-label="Règles du jeu" onClick={e=>e.stopPropagation()}>
 <button autoFocus type="button" className="close-modal" onClick={()=>setRules(false)} aria-label="Fermer"><X size={20} aria-hidden="true"/></button>
 <h2>{quizMode?'QUIZKALMO':'Kikalmo'}</h2>
 <ol>
  <li>{quizMode?<>Réponds aux <strong>10 questions</strong> du salon.</>:<>Ajoute les voyelles. <strong>MSS AU CHCLT</strong> donne « Mousse au chocolat ».</>}</li>
  <li>{quizMode?'Tu as de 15 à 60 secondes selon la question.':'Tu as 25 secondes par manche. Un indice arrive après 10 secondes.'}</li>
  <li>Plus tu réponds vite, plus tu marques de points.</li>
 </ol>
 <details>
  <summary>Réponses et discussion</summary>
  <p>{quizMode?'Tu peux réessayer les réponses écrites. Les choix, estimations, classements et associations sont définitifs.':'Les petits mots restent visibles. Un point remplace chaque lettre d’un mot composé uniquement de voyelles. Tu peux réessayer sans perdre de points.'}</p>
  {!quizMode&&<p>Sur ordinateur, appuie sur ↑ pour reprendre ta dernière proposition.</p>}
  <p>{quizMode?'Après avoir répondu, tu peux discuter avec les autres joueurs qui ont terminé.':'Tes propositions sont publiques. Une fois la réponse trouvée, discute avec ceux qui ont réussi.'} Le salon entier voit les messages dès la correction.</p>
 </details>
 <details>
  <summary>Inviter et rejoindre</summary>
  <p>Utilise « Inviter » pour partager le salon. Tu peux aussi rejoindre une partie en cours.</p>
  <p>Le dernier départ met le salon en pause pendant 10 secondes. Reviens avant la fin de la pause pour garder ton score.</p>
 </details>
 <details>
  <summary>Score et récompenses</summary>
  <p>Chaque bonne réponse rapporte de 100 à 1 000 points. Après 10 manches, la partie reprend au bout d’une minute, ou plus tôt si la majorité vote pour rejouer.</p>
  <p>Participe à 5 manches et reste jusqu’au podium pour gagner 3 pièces. À plusieurs, gagne 1 pièce si tu trouves en premier. En solo, gagne 1 pièce toutes les 3 bonnes réponses.</p>
 </details>
 <div className="rules-actions">
  <a href="/regles-du-jeu" target="_blank" rel="noopener noreferrer">Toutes les règles ↗</a>
  <button type="button" className="primary" onClick={()=>setRules(false)}>Compris</button>
 </div>
</section></div>}</FriendsContext.Provider>}
