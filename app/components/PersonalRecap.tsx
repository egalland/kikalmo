import { useId, type ReactNode } from 'react';
import { ChevronDown, Medal } from 'lucide-react';

import type { PersonalRecap as PersonalRecapData } from '../../lib/game';

export type { PersonalRecapData };
type RecapRound = PersonalRecapData['rounds'][number];

const seconds = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

function roundScore(round: RecapRound) {
  const score = `${round.points} point${round.points > 1 ? 's' : ''}`;
  if (round.elapsedMs === null) return score;
  const time = round.elapsedMs > 0 && round.elapsedMs < 100 ? 'moins de 0,1' : seconds.format(round.elapsedMs / 1000);
  return `${score} en ${time} s`;
}

type RoundAction = (round: number) => ReactNode;

function RoundList({ label, rounds, roundAction }: { label: string; rounds: RecapRound[]; roundAction?: RoundAction }) {
  return (
    <details className="personal-recap-list">
      <summary>{label}<ChevronDown size={16} aria-hidden="true" /></summary>
      <ul>
        {rounds.map(round => (
          <li key={round.round}>
            <div className="personal-recap-round">
              <small>Manche {round.round}{round.solved && ` · ${roundScore(round)}`}</small>
              <span>{round.prompt}</span>
              <strong><span className="sr-only">Solution · </span>{round.solution}</strong>
            </div>
            {roundAction?.(round.round)}
          </li>
        ))}
      </ul>
    </details>
  );
}

export default function PersonalRecap({ recap, mode, roundAction }: {
  recap: PersonalRecapData;
  mode: 'words' | 'quiz';
  roundAction?: RoundAction;
}) {
  const titleId = useId();
  const solved = recap.rounds.filter(round => round.solved);
  const missed = recap.rounds.filter(round => !round.solved);
  const best = [...solved].sort((a, b) =>
    b.points - a.points || (a.elapsedMs ?? Infinity) - (b.elapsedMs ?? Infinity) || a.round - b.round
  )[0];

  const count = recap.rounds.length;
  const solvedLabel = mode === 'quiz'
    ? (solved.length > 1 ? 'bonnes réponses' : 'bonne réponse')
    : (solved.length > 1 ? 'mots trouvés' : 'mot trouvé');
  const missedLabel = mode === 'quiz'
    ? `${missed.length} question${missed.length > 1 ? 's' : ''} à revoir`
    : `${missed.length} mot${missed.length > 1 ? 's' : ''} à retrouver`;

  const result = count > 0 ? `${solved.length} ${solvedLabel} sur ${count}` : 'Manches indisponibles';
  const details = (
    <>
      {best && (
        <div className="personal-recap-best">
          <Medal size={22} aria-hidden="true" />
          <div>
            <small>Meilleur coup · manche {best.round}</small>
            <strong>{best.solution}</strong>
            <span>{roundScore(best)}</span>
          </div>
        </div>
      )}
      {missed.length > 0 && <RoundList label={missedLabel} rounds={missed} roundAction={roundAction} />}
      {roundAction && solved.length > 0 && (
        <RoundList label={`${solved.length} manche${solved.length > 1 ? 's réussies' : ' réussie'}`} rounds={solved} roundAction={roundAction} />
      )}
    </>
  );

  // History already has a disclosure for each match. Only collapse the live podium.
  if (!roundAction && count > 0) return (
    <details className="personal-recap personal-recap-compact">
      <summary>
        <span>{result}</span>
        <ChevronDown size={18} aria-hidden="true" />
      </summary>
      {details}
    </details>
  );

  return (
    <section className="personal-recap" aria-labelledby={titleId}>
      <h3 id={titleId} className="personal-recap-header">{result}</h3>
      {details}
    </section>
  );
}
