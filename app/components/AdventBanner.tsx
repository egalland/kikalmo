'use client';
import {useEffect,useState} from 'react';
import {useSeason} from './SeasonTheme';
import {adventEntryVisible} from '../../lib/advent-layout';
export default function AdventBanner(){
 const {christmas}=useSeason(),[visible,setVisible]=useState(false);
 useEffect(()=>{const update=()=>setVisible(adventEntryVisible());update();const timer=setInterval(update,60000);document.addEventListener('visibilitychange',update);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update);};},[]);
 if(!christmas||!visible)return null;
 return <a href="/avent" className="advent-banner"><span><strong>La grande fresque de l’avent</strong><small>24 numéros cachés, des pièces, des étoiles et des cosmétiques · du 1er au 24 décembre</small></span><span aria-hidden="true">🎁</span></a>;
}
