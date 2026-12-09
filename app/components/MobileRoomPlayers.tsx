'use client';
import {useRef,useState} from 'react';
import {ChevronDown,Trophy,X} from 'lucide-react';
import type {Avatar as AvatarData} from '../../lib/profile';
import Avatar from './Avatar';
import ProfilePeek from './ProfilePeek';

type Player={id:string;name:string;avatar?:AvatarData;score:number;solved:boolean;solveRank?:number};
export function playerStatus(player:Player,phase:string,champion?:string){
 if(phase==='podium'&&champion===player.id)return 'Vainqueur de la partie';
 if(player.solved)return player.solveRank===1?'Premier à trouver !':'A trouvé !';
 return phase==='guess'?'Cherche la réponse':phase==='reveal'?'N’a pas trouvé':phase==='countdown'?'Prêt à jouer':'Dans le salon';
}

export default function MobileRoomPlayers({players,phase,champion,room}:{players:Player[];phase:string;champion?:string;room?:string}){
 const dialog=useRef<HTMLDialogElement>(null),resumeInput=useRef<HTMLInputElement|null>(null);
 const [open,setOpen]=useState(false);
 const me=players.find(p=>p.id==='me'),myRank=players.findIndex(p=>p.id==='me')+1;
 const names=players.slice(0,2).map(p=>p.name+(p.id==='me'?' (vous)':'')).join(', ')+(players.length>2?'…':'');
 function close(){dialog.current?.close();}
 function closed(){
  setOpen(false);
  const field=resumeInput.current;resumeInput.current=null;
  if(field?.isConnected)field.focus({preventScroll:true});
 }
 return <div className="mobile-room-presence">
  <button type="button" className="mobile-room-player-trigger" aria-haspopup="dialog" aria-controls="mobile-room-roster" aria-expanded={open} aria-label={'Voir '+(players.length===1?'le joueur':'les '+players.length+' joueurs')+' du salon'} disabled={!players.length}
   onPointerDown={()=>{const field=document.activeElement;resumeInput.current=field instanceof HTMLInputElement&&field.id==='answer'?field:null;}}
   onClick={()=>{dialog.current?.showModal();setOpen(true);}}>
   <span className="mobile-room-avatar-stack" aria-hidden="true">{players.slice(0,3).map(p=><span key={p.id}><Avatar value={p.avatar} animated={false}/></span>)}</span>
   <span className="mobile-room-presence-label"><strong>{players.length} joueur{players.length!==1?'s':''}</strong><span>{names||'Connexion au salon…'}</span></span><ChevronDown size={16} aria-hidden="true"/>
  </button>
  <span className="mobile-room-score"><strong>{me?.score||0} pts</strong><span>{myRank?'n° '+myRank:'En attente'}</span></span>
  <dialog ref={dialog} id="mobile-room-roster" className="mobile-roster-dialog" aria-labelledby="mobile-roster-title" onClose={event=>{
   // React also forwards close events from the profile portal. Keep this sheet mounted while its dialog is open.
   if(event.target===event.currentTarget&&!event.currentTarget.open)closed();
  }} onClick={e=>{if(e.target===e.currentTarget)close();}}>
   {open&&<div className="mobile-roster-content">
    <header><div><h2 id="mobile-roster-title">Joueurs du salon</h2><p>{players.length} joueur{players.length!==1?'s':''} · classement en direct</p></div><button className="ui-close" type="button" autoFocus onClick={close} aria-label="Fermer la liste des joueurs"><X size={20} aria-hidden="true"/></button></header>
    <ol className="mobile-roster-list" aria-label="Classement des joueurs présents">
     {players.map((p,i)=><li key={p.id} className={p.id==='me'?'is-self':undefined} data-solved={p.solved?'true':undefined}>
      <span className="mobile-roster-rank">{i+1}</span><span className="mobile-roster-avatar"><Avatar value={p.avatar} animated={false}/>{champion===p.id&&<Trophy size={14} aria-label="Vainqueur"/>}</span>
      <div className="mobile-roster-player"><strong>{room?<ProfilePeek query={p.id==='me'?'':'?salon='+encodeURIComponent(room)+'&joueur='+p.id} name={p.name}>{p.name}</ProfilePeek>:p.name}{p.id==='me'&&<small> vous</small>}</strong><span>{playerStatus(p,phase,champion)}</span></div><b>{p.score}<small>pts</small></b>
     </li>)}
     {!players.length&&<li className="mobile-roster-empty">Aucun joueur présent dans le salon.</li>}
    </ol>
    <footer>La partie continue pendant la consultation.</footer>
   </div>}
  </dialog>
 </div>;
}
