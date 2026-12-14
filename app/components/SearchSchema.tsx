import {DAILY_DESCRIPTION,GAME_FAQ,QUIZ_DESCRIPTION,SITE_DESCRIPTION,SITE_ORIGIN} from '../../lib/seo';
import {publicRooms,roomPath} from '../../lib/themes';

const website={
 '@type':'WebSite','@id':SITE_ORIGIN+'/#site',name:'Kikalmo',
 url:SITE_ORIGIN+'/',inLanguage:'fr',description:SITE_DESCRIPTION,
};
const games={
 words:{name:'Kikalmo',path:'/',genre:'Jeu de mots sans voyelles',description:SITE_DESCRIPTION},
 quiz:{name:'QUIZKALMO',path:'/quiz',genre:'Quiz de culture générale',description:QUIZ_DESCRIPTION},
 daily:{name:'Mot du jour',path:'/mot-du-jour',genre:'Jeu de lettres quotidien',description:DAILY_DESCRIPTION},
};

function JsonLd({graph}:{graph:object[]}){
 const data=JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c');
 return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:data}}/>;
}

function breadcrumb(name:string,path:string,quiz=false){
 const trail=[{name:'Kikalmo',path:'/'},...(quiz?[games.quiz]:[]),{name,path}];
 return {'@type':'BreadcrumbList',itemListElement:trail.map((t,i)=>({
  '@type':'ListItem',position:i+1,name:t.name,item:SITE_ORIGIN+t.path,
 }))};
}

export function GameSchema({mode}:{mode:keyof typeof games}){
 const {name,path,description,genre}=games[mode];
 const url=SITE_ORIGIN+path;
 const graph:object[]=[{
  '@type':'VideoGame','@id':url+'#jeu',name,url,description,genre,
  isPartOf:{'@id':website['@id']},inLanguage:'fr',gamePlatform:'Navigateur web',isAccessibleForFree:true,
  playMode:mode==='daily'?['https://schema.org/SinglePlayer']:['https://schema.org/SinglePlayer','https://schema.org/MultiPlayer'],
 }];
 if(mode==='words')graph.unshift(website);
 else graph.push(breadcrumb(name,path));
 if(mode!=='daily'){
  const rooms=publicRooms.filter(t=>t.id.startsWith('quiz-')===(mode==='quiz'));
  graph.push({
   '@type':'ItemList',name:'Salons '+name,itemListOrder:'https://schema.org/ItemListUnordered',
   itemListElement:rooms.map((t,i)=>({'@type':'ListItem',position:i+1,name:t.label,url:SITE_ORIGIN+roomPath(t.id)})),
  });
 }
 return <JsonLd graph={graph}/>;
}

export function RoomSchema({path,label,description,quiz}:{path:string;label:string;description:string;quiz:boolean}){
 const game=quiz?games.quiz:games.words;
 const url=SITE_ORIGIN+path;
 return <JsonLd graph={[breadcrumb(label,path,quiz),{
  '@type':'WebPage','@id':url+'#page',url,name:label+' · '+game.name,description,
  isPartOf:{'@id':website['@id']},about:{'@id':SITE_ORIGIN+game.path+'#jeu',name:game.name,'@type':'VideoGame'},
  isAccessibleForFree:true,inLanguage:'fr',
 }]}/>;
}

export function RulesSchema(){
 const path='/regles-du-jeu';
 return <JsonLd graph={[breadcrumb('Règles du jeu',path),{
  '@type':'FAQPage',url:SITE_ORIGIN+path,inLanguage:'fr',isPartOf:{'@id':website['@id']},
  mainEntity:GAME_FAQ.map(({question,answer})=>({
   '@type':'Question',name:question,acceptedAnswer:{'@type':'Answer',text:answer},
  })),
 }]}/>;
}
