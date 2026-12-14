import Link from 'next/link';
import { ArrowLeft, ChartColumn, History as HistoryIcon } from 'lucide-react';
import type { StatsMode } from '../../lib/stats';
import AnimatedLogo from '../components/AnimatedLogo';
import MobileMenu from '../components/MobileMenu';
import MenuRooms from '../components/MenuRooms';
import History from './History';
import PlayerStats from './PlayerStats';
import './player-stats.css';
import './activity.css';

type ActivityParams = { vue?: string | string[]; mode?: string | string[] };

export default async function Activity({ searchParams }: { searchParams: Promise<ActivityParams> }) {
  const { vue, mode } = await searchParams;
  const showHistory = vue === 'parties';
  const gameMode: StatsMode = mode === 'quiz' || mode === 'words' ? mode : 'all';
  const lobby = gameMode === 'quiz' ? '/quiz' : '/';
  const statsHref = gameMode === 'all' ? '/statistiques' : '/statistiques?mode=' + gameMode;
  const historyHref = '/statistiques?vue=parties' + (gameMode === 'all' ? '' : '&mode=' + gameMode);

  return (
    <div className="personal-stats">
      <header className="ps-header">
        <Link href={lobby} aria-label={gameMode === 'quiz' ? 'Retour à QUIZKALMO' : 'Retour à Kikalmo'}><AnimatedLogo /></Link>
        <div className="activity-header-actions">
          <Link className="activity-back" href={lobby}><ArrowLeft size={17} aria-hidden="true" /> Salons</Link>
          <MobileMenu activityHref={null}>
            <Link href={lobby}>Les salons</Link>
            <MenuRooms />
          </MobileMenu>
        </div>
      </header>
      <main className="ps-main">
        <div className="showcase-activity-heading"><h1>Mon activité</h1><Link href="/profil">Mon profil et mes écussons</Link></div>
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
