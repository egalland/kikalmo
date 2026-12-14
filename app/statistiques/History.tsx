'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, History as HistoryIcon } from 'lucide-react';
import { THEMES } from '../../lib/themes';
import { useAccount } from '../components/AccountProvider';
import type { HistoryMatch } from '../../lib/match-history';
import type { StatsMode } from '../../lib/stats';
import PersonalRecap from '../components/PersonalRecap';
import ReportControl from '../components/ReportControl';
import './activity.css';
import './history.css';

type HistoryPage = { page: number; pages: number; total: number; matches: HistoryMatch[] };
type HistoryProps = { lobby: string; initialMode?: StatsMode };
const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris',
});

function MatchCard({ match }: { match: HistoryMatch }) {
  const [expanded, setExpanded] = useState(false);
  const theme = THEMES.find(t => t.id === match.room);
  const quiz = match.room.startsWith('quiz-');
  const folder = !quiz ? 'rooms' : match.room === 'quiz-noel' ? 'noel' : 'quiz-wool';
  return (
    <details className="history-match" onToggle={event => setExpanded(event.currentTarget.open)}>
      <summary>
        {theme && <img className="history-room" width="48" height="48" alt="" loading="lazy"
          src={'/branding/' + folder + '/' + theme.id + '.webp'} />}
        <span className="history-match-title">
          <strong>{theme?.label || match.room}</strong>
          <small>{quiz ? 'QUIZKALMO' : 'Kikalmo'} · <time dateTime={new Date(match.endedAt).toISOString()}>{dateFormat.format(match.endedAt)}</time></small>
        </span>
        <span className="history-match-score">
          <strong>{match.score.toLocaleString('fr-FR')} pts</strong>
          {match.rank !== null && <small>{match.rank === 1 ? '1ʳᵉ' : match.rank + 'ᵉ'} place</small>}
        </span>
        <ChevronDown size={18} aria-hidden="true" />
      </summary>
      {expanded && <PersonalRecap recap={match.recap} mode={quiz ? 'quiz' : 'words'}
        roundAction={round => <ReportControl room={match.room} game={match.game} round={round} history />} />}
    </details>
  );
}

function HistoryList({ lobby, initialMode = 'all' }: HistoryProps) {
  const [mode, setMode] = useState<StatsMode>(initialMode);
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [data, setData] = useState<HistoryPage | null>(null);
  const [error, setError] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const focusNext = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    async function load() {
      try {
        const query = '/api/history?page=' + page + (mode === 'all' ? '' : '&mode=' + mode);
        const response = await fetch(query, { cache: 'no-store', signal: controller.signal });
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
  }, [page, mode, retry]);

  useEffect(() => {
    if (data && focusNext.current) {
      focusNext.current = false;
      list.current?.scrollIntoView({ block: 'start' });
      list.current?.querySelector('summary')?.focus({ preventScroll: true });
    }
  }, [data]);

  function changePage(next: number, filter: StatsMode = mode) {
    if (filter === mode && page === next) return;
    focusNext.current = filter === mode;
    setData(null);
    setError(false);
    setMode(filter);
    setPage(next);
  }

  return <>
    <div className="activity-tools">
      <div className="activity-modes" role="group" aria-label="Filtrer les parties">
        {([['all', 'Tous'], ['words', 'Kikalmo'], ['quiz', 'QUIZKALMO']] as const).map(([id, label]) =>
          <button type="button" key={id} aria-pressed={mode === id} onClick={() => changePage(1, id)}>{label}</button>)}
      </div>
      <small>90 derniers jours</small>
    </div>
    {error ? <div className="history-state" role="alert">
      <p>Impossible de charger tes parties.</p>
      <button type="button" onClick={() => { setError(false); setRetry(value => value + 1); }}>Réessayer</button>
    </div> : !data ? <p role="status">Chargement des parties…</p> : !data.total ? <div className="history-state">
      <HistoryIcon size={28} aria-hidden="true" />
      <h2>Aucune partie pour le moment</h2>
      <Link className="history-link" href={mode === 'all' ? lobby : mode === 'quiz' ? '/quiz' : '/'}>Choisir un salon</Link>
    </div> : <>
      <div className="history-list" ref={list}>
        {data.matches.map(match => <MatchCard key={match.room + ':' + match.game} match={match} />)}
      </div>
      {data.pages > 1 && <nav aria-label="Pages de l’historique" className="history-pages">
        <button type="button" disabled={data.page === 1} onClick={() => changePage(data.page - 1)}>Précédent</button>
        <span aria-live="polite">{data.page} / {data.pages}</span>
        <button type="button" disabled={data.page >= data.pages} onClick={() => changePage(data.page + 1)}>Suivant</button>
      </nav>}
    </>}
  </>;
}

export default function History({ lobby, initialMode }: HistoryProps) {
  const account = useAccount();
  return <div className="activity-card match-history">
    {account.ready
      ? <HistoryList key={account.scope ?? 'guest'} lobby={lobby} initialMode={initialMode} />
      : <p role="status">Chargement des parties…</p>}
  </div>;
}
