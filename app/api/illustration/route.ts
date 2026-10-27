import {env} from 'cloudflare:workers';
import {calendar,operational} from '../../../lib/analytics';
import {QUESTIONS} from '../../../lib/game';
const headers={'Cache-Control':'public,max-age=86400'};
type Illustration={url:string|null;page?:string|null;description?:string;credit?:string};
// Successful lookups survive repeated rounds in this isolate; edge cache shares them across isolates.
const recent=new Map<string,{value:Illustration;until:number}>(),pending=new Map<string,Promise<Illustration>>();
const MAX_LOOKUPS=300;
export async function GET(req:Request){
 const title=new URL(req.url).searchParams.get('title');
 const question=QUESTIONS.find(q=>q.wiki===title);
 if(!question)return Response.json({}, {status:400});
 const missing=()=>operational(env.DB!,'illustration_missing',0,question.theme+':'+question.answer,'illustration:'+calendar(Date.now()).day+':'+question.wiki);
 if(question.illustration){if(!question.illustration.url)await missing();return Response.json(question.illustration,{headers});}
 const key=question.wiki,cached=recent.get(key);
 if(cached&&cached.until>Date.now())return Response.json(cached.value,{headers:{'Cache-Control':cached.value.url?headers['Cache-Control']:'public,max-age=300'}});
 const edge=typeof caches==='undefined'?undefined:(caches as CacheStorage&{default?:Cache}).default;
 const cacheKey=new Request(new URL('/api/illustration?title='+encodeURIComponent(key),req.url));
 try{const hit=await edge?.match(cacheKey);if(hit)return hit;}catch{}
 let lookup=pending.get(key);
 if(!lookup){
  lookup=(async()=>{
   // Both languages run within one timeout window, rather than two consecutive waits.
   const candidates=([['fr',question.wiki],['en',question.wikiEn]] as const).filter(([,article])=>!!article);
   const controllers:AbortController[]=[];
   try{
    return await Promise.any(candidates.map(async([language,article])=>{
     const controller=new AbortController();controllers.push(controller);const timer=setTimeout(()=>controller.abort(),1800);
     try{
      const r=await fetch(`https://${language}.wikipedia.org/api/rest_v1/page/summary/`+encodeURIComponent(article!),{signal:controller.signal,headers:{'User-Agent':'SansVoyelles/1.1 (educational word game)'}});
      if(!r.ok)throw Error('summary');const d=await r.json() as any;
      if(!d.thumbnail?.source)throw Error('no image');
      return {url:d.thumbnail.source,page:d.content_urls?.desktop?.page||null,description:d.description||'',credit:'Wikipédia — source et crédits sur la fiche'} as Illustration;
     }finally{clearTimeout(timer);}
    }));
   }catch{await missing();return {url:null,page:'https://fr.wikipedia.org/wiki/'+encodeURIComponent(question.wiki)};}
   finally{controllers.forEach(controller=>controller.abort());}
  })();
  pending.set(key,lookup);
  void lookup.finally(()=>{if(pending.get(key)===lookup)pending.delete(key);});
 }
 const value=await lookup,ttl=value.url?86400:300;
 if(recent.size>=MAX_LOOKUPS)recent.delete(recent.keys().next().value!);
 recent.set(key,{value,until:Date.now()+ttl*1000});
 const response=Response.json(value,{headers:{'Cache-Control':`public,max-age=${ttl}`}});
 try{await edge?.put(cacheKey,response.clone());}catch{}
 return response;
}
