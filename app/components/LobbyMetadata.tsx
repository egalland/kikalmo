'use client';
import {memo,useEffect} from 'react';
import {publicMetadata,QUIZ_DESCRIPTION,QUIZ_TITLE,SITE_DESCRIPTION,SITE_TITLE} from '../../lib/seo';
import {GameSchema} from './SearchSchema';

// The lobby switches games with replaceState to keep the live directory,
// friends and current profile mounted. The initial head comes from the route.
export default memo(function LobbyMetadata({quiz}:{quiz:boolean}){
 useEffect(()=>{
  const meta=quiz?publicMetadata(QUIZ_TITLE,QUIZ_DESCRIPTION,'/quiz','quiz'):publicMetadata(SITE_TITLE,SITE_DESCRIPTION);
  const canonical=document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if(!canonical||canonical.href===meta.alternates.canonical)return;
  canonical.href=meta.alternates.canonical;
  document.title=meta.title;
  const image=meta.openGraph.images[0];
  const fields:Record<string,string>={
   description:meta.description,'og:url':meta.openGraph.url,
   'og:title':meta.title,'twitter:title':meta.title,
   'og:description':meta.description,'twitter:description':meta.description,
   'og:image':image.url,'twitter:image':image.url,
   'og:image:alt':image.alt,'twitter:image:alt':image.alt,
  };
  for(const [name,value] of Object.entries(fields)){
   document.querySelectorAll<HTMLMetaElement>('meta[name="'+name+'"],meta[property="'+name+'"]').forEach(el=>{el.content=value;});
  }
 },[quiz]);
 return <GameSchema mode={quiz?'quiz':'words'}/>;
});
