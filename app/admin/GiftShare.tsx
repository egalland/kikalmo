'use client';
import {useEffect,useRef,useState} from 'react';
import {giftPath} from '../../lib/gift-links';

export default function GiftShare({code,cardId}:{code:string;cardId:string}) {
 const [link,setLink]=useState('');
 const [qr,setQr]=useState('');
 const [notice,setNotice]=useState('');
 const linkInput=useRef<HTMLInputElement>(null);

 useEffect(()=>{
  let active=true;
  const url=new URL(giftPath(code,'/cadeau',cardId),window.location.origin).href;
  setLink(url);
  void import('qrcode-generator').then(({default:makeQR})=>{
   if(!active)return;
   const matrix=makeQR(0,'M');
   matrix.addData(url);
   matrix.make();
   const cells=matrix.getModuleCount(),padding=4,scale=10;
   const canvas=document.createElement('canvas');
   canvas.width=canvas.height=(cells+padding*2)*scale;
   const ctx=canvas.getContext('2d');
   if(!ctx)throw Error('QR indisponible');
   ctx.fillStyle='#fff';
   ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.fillStyle='#000';
   for(let row=0;row<cells;row++)for(let col=0;col<cells;col++){
    if(matrix.isDark(row,col))ctx.fillRect((col+padding)*scale,(row+padding)*scale,scale,scale);
   }
   setQr(canvas.toDataURL('image/png'));
  }).catch(()=>{if(active)setNotice('Le QR code est indisponible. Le lien reste utilisable.');});
  return()=>{active=false;};
 },[code,cardId]);

 async function copyLink() {
  try {
   await navigator.clipboard.writeText(link);
   setNotice('Lien copié.');
  } catch {
   linkInput.current?.select();
   setNotice('Sélectionnez le lien pour le copier.');
  }
 }

 return <div className="coupon-share">
  <div>
   <label>Lien cadeau<input ref={linkInput} value={link} readOnly onFocus={e=>e.currentTarget.select()}/></label>
   <div className="coupon-share-actions">
    <button className="stats-btn" type="button" disabled={!link} onClick={()=>void copyLink()}>Copier le lien</button>
    {qr&&<a className="stats-btn" href={qr} download="Kikalmo-carte-cadeau.png">Télécharger le QR code</a>}
   </div>
   {notice&&<p role="status">{notice}</p>}
  </div>
  {qr&&<img src={qr} alt="QR code du lien de la carte cadeau" width="160" height="160"/>}
 </div>;
}
