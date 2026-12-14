import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ts from 'typescript';

const require=createRequire(import.meta.url);
function load(file,dependencies={}){
 const {outputText}=ts.transpileModule(readFileSync(file,'utf8'),{
  fileName:file,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}
 });
 const exports={};
 new Function('require','exports',outputText)(name=>dependencies[name]??require(name),exports);
 return exports;
}
const themes=load('lib/themes.ts');
const {THEMES,publicRooms,roomPath,isChristmasRoom}=themes;
const examples=load('lib/room-examples.ts');
const seo=load('lib/seo.ts');
const deps={'../../lib/themes':themes,'../../lib/seo':seo};
const schema=load('app/components/SearchSchema.tsx',deps);
const {roomMetadata,RoomPage}=load('app/components/RoomPage.tsx',{
 ...deps,'../../lib/room-examples':examples,'./SearchSchema':schema,'./room-page.css':{},
 './SiteHeader':{default:()=>null},'./SampleRound':load('app/components/SampleRound.tsx'),
 'next/navigation':{notFound(){throw Error('404');}},
});
const {sitemapPaths,GET}=load('app/sitemap.xml/route.ts',{...deps,'../../lib/advent-banner':load('lib/advent-banner.ts')});
const {mask}=load('lib/game.ts',{'./question-catalogue':{default:[]},'./question-clues.json':{default:{}},'./question-clue-sources.json':{default:{}}});
const graph=html=>JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];
const render=(component,props={})=>renderToStaticMarkup(createElement(component,props));
const params=theme=>Promise.resolve({theme});

test('Chaque salon permanent a un exemple en HTML, un titre et une URL uniques, sans entrée automatique',async()=>{
 const rooms=THEMES.filter(t=>!isChristmasRoom(t.id));
 assert.deepEqual(publicRooms,rooms);
 assert.deepEqual(Object.keys(examples.ROOM_EXAMPLES).sort(),rooms.map(t=>t.id).sort());
 const unique=[new Set(),new Set(),new Set(),new Set()];
 for(const {id} of rooms){
  const path=roomPath(id),quiz=id.startsWith('quiz-');
  assert.match(path,quiz?/^\/quiz\/[a-z0-9-]+$/:/^\/salons\/[a-z0-9-]+$/);
  const props={params:params(path.split('/').pop()),quiz};
  const meta=await roomMetadata(props,quiz);
  const url=seo.SITE_ORIGIN+path;
  assert.equal(meta.alternates.canonical,url);
  assert.equal(meta.openGraph.url,url);
  assert.equal(meta.twitter.title,meta.title);
  assert.ok(existsSync('public'+new URL(meta.openGraph.images[0].url).pathname));
  const html=renderToStaticMarkup(await RoomPage(props));
  const {prompt,options,answer}=examples.ROOM_EXAMPLES[id];
  assert.ok(html.includes(prompt));
  assert.equal((html.match(/<h1>/g)??[]).length,1);
  assert.ok(html.includes('name="jouer" value="'+id+'"'));
  assert.doesNotMatch(html,/\?room=|\/api\/game/);
  const data=graph(html);
  assert.equal(data.find(d=>d['@type']==='WebPage').url,url);
  assert.equal(data.find(d=>d['@type']==='BreadcrumbList').itemListElement.at(-1).item,url);
  if(quiz){
   assert.equal(new Set(options).size,4);
   assert.ok(options.includes(answer));
  }else assert.equal(prompt,mask(answer));
  [path,prompt,meta.title,meta.description].forEach((value,i)=>unique[i].add(value));
 }
 unique.forEach(values=>assert.equal(values.size,rooms.length));
});

test('Les thèmes inconnus, saisonniers et les catégories propres au quiz ne génèrent pas de faux salons',async()=>{
 for(const theme of ['ailleurs','noel','constructor','../quiz','sciences-et-nature','qcm']){
  const props={params:params(theme),quiz:false};
  await assert.rejects(RoomPage(props),/404/);
  await assert.rejects(roomMetadata(props,false),/404/);
 }
});

test('Le plan du site exclut comptes, paramètres, invitations et salons éphémères',async()=>{
 const winter=sitemapPaths(Date.parse('2026-12-15T10:00Z'));
 const after=sitemapPaths(Date.parse('2027-01-03T10:00Z'));
 assert.ok(winter.includes('/avent')&&!after.includes('/avent'));
 assert.equal(new Set(winter).size,winter.length);
 for(const room of publicRooms)assert.ok(after.includes(roomPath(room.id)));
 assert.ok(after.includes('/mot-du-jour'));
 const response=GET();
 assert.match(response.headers.get('Content-Type'),/^application\/xml/);
 const xml=await response.text();
 assert.doesNotMatch(xml,/\/(profil|admin|compte|cadeau|transfert|api|historique|notifications)|\?room=|\/noel/);
 assert.equal((xml.match(/<loc>https:\/\/kikalmo\.fr\//g)??[]).length,sitemapPaths().length);
});

test('Les données structurées suivent les vrais salons et les questions visibles des règles',()=>{
 for(const mode of ['words','quiz','daily']){
  const data=graph(render(schema.GameSchema,{mode}));
  const game=data.find(d=>d['@type']==='VideoGame');
  assert.equal(game.inLanguage,'fr');
  const rooms=data.find(d=>d['@type']==='ItemList');
  if(mode==='daily')assert.equal(rooms,undefined);
  else assert.deepEqual(rooms.itemListElement.map(t=>t.url),publicRooms.filter(t=>t.id.startsWith('quiz-')===(mode==='quiz')).map(t=>seo.SITE_ORIGIN+roomPath(t.id)));
 }
 const faq=graph(render(schema.RulesSchema)).find(d=>d['@type']==='FAQPage');
 assert.deepEqual(faq.mainEntity.map(q=>({question:q.name,answer:q.acceptedAnswer.text})),seo.GAME_FAQ);
 const hostile=render(schema.RoomSchema,{label:'</script><b>test',path:'/salons/cinema',description:'cinéma',quiz:false});
 assert.ok(!hostile.includes('</script><b>'));
 assert.ok(graph(hostile).length);
});

test('Les métadonnées suivent les deux sens de la navigation sans rechargement',()=>{
 const previous=globalThis.document;
 const canonical={href:'https://kikalmo.fr/'};
 const tags=new Map();
 globalThis.document={
  title:seo.SITE_TITLE,
  querySelector:()=>canonical,
  querySelectorAll:selector=>{
   const tag={};tags.set(selector.split('"')[1],tag);return [tag];
  },
 };
 try{
  const {default:Metadata}=load('app/components/LobbyMetadata.tsx',{
   react:{memo:fn=>fn,useEffect:fn=>fn()},'../../lib/seo':seo,'./SearchSchema':schema,
  });
  for(const quiz of [true,false]){
   const html=render(Metadata,{quiz});
   const url=seo.SITE_ORIGIN+(quiz?'/quiz':'/');
   assert.equal(canonical.href,url);
   assert.equal(document.title,quiz?seo.QUIZ_TITLE:seo.SITE_TITLE);
   assert.equal(tags.get('og:url').content,url);
   assert.equal(tags.get('twitter:title').content,document.title);
   assert.equal(graph(html).find(d=>d['@type']==='VideoGame').url,url);
  }
 }finally{
  if(previous===undefined)delete globalThis.document;
  else globalThis.document=previous;
 }
});
