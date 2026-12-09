import Link from 'next/link';
import { ChartColumn, History as HistoryIcon } from 'lucide-react';
import type { StatsMode } from '../../lib/stats';
import SiteHeader from '../components/SiteHeader';
import {lobbyHref} from '../../lib/lobby.mjs';
import History from './History';
import PlayerStats from './PlayerStats';
import './player-stats.css';
import './activity.css';

type ActivityParams = { vue?: string | string[]; mode?: string | string[] };

export default async function Activity({ searchParams }: { searchParams: Promise<ActivityParams> }) {
  const { vue, mode } = await searchParams;
  const showHistory = vue === 'parties';
  const gameMode: StatsMode = mode === 'quiz' || mode === 'words' ? mode : 'all';
  const lobby = lobbyHref(gameMode==='all'?undefined:gameMode);
  const statsHref = gameMode === 'all' ? '/statistiques' : '/statistiques?mode=' + gameMode;
  const historyHref = '/statistiques?vue=parties' + (gameMode === 'all' ? '' : '&mode=' + gameMode);

  return (
    <div className="personal-stats">
      <SiteHeader menu={{current:'activity',mode:gameMode==='all'?undefined:gameMode}}/>
      <main className="page-frame ps-main">
        <div className="showcase-activity-heading"><h1>Mon activité</h1></div>
        <nav className="activity-tabs" aria-label="Vues de mon activité">
          <Link href={statsHref} aria-current={showHistory ? undefined : 'page'}>
            <ChartColumn size={18} aria-hidden="true" /> Statistiques
          </Link>
          <Link href={historyHref} aria-current={showHistory ? 'page' : undefined}>
            <HistoryIcon size={18} aria-hidden="true" /> Mes parties
          </Link>
        </nav>
        {showHistory ? <History lobby={lobby} /> : <PlayerStats key={gameMode} initialMode={gameMode} />}
      </main>
    </div>
  );
}
