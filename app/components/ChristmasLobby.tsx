'use client';
import {ArrowRight} from 'lucide-react';
import {useSeason} from './SeasonTheme';
export default function ChristmasLobby(){
 const {christmas}=useSeason();
 if(!christmas)return null;
 return <section className="christmas-lobby" aria-label="La collection de Noël">
  <div className="christmas-village-window" aria-hidden="true"><img src="/seasonal/christmas-village.webp" width="1600" height="596" alt="" decoding="async"/></div>
  <div className="christmas-lobby-copy"><small>UN AIR DE FÊTE</small><h2>Noël, tout en douceur.</h2><p>Des mailles chaudes, des mots et des amis.</p></div>
  <a href="/boutique?collection=christmas">Découvrir la collection <ArrowRight size={16}/></a>
 </section>;
}
