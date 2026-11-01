'use client';
import {useSeason} from './SeasonTheme';
export default function ChristmasLobby(){const {christmas}=useSeason();if(!christmas)return null;return <section className="christmas-lobby"><div><small>LA COLLECTION ÉPHÉMÈRE</small><h2>Noël</h2><p>Le village s’illumine. Enfilez vos plus belles mailles et retrouvez vos amis.</p><a href="/boutique">Découvrir les 30 créations de Noël →</a></div></section>;}
