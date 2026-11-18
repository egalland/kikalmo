import {ArrowRight} from 'lucide-react';
import {DEFAULT_AVATAR,previewItem} from '../../lib/profile';
import Avatar from './Avatar';

const santa=previewItem(DEFAULT_AVATAR,50);
const reindeer=previewItem(DEFAULT_AVATAR,52);

export function ChristmasLobbyDecor(){
 return <div className="christmas-lobby-decor" aria-hidden="true">
  <Avatar value={santa} animated={false}/>
  <Avatar value={reindeer} animated={false}/>
 </div>;
}

export default function ChristmasLobby(){
 return <a className="christmas-shop-note" href="/boutique?collection=christmas">
  <img src="/puppets/christmas/gift.webp" width="24" height="24" alt=""/>
  <span>Découvrez la collection de Noël en boutique</span>
  <ArrowRight size={16} aria-hidden="true"/>
 </a>;
}
