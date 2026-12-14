import SiteHeader from '../components/SiteHeader';
import type { Metadata } from 'next';
import { publicMetadata } from '../../lib/seo';
import { publication } from '../../lib/publication';

export const metadata: Metadata = publicMetadata(
  'Mentions légales et crédits — Kikalmo',
  'Éditeur, hébergement, règles d’utilisation et crédits des contenus de Kikalmo.',
  '/mentions-legales',
);

export default function Legal() {
  const { publisher, portfolio, contact, hosting, infrastructure } = publication;

  return (
    <><SiteHeader/><main className="legal-page">
      <h1>Mentions légales et crédits</h1>
      <p>Kikalmo est un projet personnel, publié à titre non professionnel. Le jeu est gratuit.</p>

      <section aria-labelledby="edition">
        <h2 id="edition">Édition et publication</h2>
        <p><strong>Éditeur et directeur de la publication</strong><br />{publisher}</p>
        <p><a href={portfolio}>Portfolio d’Emmanuel Galland</a></p>
        {contact && <p><strong>Contact de l’éditeur</strong><br /><a href={'mailto:' + contact}>{contact}</a></p>}
      </section>

      <section aria-labelledby="hebergement">
        <h2 id="hebergement">Hébergement</h2>
        <p>
          Kikalmo est publié via ChatGPT Sites. Dans l’Espace économique européen, ce service est fourni par{' '}
          <strong>{hosting.name}</strong>, société immatriculée en Irlande sous le numéro {hosting.registration}.
        </p>
        <p>{hosting.address}</p>
        <ul>
          <li><a href={hosting.terms}>Conditions de ChatGPT Sites</a></li>
          <li><a href={hosting.support}>Assistance OpenAI</a></li>
        </ul>
        <p>
          L’infrastructure technique du jeu utilise Cloudflare Workers et D1.{' '}
          <strong>{infrastructure.name}</strong> est joignable à l’adresse {infrastructure.address}.{' '}
          <a href={infrastructure.privacy}>Politique de confidentialité de Cloudflare</a>
        </p>
      </section>

      <section aria-labelledby="regles">
        <h2 id="regles">Règles d’utilisation et signalements</h2>
        <p>
          Choisis un pseudo qui préserve ta vie privée. Les insultes, le harcèlement, les contenus illicites et la
          publication de données personnelles dans les discussions sont interdits. Les propositions et les messages
          des salons peuvent être vus par les autres participants.
        </p>
        <p>
          Utilise « Signaler » sur un profil ou dans un salon pour prévenir la modération. Tu peux aussi signaler un message ou une question.
          En cas d’abus, la modération peut retirer un contenu, couper le chat ou suspendre l’accès aux salons.
        </p>
        <p><a href="/regles-du-jeu">Consulter les règles du jeu</a></p>
      </section>

      <section aria-labelledby="credits">
        <h2 id="credits">Sources et crédits</h2>
        <p>
          Certains indices sont adaptés de Wikipédia et du Wiktionnaire. Les attributions et l’historique des auteurs
          figurent sur les pages sources indiquées à la révélation. Les adaptations de contenus sous{' '}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr">CC BY-SA 4.0</a>{' '}
          sont proposées selon cette même licence.
        </p>
        <p>
          Les illustrations issues de Wikimedia et d’autres collections externes conservent les conditions d’utilisation
          propres à chaque ressource. Le lien « Source et crédits » permet de consulter la fiche correspondante lorsqu’elle
          est disponible. Les noms, marques et œuvres cités restent la propriété de leurs titulaires.
        </p>
        <p><a href="/quiz/music/CREDITS.txt">Crédits et licences des extraits musicaux de QUIZKALMO</a></p>
      </section>

      <section aria-labelledby="donnees">
        <h2 id="donnees">Données personnelles et notifications</h2>
        <p>
          Le panneau « Confidentialité et cookies » permet de gérer la mesure d’audience, d’exporter les données et de
          demander leur effacement. La page Notifications permet de modifier les alertes reçues sur chaque appareil.
        </p>
        <ul>
          <li><a href="/confidentialite">Politique de confidentialité</a></li>
          <li><a href="/notifications#reglages">Préférences de notifications</a></li>
        </ul>
      </section>
    </main></>
  );
}
