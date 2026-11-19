import {PROFILE_KEY,parseProfile,type Profile} from './profile';

// Only a consented guest has this local flag and the server-issued HttpOnly
// editor cookie. Keep pending changes for an intermittent mobile connection.
const shared='kikalmo.maille.guest';
const pending='kikalmo.maille.pending';
let running=false;

export function syncGuestAppearance(profile:Profile,changed=false){
  try{
    if(localStorage.getItem(shared)!=='1')return;
    if(changed){
      const previous=Number(localStorage.getItem(pending))||0;
      localStorage.setItem(pending,String(Math.max(previous+1,Math.floor((performance.timeOrigin+performance.now())*1000))));
    }
    if(running||!localStorage.getItem(pending))return;
  }catch{return;}
  running=true;
  void (async()=>{
    try{
      let latest=profile;
      while(localStorage.getItem(shared)==='1'){
        const version=localStorage.getItem(pending);
        if(!version)return;
        const response=await fetch('/api/maille-avatar',{
          method:'POST',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000),
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({action:'updateGuest',profile:latest,revision:Number(version)})
        });
        if(response.status===404){
          localStorage.removeItem(shared);
          localStorage.removeItem(pending);
          return;
        }
        if(!response.ok)return;
        if(localStorage.getItem(pending)===version){localStorage.removeItem(pending);return;}
        const current=parseProfile(localStorage.getItem(PROFILE_KEY));if(!current)return;
        latest=current;
      }
    }catch{/* A later guest refresh retries the pending appearance. */}
    finally{running=false;}
  })();
}
