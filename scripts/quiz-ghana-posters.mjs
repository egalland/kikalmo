import {readFileSync} from 'node:fs';

const works = JSON.parse(readFileSync(new URL('../data/quiz-ghana-poster-sources.json',import.meta.url)));
const questions = [
  {
    film:'The Barbarians', prompt:'Dans quel film ces guerriers jumeaux affrontent-ils le tyran Kadar ?',
    alt:'Deux guerriers aux cheveux longs croisent leurs épées. L’un porte un brassard rouge à clous.',
    answer:'Les Barbarians', options:['Les Barbarians','Kalidor','Conan le Barbare','Dar l’invincible'],
    explain:'Les jumeaux Peter et David Paul jouent les deux guerriers dans Les Barbarians (The Barbarians, 1987).',
  },
  {
    film:'Ghost', prompt:'Dans quel film Sam tente-t-il de protéger Molly avec l’aide d’une médium ?',
    alt:'Une silhouette auréolée de bleu se détache au-dessus d’un corps. Un homme tend les bras vers elle.',
    answer:'Ghost', aliases:['Mon fantôme d’amour'],
    explain:'Patrick Swayze joue Sam et Demi Moore joue Molly dans Ghost (1990). La peinture reprend le lien entre les vivants et les morts.',
  },
  {
    film:'Basket Case', prompt:'Dans quel film Duane transporte-t-il son frère Belial dans un panier ?',
    alt:'Un jeune homme tient un panier en osier. Une créature aux dents découvertes soulève le couvercle.',
    answer:'Frère de sang (Basket Case)', options:['Frère de sang (Basket Case)','Ghoulies','La Mouche','Le Monstre est vivant'],
    explain:'Le panier de Duane donne son titre anglais à Basket Case, le film de Frank Henenlotter sorti en 1982.',
  },
  {
    film:'House Party', prompt:'Quel duo de rap tient les deux rôles principaux de cette comédie de 1990 ?',
    alt:'Deux adolescents en tenue de fête dominent la silhouette d’une maison. L’un porte une très haute coupe à brosse.',
    answer:'Kid ’n Play', options:['Kid ’n Play','Kris Kross','Eric B. & Rakim','DJ Jazzy Jeff & The Fresh Prince'],
    explain:'Dans House Party, Kid veut rejoindre la fête organisée par Play. Les deux rôles sont joués par les membres du duo Kid ’n Play.',
  },
  {
    film:'Conan le Destructeur', prompt:'Quel écrivain a créé Conan, le guerrier représenté sur cette affiche ?',
    alt:'Un guerrier couronné, aux longs cheveux noirs, pose devant une épée dressée.',
    answer:'Robert E. Howard',options:['Robert E. Howard','Edgar Rice Burroughs','Fritz Leiber','Michael Moorcock'],
    explain:'Robert E. Howard crée Conan dans les années 1930. Francisco peint ici le personnage incarné au cinéma par Arnold Schwarzenegger.',
  },
  {
    film:'Chocolate', prompt:'De quel pays vient Chocolate, le film d’arts martiaux de 2008 dont Zen est l’héroïne ?',
    alt:'Une combattante armée d’une lame est peinte devant un halo de feu ; un deuxième portrait apparaît au-dessus.',
    answer:'Thaïlande',options:['Thaïlande','Indonésie','Japon','Corée du Sud'],
    explain:'Chocolate est un film thaïlandais réalisé par Prachya Pinkaew, où JeeJa Yanin incarne Zen.',
  },
  {
    film:'Hulk the Avenger', prompt:'Quel acteur incarne Bruce Banner dans Avengers, le film de 2012 ?',
    alt:'Un colosse vert brandit le poing devant des immeubles. Son pantalon est déchiré.',
    answer:'Mark Ruffalo',options:['Mark Ruffalo','Eric Bana','Edward Norton','Lou Ferrigno'],
    explain:'Mark Ruffalo joue Bruce Banner dans Avengers en 2012. Cette peinture ghanéenne de Hulk est cataloguée sous le titre Hulk the Avenger.',
  },
];

// The image remains the publisher’s intact social preview and links directly to its source page.
export function ghanaPostersEdition(bank) {
  const result=bank.slice();
  const free=[];
  const existing=new Map();
  for(const [index,row] of bank.entries()){
    const q=row.quiz;
    if(q?.category!=='cinema')continue;
    if(q.posterCard)existing.set(q.posterCard,index);
    else if(q.id.startsWith('bank1000-') && ['qcm','write'].includes(q.type) && !q.poster && !q.image && !q.src && !q.audio)free.push(index);
  }
  for(const card of questions){
    const work=works.find(w=>w.title===card.film);
    if(!work)throw Error('Missing Ghanaian poster source: '+card.film);
    const index=existing.get(work.key)??free.pop();
    if(index===undefined)throw Error('Missing cinema slot');
    const previous=bank[index];
    const credit=[work.artist,work.posterYear,work.publisher].filter(Boolean).join(' · ');
    const quiz={id:previous.quiz.id,category:'cinema',family:'ghana-poster:'+work.key,type:card.options?'qcm':'write',poster:true,posterCard:work.key,posterPublisher:work.publisher,imageAlt:card.alt,prompt:card.prompt,answer:card.answer,...(card.options?{options:card.options}:{}),aliases:card.aliases||[],explain:card.explain,imageCredit:credit,sources:[...new Set([work.originalPage,work.href,work.creditSource])]};
    result[index]={theme:previous.theme,wiki:'',hint:'',answer:quiz.answer,aliases:quiz.aliases,quiz};
  }
  return result;
}
