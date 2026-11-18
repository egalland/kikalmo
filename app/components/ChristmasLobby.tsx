import {ArrowDown, ArrowRight} from 'lucide-react';

export default function ChristmasLobby() {
 return <section className="christmas-lobby" aria-labelledby="christmas-lobby-title">
  <div className="christmas-lobby-copy">
   <h1 id="christmas-lobby-title">Noël au chalet Kikalmo</h1>
   <p>Installez-vous au chaud pour une partie de mots, en solo ou entre amis.</p>
   <div className="christmas-lobby-actions">
    <a className="christmas-play" href="#choose-theme">Choisir un salon <ArrowDown size={16} aria-hidden="true"/></a>
    <a className="christmas-collection-link" href="/boutique?collection=christmas">Collection de Noël <ArrowRight size={16} aria-hidden="true"/></a>
   </div>
  </div>
 </section>;
}
