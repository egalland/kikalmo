import { GAME_FAQ, publicMetadata, SITE_ORIGIN, SITE_DESCRIPTION } from '../../lib/seo';
import { THEMES } from '../../lib/themes';
export const metadata = publicMetadata('Règles de Kikalmo — Comment jouer aux mots sans voyelles ?', 'Découvrez les règles de Kikalmo : mots sans voyelles, salons entre amis, 20 secondes par manche, points et réponses aux questions fréquentes.', '/regles-du-jeu');
const schema = { '@context': 'https://schema.org', '@type': 'VideoGame', '@id': `${SITE_ORIGIN}/#jeu`, name: 'Kikalmo', url: SITE_ORIGIN, description: SITE_DESCRIPTION, inLanguage: 'fr', genre: ['Jeu de mots', 'Culture générale'], gamePlatform: 'Navigateur web', playMode: ['SinglePlayer', 'MultiPlayer'], isAccessibleForFree: true };
export default function Rules() {
 return <main className="legal-page guide-page"><a href="/">← Retour aux salons</a><span className="eyebrow muted">LE MODE D’EMPLOI</span><h1>Kikalmo : les règles du jeu de mots sans voyelles.</h1>
 <p>Kikalmo est un jeu de mots gratuit en ligne, en français. Retrouvez des mots, des noms et des expressions privés de leurs voyelles, seul ou en multijoueur, directement dans votre navigateur.</p>
 <section aria-labelledby="quick-rules"><h2 id="quick-rules">Comment jouer à Kikalmo ?</h2><ol>
 <li>Choisissez un pseudo et personnalisez votre personnage.</li><li>Entrez dans un salon. Pour jouer avec des amis, partagez le lien avec le bouton Inviter.</li><li>Reconstituez la réponse complète : les voyelles A, E, I, O, U et Y ont disparu, mais les consonnes et les espaces restent. Par exemple, BNJR correspond à Bonjour.</li><li>Proposez votre réponse en moins de 20 secondes. Un indice arrive à 10 secondes de la fin. Plus vous trouvez vite, plus vous marquez de points.</li><li>Après 10 manches, découvrez le classement de la partie. Vous pouvez aussi rejoindre un salon en cours de partie.</li></ol></section>
 <section aria-labelledby="themes-title"><h2 id="themes-title">Quels thèmes peut-on choisir ?</h2><p>Le salon généraliste mélange les univers. Les autres salons permettent de choisir un thème :</p><ul className="guide-themes">{THEMES.map(theme=><li key={theme.id}><a href={`/?room=${theme.id}`}>{theme.label}</a> — {theme.description}</li>)}</ul></section>
 <section aria-labelledby="faq-title"><h2 id="faq-title">Questions fréquentes</h2>{GAME_FAQ.map(item=><section className="guide-answer" key={item.question}><h3>{item.question}</h3><p>{item.answer}</p></section>)}</section>
 <section><h2>Personnaliser son personnage</h2><p>Les pièces gagnées en jouant permettent de débloquer des cosmétiques dans la <a href="/boutique">boutique Kikalmo</a>. Ces accessoires changent l’apparence du personnage. Le mot du jour possède un classement distinct.</p></section>
 <nav className="guide-links" aria-label="Liens utiles"><a className="primary" href="/">Choisir un salon et jouer →</a><a href="/confidentialite">Confidentialité</a><a href="/mentions-legales">Mentions et crédits</a></nav>
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>
 </main>;
}
