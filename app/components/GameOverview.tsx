export default function GameOverview() {
  return <section className="game-overview" aria-labelledby="about-kikalmo">
    <div><span className="eyebrow muted">LES MOTS SANS LES VOYELLES</span><h2 id="about-kikalmo">Kikalmo, le jeu de mots en ligne à partager.</h2>
    <p>Retrouvez un mot, un nom ou une expression à partir de ses consonnes. <strong>BNJR ? Bonjour !</strong> Jouez gratuitement dans votre navigateur, seul ou avec des amis, sur ordinateur et mobile.</p></div>
    <div className="game-overview-facts"><p><strong>25 secondes</strong> pour trouver, avec un indice après 10 secondes.</p><p><strong>10 manches</strong> pour départager les joueurs du salon.</p><p><strong>Un mot du jour</strong> pour un défi et un classement à part.</p></div>
    <nav aria-label="Découvrir Kikalmo"><a href="/regles-du-jeu">Règles du jeu et questions fréquentes →</a><a href="/boutique">Découvrir les cosmétiques →</a></nav>
  </section>;
}
