'use client';
import {ArrowRight} from 'lucide-react';
import {useSeason} from './SeasonTheme';
export default function ChristmasLobby(){
 const {christmas}=useSeason();
 if(!christmas)return null;
 return <section className="christmas-lobby" aria-label="La collection de Noël">
  <div className="christmas-village-window" aria-hidden="true"><img src="/seasonal/christmas-village.webp" width="1600" height="596" alt="" decoding="async"/></div>
  <div className="christmas-lobby-copy"><h2>Venez découvrir la collection éphémère</h2></div>
  <a href="/boutique?collection=christmas">Découvrir <ArrowRight size={16}/></a>
 </section>;
}
