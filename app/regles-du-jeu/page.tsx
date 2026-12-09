import {roomHref} from '../../lib/lobby.mjs';
import SiteHeader from '../components/SiteHeader';
import { GAME_FAQ, publicMetadata, SITE_ORIGIN, SITE_DESCRIPTION } from '../../lib/seo';
import { THEMES, QUIZ_THEMES, isChristmasRoom } from '../../lib/themes';
export const metadata = publicMetadata('Règles de Kikalmo — Comment jouer aux mots sans voyelles ?', 'Découvrez les règles de Kikalmo : mots sans voyelles, salons entre amis, 25 secondes par manche, points et réponses aux questions fréquentes.', '/regles-du-jeu');
const schema = { '@context': 'https://schema.org', '@type': 'VideoGame', '@id': `${SITE_ORIGIN}/#jeu`, name: 'Kikalmo', url: SITE_ORIGIN, description: SITE_DESCRIPTION, inLanguage: 'fr', genre: ['Jeu de mots', 'Culture générale'], gamePlatform: 'Navigateur web', playMode: ['SinglePlayer', 'MultiPlayer'], isAccessibleForFree: true };
export default function Rules() {
 return <>
 <SiteHeader menu={{current:'rules'}}/>
 <main className="page-frame legal-page guide-page"><h1>Règles du jeu</h1>
 <p>Kikalmo est un jeu de mots gratuit en ligne, en français. Retrouvez des mots, des noms et des expressions privés de leurs voyelles, seul ou en multijoueur, directement dans votre navigateur.</p>
 <section aria-labelledby="quick-rules"><h2 id="quick-rules">Comment jouer à Kikalmo ?</h2><ol>
 <li>Choisissez un salon et un pseudo. Vous pourrez personnaliser votre personnage ensuite.</li><li>Entrez dans un salon. Pour jouer avec des amis, partagez le lien avec le bouton Inviter.</li><li>Reconstituez la réponse complète : les voyelles A, E, I, O, U et Y ont disparu, mais les consonnes et les espaces restent. Les petits mots de liaison (à, au, aux, de, du, les…) restent visibles dès le départ : MSS AU CHCLT correspond à Mousse au chocolat, CLLR À CF à Cuillère à café. Les apostrophes et traits d’union restent en place. Si un mot ne contient que des voyelles, chaque lettre est représentée par un point.</li><li>Proposez votre réponse en moins de 25 secondes. Un indice arrive après 10 secondes de recherche ; il reste alors 15 secondes pour trouver. Plus vous trouvez vite, plus vous marquez de points.</li><li>Après 10 manches, découvrez le classement de la partie. Vous pouvez aussi rejoindre un salon en cours de partie.</li></ol></section>
 <section aria-labelledby="themes-title"><h2 id="themes-title">Quels thèmes peut-on choisir ?</h2><p>Le salon généraliste mélange les univers. Pour jouer sur un thème précis, choisissez votre mode de jeu.</p>
 <h3>Salons de mots sans voyelles</h3><ul className="guide-themes">{THEMES.filter(theme=>!theme.id.startsWith('quiz-')&&!isChristmasRoom(theme.id)).map(theme=><li key={theme.id}><a href={roomHref(theme.id)}>{theme.label}</a> — {theme.description}</li>)}</ul>
 <h3>Salons de quiz</h3><p>Chaque partie compte dix questions. Vous disposez de 15 à 60 secondes selon le format.</p><ul className="guide-themes">{QUIZ_THEMES.map(theme=><li key={theme.id}><a href={roomHref(theme.id)}>{theme.label}</a> — {theme.description}</li>)}</ul></section>
 <section aria-labelledby="faq-title"><h2 id="faq-title">Questions fréquentes</h2>{GAME_FAQ.map(item=><section className="guide-answer" key={item.question}><h3>{item.question}</h3><p>{item.answer}</p></section>)}</section>
 <section><h2>Le mot du jour</h2><p>Une longue phrase commune à tous : réplique de cinéma, citation, chanson, poésie ou proverbe. Le chrono démarre à la première ouverture du défi avec votre personnage et continue après fermeture, actualisation ou déconnexion. Il s’arrête à la bonne réponse. Aucune limite de temps ne vous élimine ; le défi change à minuit à Paris.</p><p>Le score est le temps écoulé en secondes, augmenté de 60 secondes par essai raté. Le plus petit score gagne. À égalité, moins d’essais puis la première bonne réponse départagent les joueurs. Le podium reçoit 5, 3 et 2 étoiles ; les autres participants ayant proposé une réponse en reçoivent une.</p></section><section><h2>Personnaliser son personnage</h2><p>Les pièces gagnées en jouant permettent de débloquer des cosmétiques dans la <a href="/boutique">boutique Kikalmo</a>. Ces accessoires changent l’apparence du personnage. Le mot du jour possède un classement distinct.</p></section>
 <nav className="guide-links" aria-label="Liens utiles"><a className="primary" href="/">Choisir un salon et jouer →</a><a href="/confidentialite">Confidentialité</a><a href="/mentions-legales">Mentions et crédits</a></nav>
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>
 </main>
 </>;
}
