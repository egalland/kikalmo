'use client';
import {useCallback, useEffect, useRef, useState, type ReactNode} from 'react';
import {ChartColumn, ChevronDown, Download, FolderCog, Printer, Trophy, Upload} from 'lucide-react';
import {useAccount} from '../components/AccountProvider';
import {usePrivacySettings} from '../components/PrivacyControls';
import {THEMES} from '../../lib/themes';
import type {StatsMode} from '../../lib/stats';
import type {PersonalArchive, summarize} from '../../lib/player-stats';
import './activity.css';
import './player-stats.css';

type Summary = ReturnType<typeof summarize>;
type Data = {hasKey: boolean} & ({allowed: false} | ({allowed: true} & Summary));
type Mode = StatsMode | 'daily';
const modes = {all:'Tous', words:'Kikalmo', quiz:'QUIZKALMO', daily:'Mot du jour'} as const;
const parisDate = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Paris', year:'numeric', month:'2-digit', day:'2-digit'});
const today = () => parisDate.format(Date.now());
const before = (days:number) => {
  const d = new Date(today() + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
};
const n = new Intl.NumberFormat('fr-FR').format;
const dayText = (day:string) => day.split('-').reverse().join('/');
const seconds = (ms:number) => (ms/1000).toLocaleString('fr-FR', {maximumFractionDigits:1}) + ' s';
const duration = (ms:number) => ms >= 3600000
  ? (ms/3600000).toLocaleString('fr-FR', {maximumFractionDigits:1}) + ' h'
  : ms >= 60000 ? Math.round(ms/60000) + ' min' : seconds(ms);
const themeLabel = (room:string) => THEMES.find(t => t.id === room)?.label || room;
const score = (value:number|null) => value === null ? '—' : n(value) + ' pts';

function Fold({title, icon, children}:{title:string; icon?:ReactNode; children:ReactNode}) {
  return <details className="ps-fold">
    <summary>{icon}{title}<ChevronDown size={18} aria-hidden="true"/></summary>
    {children}
  </details>;
}

function Salons({themes, quiz}:{themes:Summary['themes']; quiz:boolean}) {
  const rows = themes.filter(t => t.room.startsWith('quiz-') === quiz)
    .sort((a,b) => (b.highScore ?? -1) - (a.highScore ?? -1) || themeLabel(a.room).localeCompare(themeLabel(b.room), 'fr'));
  const remaining = quiz ? THEMES.filter(t => t.id.startsWith('quiz-') && !rows.some(r => r.room === t.id)) : [];
  const title = quiz ? 'QUIZKALMO' : 'Kikalmo';
  return <section className="ps-rooms">
    <h3>{title}</h3>
    {rows.length ? <div className="ps-scroll" tabIndex={0} role="region" aria-label={'Salons de ' + title}>
      <table>
        <thead><tr><th>Salon</th><th>Record</th><th>Parties rejointes</th><th>Victoires</th><th>Bonnes réponses</th><th>Points</th></tr></thead>
        <tbody>{rows.map(t => <tr key={t.room}>
          <th scope="row">{themeLabel(t.room)}</th>
          <td>{score(t.highScore)}</td><td>{n(t.games)}</td><td>{n(t.wins)}</td><td>{n(t.correct)}</td><td>{n(t.points)}</td>
        </tr>)}</tbody>
      </table>
    </div> : <p>Aucune partie sur cette période.</p>}
    {!!remaining.length && <Fold title="Salons sans activité">
      <ul>{remaining.map(t => <li key={t.id}>{t.label}</li>)}</ul>
    </Fold>}
  </section>;
}

function Progress({rows}:{rows:Summary['days']}) {
  const step = Math.max(1, Math.ceil(rows.length/30));
  const chart = Array.from({length:Math.ceil(rows.length/step)}, (_, i) => {
    const chunk = rows.slice(i*step, (i+1)*step);
    const label = dayText(chunk[0].day) + (chunk.length > 1 ? ' – ' + dayText(chunk[chunk.length-1].day) : '');
    return {label, correct:chunk.reduce((a,d) => a+d.correct, 0), games:chunk.reduce((a,d) => a+d.games, 0)};
  });
  const max = Math.max(1, ...chart.map(r => r.correct));
  return <Fold title="Progression" icon={<ChartColumn size={18} aria-hidden="true"/>}>
    <figure className="ps-chart">
      <figcaption>Bonnes réponses par {step === 1 ? 'jour de jeu' : 'groupe de ' + step + ' jours de jeu'}</figcaption>
      <svg viewBox="0 0 640 128" role="img" aria-label="Évolution des bonnes réponses">
        {chart.map((r,i) => {
          const width = Math.min(42, 640 / chart.length - 4);
          const height = 124 * r.correct / max;
          return <rect key={r.label} x={(i+.5)*640/chart.length - width/2} y={126-height} width={width}
            height={height || 1} rx="3" fill="#52775d">
            <title>{r.label + ' · ' + r.correct + ' bonnes réponses · ' + r.games + ' parties rejointes'}</title>
          </rect>;
        })}
      </svg>
    </figure>
    <div className="ps-scroll" tabIndex={0} role="region" aria-label="Résultats par jour">
      <table>
        <thead><tr><th>Jour</th><th>Parties rejointes</th><th>Bonnes réponses</th><th>Points</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.day}><th scope="row">{dayText(r.day)}</th><td>{n(r.games)}</td><td>{n(r.correct)}</td><td>{n(r.points)}</td></tr>)}</tbody>
      </table>
    </div>
  </Fold>;
}

