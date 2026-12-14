import type { Metadata } from 'next';

export const SITE_ORIGIN = 'https://kikalmo.fr';
export const SITE_TITLE = 'Kikalmo — Mots sans voyelles, QUIZKALMO et Mot du jour';
export const SITE_DESCRIPTION = 'Retrouve les mots sans voyelles, joue à QUIZKALMO ou relève le défi du Mot du jour. Gratuit sur mobile et ordinateur, en solo ou entre amis.';
export const QUIZ_TITLE = 'QUIZKALMO — Quiz de culture générale en ligne';
export const QUIZ_DESCRIPTION = 'Joue à un quiz gratuit en français, seul ou entre amis. Dix questions par partie, avec des images, des extraits musicaux et des rébus.';
export const DAILY_TITLE = 'Mot du jour — Le défi sans voyelles de Kikalmo';
export const DAILY_DESCRIPTION = 'Retrouve les voyelles d’une phrase en français et compare ton score au podium. Un nouveau défi gratuit chaque jour à minuit, heure de Paris.';
const shareCards = {
  home: { file: 'accueil', alt: 'Kikalmo, QUIZKALMO et Mot du jour' },
  quiz: { file: 'quiz', alt: 'QUIZKALMO, le quiz de culture générale en solo ou entre amis' },
  gift: { file: 'cadeau', alt: 'Carte cadeau Kikalmo et paquet en laine' },
  advent: { file: 'avent', alt: 'Calendrier de l’Avent Kikalmo et sa fresque de Noël en laine' },
} as const;

export function publicMetadata(title: string, description: string, path = '/', card: keyof typeof shareCards = 'home') {
  const url = new URL(path, SITE_ORIGIN).href;
  const image = {
    url: `${SITE_ORIGIN}/partage-kikalmo-${shareCards[card].file}-2026.jpg`,
    type: 'image/jpeg', width: 1200, height: 630, alt: shareCards[card].alt,
  };
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: 'website', locale: 'fr_FR', siteName: 'Kikalmo', title, description, url, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [{ url: image.url, alt: image.alt }] },
  } satisfies Metadata;
}
export const GAME_FAQ = [
  { question: 'Peut-on jouer seul ?', answer: 'Oui, entre dans un salon libre. Kikalmo est gratuit, sur mobile comme sur ordinateur, sans installation.' },
  { question: 'Comment inviter des amis ?', answer: 'Dans le salon, appuie sur « Inviter » et partage le lien. Tes amis peuvent te rejoindre en cours de partie.' },
  { question: 'Comment gagner des points en salon ?', answer: 'Une bonne réponse rapporte de 100 à 1 000 points selon ta rapidité. Les erreurs ne retirent aucun point. Le meilleur total après 10 manches gagne.' },
  { question: 'Faut-il un compte ?', answer: 'Un pseudo suffit pour jouer. En invité, ton profil reste dans ce navigateur. Pour le retrouver ailleurs, crée un compte dans les réglages et garde ta clé de récupération en lieu sûr.' },
];
