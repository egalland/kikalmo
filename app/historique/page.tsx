'use client';
import { useEffect, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronDown, History as HistoryIcon } from 'lucide-react';
import { THEMES } from '../../lib/themes';
import { useAccount } from '../components/AccountProvider';
import type { HistoryMatch } from '../../lib/match-history';
import PersonalRecap from '../components/PersonalRecap';
import ReportControl from '../components/ReportControl';
import './history.css';

type HistoryPage = { page: number; pages: number; total: number; matches: HistoryMatch[] };
const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris',
});

function MatchCard({ match }: { match: HistoryMatch }) {
  const [expanded, setExpanded] = useState(false);
  const theme = THEMES.find(t => t.id === match.room);
  const quiz = match.room.startsWith('quiz-');
  return (
    <details className="history-match" style={{ '--room-color': theme?.color || '#63764e' } as CSSProperties}
      onToggle={event => setExpanded(event.currentTarget.open)}>
      <summary>
        <div className="history-match-title">
          <span>{quiz ? 'Quiz' : 'Sans voyelles'} · {theme?.label || match.room}</span>
          <strong>{theme?.name || match.room}</strong>
          <time dateTime={new Date(match.endedAt).toISOString()}>{dateFormat.format(match.endedAt)}</time>
        </div>
        <div className="history-match-score">
          <strong>{match.score.toLocaleString('fr-FR')} pts</strong>
          {match.rank !== null && <span>{match.rank === 1 ? '1ʳᵉ' : match.rank + 'ᵉ'} place</span>}
        </div>
        <ChevronDown size={19} aria-hidden="true" />
      </summary>
      {expanded && <PersonalRecap recap={match.recap} mode={quiz ? 'quiz' : 'words'}
        roundAction={round => <ReportControl room={match.room} game={match.game} round={round} history />} />}
    </details>
  );
}

function HistoryList() {
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [data, setData] = useState<HistoryPage | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    async function load() {
      try {
        const response = await fetch('/api/history?page=' + page, { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw Error();
        const result: HistoryPage = await response.json();
        if (active) setData(result);
      } catch {
        if (active) setError(true);
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void load();
    return () => { active = false; window.clearTimeout(timeout); controller.abort(); };
  }, [page, retry]);

  function changePage(next: number) {
    setData(null);
    setError(false);
    setPage(next);
  }
  if (error) return <div className="history-state" role="alert">
    <p>Impossible de charger vos parties.</p>
    <button type="button" onClick={() => { setError(false); setRetry(value => value + 1); }}>Réessayer</button>
  </div>;
  if (!data) return <p role="status">Chargement de vos parties…</p>;
  if (!data.total) return <div className="history-state">
    <HistoryIcon size={28} aria-hidden="true" />
    <h2>Aucune partie pour le moment</h2>
    <p>Votre première partie apparaîtra ici une fois le podium atteint.</p>
    <Link className="history-link" href="/">Choisir un salon</Link>
  </div>;
  return <>
    <div className="history-list">{data.matches.map(match => <MatchCard key={match.room + ':' + match.game} match={match} />)}</div>
    {data.pages > 1 && <nav aria-label="Pages de l’historique" className="history-pages">
      <button disabled={data.page === 1} onClick={() => changePage(data.page - 1)}>Précédent</button>
      <span aria-live="polite">{data.page} / {data.pages}</span>
      <button disabled={data.page >= data.pages} onClick={() => changePage(data.page + 1)}>Suivant</button>
    </nav>}
  </>;
}

export default function History() {
  const account = useAccount();
  return <main className="match-history">
    <Link className="history-back" href="/"><ArrowLeft size={17} aria-hidden="true" /> Retour aux salons</Link>
    <h1>Mes parties</h1>
    <p className="history-intro">Retrouvez vos parties des 90 derniers jours. Ouvrez une partie pour revoir les solutions ou signaler une manche.</p>
    {account.ready ? <HistoryList key={account.scope ?? 'guest'} /> : <p role="status">Chargement de vos parties…</p>}
  </main>;
}
