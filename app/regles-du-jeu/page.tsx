import {Gamepad2, Sparkles, WholeWord} from 'lucide-react';
import SiteHeader from '../components/SiteHeader';
import { GAME_FAQ, publicMetadata, SITE_ORIGIN, SITE_DESCRIPTION } from '../../lib/seo';
import { THEMES, QUIZ_THEMES, isChristmasRoom } from '../../lib/themes';
export const metadata = publicMetadata('Règles du jeu · Kikalmo', 'Comment jouer à Kikalmo, à QUIZKALMO et au Mot du jour, inviter des amis et gagner des points.', '/regles-du-jeu');
const schema = { '@context': 'https://schema.org', '@type': 'VideoGame', '@id': `${SITE_ORIGIN}/#jeu`, name: 'Kikalmo', url: SITE_ORIGIN, description: SITE_DESCRIPTION, inLanguage: 'fr', genre: ['Jeu de mots', 'Culture générale'], gamePlatform: 'Navigateur web', playMode: ['SinglePlayer', 'MultiPlayer'], isAccessibleForFree: true };

function Rooms({quiz=false}:{quiz?:boolean}) {
 const themes=quiz?QUIZ_THEMES:THEMES.filter(theme=>!theme.id.startsWith('quiz-')&&!isChristmasRoom(theme.id));
 return <ul className="guide-themes" aria-label={quiz?'Salons QUIZKALMO':'Salons Kikalmo'}>
  {themes.map(theme=><li key={theme.id}>
   <a href={`${quiz?'/quiz':'/'}?room=${theme.id}`}>{theme.label}</a>
  </li>)}
 </ul>;
}

export default function Rules() {
 return <>
  <SiteHeader/>
  <main className="guide-page">
   <h1>Règles du jeu</h1>
   <section aria-labelledby="quick-rules" className="guide-mode">
    <h2 id="quick-rules"><WholeWord aria-hidden="true"/> Kikalmo</h2>
    <p>Remets les voyelles. <strong>BNJR</strong> devient <strong>Bonjour</strong>. Tu as 25 secondes par manche, avec un indice après 10 secondes.</p>
    <details>
     <summary>Comment lire les mots ?</summary>
     <p>Les lettres A, E, I, O, U et Y disparaissent. Les espaces, apostrophes et traits d’union restent. Dans un mot composé uniquement de voyelles, chaque lettre devient un point.</p>
     <p>Les petits mots de liaison restent visibles. <strong>MSS AU CHCLT</strong> se lit « mousse au chocolat » et <strong>CLLR À CF</strong>, « cuillère à café ».</p>
    </details>
    <details><summary>Choisir un salon Kikalmo</summary><Rooms/></details>
   </section>
   <section className="guide-mode" aria-labelledby="quiz-rules">
    <h2 id="quiz-rules"><Gamepad2 aria-hidden="true"/> QUIZKALMO</h2>
    <p>Réponds à 10 questions. Selon le format, tu as entre 15 et 60 secondes.</p>
    <details>
     <summary>Comment se déroule une manche ?</summary>
     <p>Choisis une réponse, résous un rébus ou relie les bonnes paires. Le chrono varie de 15 secondes pour un choix simple à 60 secondes pour cinq paires.</p>
     <p>La correction s’affiche dès que tout le monde a répondu ou à la fin du chrono. Elle dure 5 secondes, ou 15 si une reprise est proposée.</p>
    </details>
    <details><summary>Choisir un salon QUIZKALMO</summary><Rooms quiz/></details>
   </section>
   <section className="guide-mode" aria-labelledby="daily-rules">
    <h2 id="daily-rules"><Sparkles aria-hidden="true"/> Mot du jour</h2>
    <p>Retrouve la phrase du jour. Le chrono démarre à l’ouverture du défi et continue même si tu le fermes.</p>
    <details>
     <summary>Comment fonctionne le classement ?</summary>
     <p>La phrase change à minuit, heure de Paris. Tu as jusqu’à ce moment pour la trouver. Chaque erreur ajoute 60 secondes à ton temps, arrondi à la seconde supérieure.</p>
     <p>Le score le plus bas gagne. En cas d’égalité, le plus petit nombre d’essais l’emporte, puis la première bonne réponse.</p>
     <p>Les trois premiers gagnent 5, 3 et 2 étoiles. Les autres joueurs qui ont proposé une réponse en reçoivent une.</p>
    </details>
    <a className="guide-daily" href="/#mot-du-jour">Accéder au Mot du jour</a>
   </section>
   <section className="guide-help" aria-labelledby="faq-title">
    <h2 id="faq-title">Questions fréquentes</h2>
    {GAME_FAQ.map(item=><details key={item.question}><summary>{item.question}</summary><p>{item.answer}</p></details>)}
    <details>
     <summary>Où retrouver mon personnage et mes parties ?</summary>
     <p>Dans <a href="/profil">Mon profil</a>, ouvre le <a href="/profil?vue=vestiaire">Vestiaire</a> pour changer de tenue ou l’<a href="/profil?vue=parties">Historique</a> pour revoir tes parties. Débloque de nouvelles tenues avec tes pièces dans la <a href="/boutique">Boutique</a>.</p>
    </details>
   </section>
   <nav className="guide-links" aria-label="Liens utiles">
    <a href="/">Salons</a>
    <a href="/compte">Réglages</a>
    <a href="/confidentialite">Confidentialité</a>
    <a href="/mentions-legales">Mentions légales</a>
   </nav>
   <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>
  </main>
 </>;
}
