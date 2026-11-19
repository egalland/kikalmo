'use client';
import {useSeason} from './SeasonTheme';
export default function AdventBanner(){const {christmas}=useSeason();if(!christmas)return null;return <a href="/avent" className="advent-banner"><span><strong>La grande fresque de l’avent</strong><small>24 cadeaux cachés, des pièces, des étoiles et des cosmétiques · du 1er au 24 décembre</small></span><span aria-hidden="true">🎁</span></a>;}
