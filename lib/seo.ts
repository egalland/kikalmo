import type { Metadata } from 'next';

// Change this origin only once the custom domain is connected and serving the site.
export const SITE_ORIGIN = 'https://kikalmo.emmanuel-galland117.chatgpt.site';
export const SITE_TITLE = 'Kikalmo — Mots sans voyelles, quiz et mot du jour';
export const SITE_DESCRIPTION = 'Devinez les mots sans voyelles, testez votre culture générale et relevez le mot du jour. Jouez gratuitement sur mobile ou ordinateur, seul ou entre amis.';
const shareCards = {
  home: { file: 'accueil', alt: 'Kikalmo, jeu de mots sans voyelles, quiz et salons multijoueurs' },
  quiz: { file: 'quiz', alt: 'Quiz de culture générale Kikalmo, seul ou entre amis' },
  gift: { file: 'cadeau', alt: 'Carte cadeau Kikalmo et paquet en laine' },
  advent: { file: 'avent', alt: 'Calendrier de l’Avent Kikalmo et sa fresque de Noël en laine' },
} as const;

export function publicMetadata(title: string, description: string, path = '/', card: keyof typeof shareCards = 'home'): Metadata {
  const url = new URL(path, SITE_ORIGIN).href;
  const image = {
    url: `${SITE_ORIGIN}/partage-kikalmo-${shareCards[card].file}-2026.jpg`,
    type: 'image/jpeg', width: 1200, height: 630, alt: shareCards[card].alt,
  };
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: 'website', locale: 'fr_FR', siteName: 'Kikalmo', title, description, url, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [{ url: image.url, alt: image.alt }] },
  };
}
export const GAME_FAQ = [
  { question: 'Quel est le principe de Kikalmo ?', answer: 'Kikalmo est un jeu de mots et de culture générale en ligne. Les voyelles A, E, I, O, U et Y sont retirées d’un mot, d’un nom ou d’une expression. Retrouvez la réponse complète à partir des consonnes : BNJR devient Bonjour. Les petits mots de liaison restent visibles : MSS AU CHCLT devient Mousse au chocolat.' },
  { question: 'Comment jouer avec des amis ?', answer: 'Choisissez un pseudo et un personnage, puis rejoignez un salon thématique. Le bouton Inviter copie le lien du salon : partagez-le avec vos amis pour jouer ensemble. Il est possible de rejoindre une partie en cours.' },
  { question: 'Peut-on jouer seul et gratuitement ?', answer: 'Oui. Une partie peut commencer dans un salon même si vous êtes seul. Le jeu est gratuit et se joue directement dans le navigateur, sur ordinateur ou mobile, sans installation.' },
  { question: 'Combien de temps dure une manche ?', answer: 'Dans les salons de mots, vous avez 25 secondes pour répondre et un indice apparaît après 10 secondes. Dans les salons de quiz, le chrono va de 15 secondes pour un choix simple à 60 secondes pour relier cinq paires. La correction dure 5 secondes, ou 15 secondes quand une reprise est proposée, et commence dès que tout le monde a terminé, ou à la fin du chrono. Une partie comprend 10 manches.' },
  { question: 'Comment sont calculés les points ?', answer: 'Une bonne réponse rapporte entre 100 et 1 000 points selon votre rapidité. Les essais ne coûtent pas de points. Le classement de la partie compare les scores cumulés sur les 10 manches.' },
  { question: 'Faut-il créer un compte pour jouer ?', answer: 'Vous pouvez commencer en invité avec un pseudo et un personnage. Le mode invité conserve le profil dans le navigateur. Pour retrouver votre progression sur un autre appareil, utilisez la fonction Mon compte et conservez votre clé de récupération personnelle.' },
  { question: 'Qu’est-ce que le mot du jour ?', answer: 'Le mot du jour est un défi quotidien distinct des salons : reconstituez une longue phrase sans ses voyelles : cinéma, citation, chanson ou poésie. Le chrono démarre à l’ouverture et continue après fermeture, sans limite de temps. Le classement combine le temps et les essais : temps en secondes + 60 par essai raté, le plus petit score gagne.' },
];
