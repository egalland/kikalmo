'use client';
import AnimatedLogo from './AnimatedLogo';
import SiteMenu, {type SiteMenuProps} from './SiteMenu';
import {lobbyHref} from '../../lib/lobby.mjs';
import type {ReactNode} from 'react';

export default function SiteHeader({className, children, menu}:{
 className?: string;
 children?: ReactNode;
 menu: SiteMenuProps;
}){
 const mode=menu.mode??'words';
 return (
  <header className={className?`site-header ${className}`:'site-header'}>
   <a className="brand" href={lobbyHref(mode)} aria-label={mode==='quiz'?'Retour aux salons du quiz':'Retour aux salons Kikalmo'}>
    <AnimatedLogo/>
   </a>
   <div className="header-right">
    {children}
    <SiteMenu {...menu}/>
   </div>
  </header>
 );
}
