'use client';
import {MODERATION_LABELS} from '../../lib/moderation-shared';
import type {ModerationController} from '../hooks/useModeration';
const date=(at:number)=>new Date(at).toLocaleString('fr-FR',{timeZone:'Europe/Paris'});
export default function ModerationNotice({controller}:{controller:ModerationController}){
 const {state,busy,error,acknowledge}=controller,now=Date.now();
 const restrictions=state.actions.filter(a=>!a.revokedAt&&(a.expiresAt||0)>now&&((a.kind==='mute'&&a.expiresAt===state.mutedUntil)||(a.kind==='suspend'&&a.expiresAt===state.suspendedUntil)));
 const warnings=state.actions.filter(a=>a.kind==='warning'&&!a.acknowledgedAt&&!a.revokedAt);
 const shown=[...restrictions,...warnings.slice(0,3)];if(!shown.length)return null;
 return <aside className="moderation-notice" role="region" aria-label="Messages de la modération"><h2>Message de la modération</h2>{shown.map(a=><div key={a.id}><strong>{MODERATION_LABELS[a.kind]}</strong>{a.expiresAt&&<small>Jusqu’au {date(a.expiresAt)}</small>}<p>{a.reason}</p>{a.kind==='warning'?<button type="button" disabled={busy} onClick={()=>void acknowledge(a.id)}>J’ai compris</button>:<p className="moderation-help">{a.kind==='mute'?'Vous pouvez continuer à trouver les mots. Votre chat, vos réactions et vos messages privés sont coupés ; vos propositions incorrectes sont masquées aux autres.':'Vous pourrez rejoindre les salons à la fin de cette suspension. L’envoi de messages privés est également suspendu.'}</p>}</div>)}{warnings.length>3&&<p>{warnings.length-3} autre(s) avertissement(s) à lire.</p>}{error&&<p role="alert">{error}</p>}</aside>;
}
