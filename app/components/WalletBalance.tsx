'use client';
import {useEffect,useState} from 'react';
import {useAccount} from './AccountProvider';
import {CurrencyAmount} from './Currency';
export default function WalletBalance(){
 const account=useAccount(),[balance,setBalance]=useState<{room:number;daily:number}|null>(null),[failed,setFailed]=useState(false);
 useEffect(()=>{if(!account.ready)return;let disposed=false;const controller=new AbortController();let pending=false,queued=false;
 async function refresh(){if(disposed||document.hidden)return;if(pending){queued=true;return;}pending=true;try{const r=await fetch('/api/economy',{signal:controller.signal});const d=await r.json() as {room:number;daily:number};if(!r.ok)throw Error();if(!disposed){setBalance(d);setFailed(false);}}catch{if(!disposed)setFailed(true);}finally{pending=false;if(queued&&!disposed){queued=false;void refresh();}}}
 setBalance(null);void refresh();const timer=setInterval(refresh,15000);window.addEventListener('wallet-change',refresh);window.addEventListener('kikalmo-wallet-updated',refresh);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);return()=>{disposed=true;controller.abort();clearInterval(timer);window.removeEventListener('wallet-change',refresh);window.removeEventListener('kikalmo-wallet-updated',refresh);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
 },[account.ready,account.connected,account.revision]);
 return <a href="/boutique" className="wallet-balance" title={failed?'Solde indisponible · ouvrir la boutique':'Mes pièces et étoiles de laine · ouvrir la boutique'} aria-label="Mon portefeuille · boutique"><CurrencyAmount currency="room" amount={balance?.room??(failed?'—':'…')}/><span className="wallet-divider"/><CurrencyAmount currency="daily" amount={balance?.daily??(failed?'—':'…')}/><span className="wallet-destination">Boutique</span></a>;
}
