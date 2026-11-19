'use client';
import {useSeason} from './SeasonTheme';
export default function ChristmasLobby(){const {christmas}=useSeason();if(!christmas)return null;return <section className="christmas-lobby"><div><small>NOËL AU COIN DU FIL</small><h2>Les mots se jouent au chaud.</h2><p>Le village s’illumine. Enfilez vos plus belles mailles et retrouvez vos amis.</p><a href="/boutique?saison=noel">Découvrir les 30 créations de Noël →</a></div></section>;}
