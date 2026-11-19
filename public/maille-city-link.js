import {parseProfile, PROFILE_KEY} from './maille-profile.js';

const MAILLE_ORIGIN='https://maille-city-kikalmo.emmanuel-galland117.chatgpt.site';
const uuid=/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;

export function connectionRequest(hash, referrer) {
  const params=new URLSearchParams(hash.slice(1));
  const state=params.get('state'),mode=params.get('mode');
  if(!uuid.test(state||'') || !['popup','return'].includes(mode))return null;
  if(params.getAll('state').length!==1 || params.getAll('mode').length!==1)return null;
  if(referrer && new URL(referrer).origin!==MAILLE_ORIGIN)return null;
  return {state,mode};
}

export async function readAppearance(fetchAccount,readGuest) {
  const response=await fetchAccount();
  if(!response.ok)throw Error('Compte inaccessible.');
  const account=await response.json();
  if(typeof account?.scope!=='string'||!account.scope)throw Error('Session du compte indisponible.');
  const withScope=(profile,guest)=>profile?{profile,scope:account.scope,guest}:null;
  if(account.connected===true)return withScope(parseProfile(JSON.stringify(account.profile)),false);
  if(account.connected===false)return withScope(parseProfile(readGuest()),true);
  throw Error('Réponse du compte incomplète.');
}

export function showConnection(win,doc) {
  const get=id=>doc.getElementById(id);
  const detail=get('detail'),profile=get('profile'),name=get('name'),color=get('color');
  const share=get('share'),back=get('back'),retry=get('retry'),cancel=get('cancel'),account=get('account');
  const request=connectionRequest(win.location.hash,doc.referrer);
  if(!request || win.top!==win.self){
    detail.textContent='Depuis les réglages de Maille City, choisis de lier ton personnage Kikalmo.';
    return;
  }
  let selected=null, approved=null, granting=false, delay=0, loadSerial=0, ended=false;
  const opener=win.opener;
  const returnToGame=envelope=>{
    const url=new URL('/',MAILLE_ORIGIN);
    if(envelope)url.hash=new URLSearchParams({kikalmo:JSON.stringify(envelope)}).toString();
    win.location.replace(url.href);
  };
  const end=()=>{
    ended=true;
    loadSerial++;
    win.clearTimeout(delay);
    win.removeEventListener('message',acknowledge);
    selected=null;
    approved=null;
    profile.hidden=share.hidden=back.hidden=retry.hidden=cancel.hidden=account.hidden=true;
  };
  function acknowledge(event){
    if(!approved || event.origin!==MAILLE_ORIGIN || event.source!==opener ||
       event.data?.type!=='maille.avatar.ack' || event.data.state!==request.state)return;
    end();
    detail.textContent='Ton personnage a rejoint Maille City. Tu peux fermer cette fenêtre.';
    win.close();
  }
  function api(body){
    return win.fetch('/api/maille-avatar',{
      method:'POST',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(12000),
      headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
    });
  }
  async function load(){
    const run=++loadSerial;
    selected=null;
    profile.hidden=share.hidden=retry.hidden=account.hidden=true;
    cancel.hidden=false;
    detail.textContent='Recherche de ton personnage Kikalmo…';
    try{
      const found=await readAppearance(
        ()=>api({action:'preview'}),
        ()=>win.localStorage.getItem(PROFILE_KEY)
      );
      if(run!==loadSerial || ended)return;
      if(!found){
        detail.textContent='Aucun personnage Kikalmo sur cet appareil. Ouvre Kikalmo pour le créer ou retrouver ton compte, puis réessaie.';
        retry.hidden=account.hidden=false;
        return;
      }
      selected=found;
      name.textContent=found.profile.name;
      color.style.backgroundColor=found.profile.avatar.color;
      profile.hidden=share.hidden=false;
      detail.textContent='Autorises-tu Maille City à afficher ton pseudo et ton apparence aux autres joueurs ? Ta tenue suivra les changements faits dans Kikalmo. Tu peux rompre la liaison dans Maille City.';
    }catch{
      if(run!==loadSerial || ended)return;
      detail.textContent='Impossible de vérifier ton personnage pour le moment.';
      retry.hidden=account.hidden=false;
    }
  }
  share.onclick=async()=>{
    if(!selected || approved || granting || ended)return;
    granting=true;
    share.hidden=cancel.hidden=true;
    detail.textContent='Création de la liaison…';
    try{
      if(selected.guest && JSON.stringify(parseProfile(win.localStorage.getItem(PROFILE_KEY)))!==JSON.stringify(selected.profile)){
        await load();
        return;
      }
      const response=await api({action:'grant',scope:selected.scope,profile:selected.profile});
      if(!response.ok)throw Error();
      const granted=await response.json();
      const p=parseProfile(JSON.stringify({version:1,name:granted.name,avatar:granted.avatar}));
      if(!p || !uuid.test(granted.link||''))throw Error();
      approved={type:'kikalmo.avatar.v1',state:request.state,name:p.name,avatar:p.avatar,link:granted.link};
      if(selected.guest){try{win.localStorage.setItem('kikalmo.maille.guest','1');}catch{}}
    }catch{
      detail.textContent='Impossible de confirmer ce personnage. Réessaie pour vérifier son apparence actuelle.';
      retry.hidden=cancel.hidden=false;
      return;
    }finally{granting=false;}
    if(request.mode==='return' || !opener || opener.closed){returnToGame(approved);return;}
    detail.textContent='Transmission du personnage à Maille City…';
    win.addEventListener('message',acknowledge);
    try{opener.postMessage(approved,MAILLE_ORIGIN);}catch{returnToGame(approved);return;}
    delay=win.setTimeout(()=>{
      if(!approved)return;
      detail.textContent='Pour terminer la liaison dans cette fenêtre, continue dans Maille City.';
      back.hidden=false;
    },1600);
  };
  back.onclick=()=>{if(approved)returnToGame(approved);};
  cancel.onclick=()=>{
    end();
    detail.textContent='Liaison annulée.';
    if(request.mode==='popup' && opener && !opener.closed)win.close();
    else returnToGame(null);
  };
  retry.onclick=load;
  load();
}

if(typeof window!=='undefined')showConnection(window,document);