function PeriodStats({data, mode}:{data:Summary; mode:Mode}) {
  const total = data.totals;
  const guesses = total.correct + total.incorrect + total.close;
  const daily = mode === 'daily';
  const hasGames = !daily && (data.days.length > 0 || total.sessions > 0);
  const hasDaily = (daily || mode === 'all') && data.daily.length > 0;
  if (!hasGames && !hasDaily) return <p>Aucune activité enregistrée sur cette période.</p>;
  const metrics = [
    ['Parties terminées', n(total.completed)], ['Victoires', n(total.wins)],
    ['Score moyen', score(total.averageScore)], ['Points marqués', n(total.points)],
    ['Bonnes réponses', n(total.correct)], ['Taux de réussite', guesses ? Math.round(100*total.correct/guesses) + ' %' : '—'],
    ['Temps moyen par réponse trouvée', total.solves ? seconds(total.solveMs/total.solves) : '—'],
    ['Meilleure série', n(total.bestStreak)], ['Parties rejointes', n(total.games)],
    ['Temps de jeu', duration(total.activeMs)], ['Sessions', n(total.sessions)],
  ];
  const currentDay = today();
  const dailyResults = hasDaily && <div className="ps-scroll" tabIndex={0} role="region" aria-label="Résultats du Mot du jour">
    <table>
      <thead><tr><th>Jour</th><th>Essais</th><th>Résultat</th></tr></thead>
      <tbody>{data.daily.map(d => <tr key={d.id}>
        <th scope="row">{dayText(d.day)}</th><td>{d.tries}</td><td>{d.solved_at !== null ? 'Trouvé' : d.day === currentDay ? 'En cours' : 'Non trouvé'}</td>
      </tr>)}</tbody>
    </table>
  </div>;
  return <div className="ps-results">
    <p className="ps-print-range">{modes[mode]} · Du {dayText(data.from)} au {dayText(data.to)}</p>
    {hasGames && <>
      {total.highScore !== null && <div className="ps-record">
        <Trophy aria-hidden="true" size={24}/>
        <div>
          <strong>Record de la période</strong>
          {total.highScoreRoom && <small>
            {mode === 'all' && (total.highScoreRoom.startsWith('quiz-') ? 'QUIZKALMO · ' : 'Kikalmo · ')}
            {themeLabel(total.highScoreRoom)}
            {total.highScoreDay && <> · <time dateTime={total.highScoreDay}>{dayText(total.highScoreDay)}</time></>}
          </small>}
        </div>
        <b>{score(total.highScore)}</b>
      </div>}
      <Fold title="Bilan des parties">
        <dl className="ps-metrics">{metrics.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        {data.imported > 0 && <p>{n(data.imported)} événement{data.imported > 1 ? 's' : ''} importé{data.imported > 1 ? 's' : ''}.</p>}
      </Fold>
      <Fold title="Résultats par salon">
        {mode !== 'quiz' && <Salons themes={data.themes} quiz={false}/>}
        {mode !== 'words' && <Salons themes={data.themes} quiz/>}
      </Fold>
      {data.days.length > 0 && <Progress rows={data.days}/>}
    </>}
    {hasDaily && (daily ? <>
      <p className="ps-daily-total">Mots trouvés <strong>{n(total.dailySolved)} / {n(total.dailyPlayed)}</strong></p>
      {dailyResults}
    </> : <Fold title="Mot du jour">{dailyResults}</Fold>)}
  </div>;
}

function StatsView({initialMode}:{initialMode:Mode}) {
  const privacy = usePrivacySettings();
  const [aggregate,setAggregate] = useState(false);
  useEffect(() => { setAggregate(false); }, [initialMode]);
  const mode = aggregate ? 'all' : initialMode;
  const [period,setPeriod] = useState('30');
  const [from,setFrom] = useState(before(29));
  const [to,setTo] = useState(today());
  const [data,setData] = useState<Data|null>(null);
  const [loading,setLoading] = useState(true);
  const [loadError,setLoadError] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [pending,setPending] = useState<PersonalArchive|null>(null);
  const [confirmDelete,setConfirmDelete] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const section = useRef<HTMLDivElement>(null);
  const serial = useRef(0);
  const sourceMode = mode === 'daily' ? 'all' : mode;
  const valid = !!from && !!to && from <= to && to <= today();
  const load = useCallback(async (signal?:AbortSignal) => {
    const request = ++serial.current;
    const current = () => !signal?.aborted && request === serial.current;
    setLoadError('');
    if (!valid) { setLoading(false); return; }
    setLoading(true);
    try {
      const response = await fetch('/api/player-stats?from=' + from + '&to=' + to + '&mode=' + sourceMode, {cache:'no-store',signal});
      const result = await response.json() as Data & {error?:string};
      if (!response.ok) throw Error(result.error || 'Chargement impossible.');
      if (current()) setData(result);
    } catch (e) {
      if (current()) setLoadError((e as Error).message);
    } finally {
      if (current()) setLoading(false);
    }
  }, [from,to,sourceMode,valid]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void load(controller.signal), 100);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [load,privacy?.choice]);

  function changePeriod(value:string) {
    setPeriod(value);
    if (value !== 'custom') {
      setFrom(before(Number(value)-1));
      setTo(today());
    }
  }

  async function download() {
    setBusy(true); setError(''); setNotice('');
    try {
      const r = await fetch('/api/player-stats?export=1', {cache:'no-store'});
      if (!r.ok) throw Error((await r.json() as {error?:string}).error || 'Export impossible.');
      const url = URL.createObjectURL(await r.blob()), a = document.createElement('a');
      a.href = url; a.download = 'Kikalmo_mes_statistiques.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  async function preview(file?:File) {
    if (!file) return;
    setError(''); setNotice(''); setPending(null); setConfirmDelete(false);
    try {
      if (file.size > 3000000) throw Error('Sélectionne un fichier de 3 Mo maximum.');
      const archive = JSON.parse(await file.text());
      if (archive?.format !== 'kikalmo-personal-stats' || archive.version !== 1 ||
          ![archive.events,archive.sessions,archive.daily].every(Array.isArray)) {
        throw Error('Sélectionne une sauvegarde de statistiques Kikalmo.');
      }
      setPending(archive);
    } catch (e) {
      setError(e instanceof SyntaxError ? 'Fichier JSON illisible.' : (e as Error).message);
    } finally {
      if (input.current) input.current.value = '';
    }
  }

  async function update(action:'import'|'delete') {
    if (action === 'delete' ? !confirmDelete : !pending) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch('/api/player-stats', action === 'delete' ? {method:'DELETE'} : {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({action,archive:pending}),
      });
      if (!response.ok) throw Error((await response.json() as {error?:string}).error || 'Opération impossible.');
      setPending(null); setConfirmDelete(false);
      setNotice(action === 'delete' ? 'Statistiques effacées.' : 'Sauvegarde importée.');
      await load();
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  function printStats() {
    const closed = Array.from(section.current?.querySelectorAll<HTMLDetailsElement>('.ps-results details:not([open])') ?? []);
    closed.forEach(item => { item.open = true; });
    window.addEventListener('afterprint', () => closed.forEach(item => { item.open = false; }), {once:true});
    window.print();
  }

  const current = data?.allowed && data.mode === sourceMode && data.from === from && data.to === to;
  const exportButton = <button type="button" className="activity-action" onClick={download} disabled={busy}>
    <Download size={16} aria-hidden="true"/>Exporter tout (JSON)
  </button>;
  const messages = <>
    {error && <p className="ps-error" role="alert">{error}</p>}
    {notice && <p className="ps-notice" role="status">{notice}</p>}
  </>;

  return <div ref={section}>
    {loadError && <p className="ps-error" role="alert">{loadError} <button type="button" className="activity-action" onClick={() => void load()}>Réessayer</button></p>}
    {data && !data.allowed ? <>
      <p>Les statistiques par période sont désactivées. Tu peux jouer sans les activer.</p>
      <div className="ps-actions">
        <button type="button" className="activity-action" disabled={privacy?.busy} onClick={() => void privacy?.choose(true)}>Accepter les statistiques</button>
        <a className="activity-action" href={mode === 'quiz' ? '/quiz' : '/'}>Jouer sans statistiques</a>
      </div>
      <div className="ps-management">
        <Fold title="Mes données" icon={<FolderCog size={18} aria-hidden="true"/>}>
          <p>Seules tes prochaines parties seront suivies. Tu peux toujours exporter tes anciennes données.</p>
          <div className="ps-actions">{exportButton}<button type="button" className="activity-action" onClick={privacy?.showSettings}>Préférences</button></div>
          {messages}
        </Fold>
      </div>
    </> : data?.allowed ? <>
      <div className="activity-tools">
        <select className="ps-period" aria-label="Période" value={period} disabled={busy} onChange={e => changePeriod(e.target.value)}>
          {[7,30,90,395].map(days => <option value={days} key={days}>{days === 395 ? 'Tout l’historique' : days + ' derniers jours'}</option>)}
          <option value="custom">Dates personnalisées</option>
        </select>
        {initialMode !== 'all' && <label className="ps-aggregate">
          <input type="checkbox" checked={aggregate} disabled={busy} onChange={e => setAggregate(e.target.checked)}/>Tous les jeux
        </label>}
      </div>
      {period === 'custom' && <div className="ps-dates">
        <label>Du <input type="date" value={from} max={to || today()} disabled={busy} onChange={e => setFrom(e.target.value)}/></label>
        <label>Au <input type="date" value={to} min={from} max={today()} disabled={busy} onChange={e => setTo(e.target.value)}/></label>
      </div>}
      {!valid ? <p role="status">Choisis une période valide.</p> :
        current ? <PeriodStats data={data} mode={mode}/> :
        !loadError && <p role="status">Chargement…</p>}
      <div className="ps-management">
        <Fold title="Gérer mes statistiques" icon={<FolderCog size={18} aria-hidden="true"/>}>
          <div className="ps-actions">
            {exportButton}
            <button type="button" className="activity-action" onClick={() => input.current?.click()} disabled={busy}><Upload size={16} aria-hidden="true"/>Importer</button>
            <input ref={input} type="file" hidden accept="application/json,.json" onChange={e => void preview(e.target.files?.[0])}/>
            <button type="button" className="activity-action" onClick={printStats} disabled={!current || loading}><Printer size={16} aria-hidden="true"/>Imprimer / PDF</button>
          </div>
          {pending && <div className="ps-confirm">
            <strong>Importer cette sauvegarde ?</strong>
            <p>{n(pending.events.length)} événements, {n(pending.sessions.length)} sessions, {n(pending.daily.length)} défis. Les doublons et les données de plus de 395 jours sont ignorés.</p>
            <div className="ps-actions">
              <button type="button" className="activity-action" disabled={busy} onClick={() => void update('import')}>Confirmer l’import</button>
              <button type="button" className="activity-action" disabled={busy} onClick={() => setPending(null)}>Annuler</button>
            </div>
          </div>}
          {messages}
          <p>Conservation maximale de 395 jours. Sauvegardes limitées à 3 Mo et 20 000 entrées. Les imports restent privés et sans effet sur les classements.</p>
          <div className="ps-actions ps-links">
            <a href="/compte">Clé du compte</a>
            <a href="/confidentialite">Confidentialité</a>
            <button type="button" className="activity-action" onClick={privacy?.showSettings}>Préférences</button>
            {!confirmDelete && <button type="button" className="activity-action ps-danger" disabled={busy}
              onClick={() => {setConfirmDelete(true); setPending(null); setNotice('');}}>Effacer les statistiques…</button>}
          </div>
          {confirmDelete && <div className="ps-confirm">
            <strong>Effacer toutes tes statistiques ?</strong>
            <p>{data.hasKey ? 'Les statistiques liées à ta clé et à ce navigateur seront effacées et la clé de statistiques sera invalidée.' : 'Les statistiques de ce navigateur seront effacées.'} Les scores et classements du jeu restent inchangés. La collecte continue sur les appareils où tu l’as autorisée.</p>
            <div className="ps-actions">
              <button type="button" className="activity-action" disabled={busy} onClick={() => setConfirmDelete(false)}>Annuler</button>
              <button type="button" className="activity-action ps-danger" disabled={busy} onClick={() => void update('delete')}>Confirmer l’effacement</button>
            </div>
          </div>}
        </Fold>
      </div>
    </> : loading && <p role="status">Chargement des statistiques…</p>}
  </div>;
}

export default function PlayerStats({initialMode}:{initialMode:Mode}) {
  const account = useAccount();
  const [activated,setActivated] = useState(false);
  return <details className="activity-card ps-summary" onToggle={event => {
    if (event.currentTarget.open) setActivated(true);
  }}>
    <summary><ChartColumn size={18} aria-hidden="true"/>Par période<ChevronDown size={18} aria-hidden="true"/></summary>
    {activated && (account.ready
      ? <StatsView key={account.scope ?? 'guest'} initialMode={initialMode}/>
      : <p role="status">Chargement des statistiques…</p>)}
  </details>;
}
