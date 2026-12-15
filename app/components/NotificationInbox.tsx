'use client';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { CheckCheck, ChevronLeft, MailOpen, Medal, Settings, UserRoundPlus } from 'lucide-react';
import type { NotificationFeed, NotificationItem } from '../../lib/notifications';
import { useAccount } from './AccountProvider';
import {BADGES,TIERS} from '../../lib/player-badges';
import {BADGE_COSTUMES} from '../../lib/cosmetics';
import { CurrencyIcon } from './Currency';
import '../notifications/notifications.css';

const pageSize = 20;
const when = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris',
});
const challengeDate = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris',
});
type FriendRequest = Extract<NotificationItem, { kind: 'friend_request' }>;

function errorMessage(error: unknown) {
  return error instanceof Error && !(error instanceof TypeError) && error.name !== 'TimeoutError'
    ? error.message : 'Connexion interrompue. Réessaie dans un instant.';
}

function NotificationCard({ item, busy, onRead, onReply }: {
  item: NotificationItem;
  busy: boolean;
  onRead: (ids: string[]) => void;
  onReply: (item: FriendRequest, action: 'accept' | 'decline') => void;
}) {
  const isFriend = item.kind === 'friend_request';
  const badge=item.kind==='badge_reward'?BADGES.find(entry=>entry.id===item.badgeId):undefined;
  const badgeLabel=badge?.title??'Écusson';
  const tierLabel=item.kind==='badge_reward'&&badge?.levels.length!==1?TIERS[item.tier-1]:undefined;
  const costumes=item.kind==='badge_reward'?BADGE_COSTUMES.filter(costume=>item.costumeIds?.includes(costume.id)):[];
  const readLabel=isFriend?'Marquer comme lue la demande de '+item.name
    :item.kind==='mission_reward'?'Marquer comme lue la mission '+item.title
    :item.kind==='daily_reward'?'Marquer comme lue la récompense du '+challengeDate.format(new Date(item.day+'T12:00:00Z'))
      :'Marquer comme lu l’écusson '+badgeLabel;
  return <li className={'notification-card ' + (item.read ? 'is-read' : 'is-unread')}>
    <div className={'notification-emblem ' + (isFriend ? 'is-social' : 'is-reward')} aria-hidden="true">
      {isFriend ? <UserRoundPlus size={24} /> : item.kind==='mission_reward'?<CurrencyIcon currency={item.currency}/>:item.kind==='badge_reward' ? <Medal size={24}/> : <CurrencyIcon currency="daily" />}
    </div>
    <div className="notification-content">
      <div className="notification-meta">
        {!item.read && <span className="notification-new" role="img" aria-label="Non lue" title="Non lue"/>}
        <time dateTime={new Date(item.createdAt).toISOString()}>{when.format(item.createdAt)}</time>
      </div>
      {isFriend ? <>
        <h2>Demande d’ami de {item.name}</h2>
        <div className="notification-actions">
          <button className="notification-accept" disabled={busy} onClick={() => onReply(item, 'accept')}
            aria-label={'Accepter la demande de ' + item.name}>Accepter</button>
          <button disabled={busy} onClick={() => onReply(item, 'decline')}
            aria-label={'Refuser la demande de ' + item.name}>Refuser</button>
        </div>
      </> : item.kind==='mission_reward'?<>
        <h2><a href="/#missions">Mission terminée · {item.title}</a></h2>
        <p>+{item.amount} {item.currency==='daily'?'étoiles':'pièces'} de laine</p>
      </> : item.kind==='badge_reward' ? <>
        <h2><a href="/profil#ecussons">{badgeLabel}{tierLabel&&' · '+tierLabel}</a></h2>
        <p>+{item.amount} {item.currency==='daily'?'étoiles':'pièces'} de laine</p>
        {costumes.length>0&&<p><a href="/profil?vue=vestiaire">{costumes.length===1?'Costume débloqué':'Costumes débloqués'} · {costumes.map(costume=>costume.name).join(' et ')}</a></p>}
      </> : <>
        <h2>+{item.stars} {item.stars === 1 ? 'étoile de laine' : 'étoiles de laine'}</h2>
        <p>Mot du jour · <time dateTime={item.day}>{challengeDate.format(new Date(item.day + 'T12:00:00Z'))}</time></p>
      </>}
    </div>
    {!item.read && <button className="notification-read" disabled={busy} onClick={() => onRead([item.id])}
      aria-label={readLabel}
      title="Marquer comme lue"><MailOpen size={17} aria-hidden="true" /></button>}
  </li>;
}

type InboxProps = { onBack?: () => void; children?: ReactNode };

function NotificationList({ onBack, children }: InboxProps) {
  const [feed, setFeed] = useState<NotificationFeed | null>(null);
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const mounted = useRef(false);
  const writing = useRef(false);
  const serial = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++serial.current;
    try {
      const response = await fetch('/api/notifications', { cache: 'no-store', signal: AbortSignal.timeout(12000) });
      if (!response.ok) throw Error('Notifications indisponibles.');
      const next: NotificationFeed = await response.json();
      if (mounted.current && serial.current === request) {
        setFeed(next);
        setLoadError('');
      }
    } catch (error) {
      if (mounted.current && serial.current === request) setLoadError(errorMessage(error));
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    const update = () => { if (!document.hidden && !writing.current) void refresh(); };
    update();
    const timer = window.setInterval(update, 30000);
    document.addEventListener('visibilitychange', update);
    window.addEventListener('pageshow', update);
    return () => {
      mounted.current = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('pageshow', update);
    };
  }, [refresh]);

  async function change(operation: () => Promise<string>) {
    if (writing.current) return;
    writing.current = true;
    serial.current++;
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      const message = await operation();
      if (mounted.current) setNotice(message);
    } catch (error) {
      if (mounted.current) {
        setActionError(errorMessage(error));
        // The request may already have reached the server, including from another device.
        await refresh();
      }
    } finally {
      writing.current = false;
      if (mounted.current) {
        setBusy(false);
      }
      window.dispatchEvent(new CustomEvent('kikalmo-notifications-changed'));
    }
  }

  function markRead(ids: string[]) {
    if (!feed?.view || !ids.length) return;
    const view = feed.view;
    void change(async () => {
      for (let start = 0; start < ids.length; start += 512) {
        if (!mounted.current) return '';
        const response = await fetch('/api/notifications', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'read', ids: ids.slice(start, start + 512), view }),
          signal: AbortSignal.timeout(12000),
        });
        if (response.status === 409) throw Error('Ta session a changé.');
        if (!response.ok) throw Error('Lecture non enregistrée. Réessaie.');
        const next: NotificationFeed = await response.json();
        if (mounted.current) { setFeed(next); setLoadError(''); }
      }
      return ids.length === 1 ? 'Notification marquée comme lue.' : 'Notifications marquées comme lues.';
    });
  }

  function reply(item: FriendRequest, action: 'accept' | 'decline') {
    void change(async () => {
      const response = await fetch('/api/friends', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, code: item.code, requestedAt: item.createdAt }),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null) as {error?: string} | null;
        throw Error(result?.error || 'Impossible de répondre à la demande.');
      }
      if (mounted.current) {
        setFeed(previous => previous && ({
          ...previous, items: previous.items.filter(entry => entry.id !== item.id),
          unreadCount: previous.unreadCount - (previous.items.some(entry => entry.id === item.id && !entry.read) ? 1 : 0),
        }));
        await refresh();
      }
      return 'Demande de ' + item.name + (action === 'accept' ? ' acceptée.' : ' refusée.');
    });
  }

  const Heading = onBack ? 'h2' : 'h1';
  return <>
    <div className="notification-heading">
      {onBack && <button className="notification-menu-back" type="button" aria-label="Retour au menu" onClick={onBack}>
        <ChevronLeft size={20} aria-hidden="true" />
      </button>}
      <Heading>Notifications</Heading>
      {onBack && <a className="notification-device-settings" href="/notifications#reglages"
        aria-label="Réglages des notifications" title="Réglages des notifications"
        onClick={event=>{
          if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
          // A same-page link can target the current hash without triggering hashchange.
          const settings=document.getElementById('reglages');
          if(settings instanceof HTMLDetailsElement){
            settings.open=true;
            const menu=event.currentTarget.closest('details');
            if(menu)menu.open=false;
            settings.querySelector('summary')?.focus();
          }
        }}>
        <Settings size={18} aria-hidden="true"/>
      </a>}
      {!!feed?.unreadCount && <button className="notification-read-all" type="button" disabled={busy}
        aria-label="Tout marquer comme lu" title="Tout marquer comme lu"
        onClick={() => markRead(feed.items.filter(item => !item.read).map(item => item.id))}>
        <CheckCheck size={18} aria-hidden="true" /> <span>Tout marquer comme lu</span>
      </button>}
    </div>
    {children}
    <div className="notification-scroll">
      {notice && <p role="status" className="notification-feedback">{notice}</p>}
      {actionError && <p role="alert" className="notification-feedback is-error">{actionError}</p>}
      {loadError && <div role="alert" className="notification-feedback is-error">
        <p>{loadError}</p><button type="button" disabled={busy} onClick={() => void refresh()}>Réessayer</button>
      </div>}
      {!feed && !loadError && <p role="status">Chargement des notifications…</p>}
      {feed && (feed.items.length ? <>
        <ul className="notification-list">
          {(onBack ? feed.items : feed.items.slice(0, visibleCount)).map(item => <NotificationCard key={item.id}
            item={item} busy={busy} onRead={markRead} onReply={reply} />)}
        </ul>
        {!onBack && visibleCount < feed.items.length && <button className="notification-more" type="button"
          onClick={() => setVisibleCount(count => count + pageSize)}>Voir plus</button>}
      </> : <section className="notification-empty">
        <span className="notification-yarn" aria-hidden="true" />
        <h2>Aucune notification pour le moment</h2>
      </section>)}
    </div>
  </>;
}

export default function NotificationInbox({ onBack, children }: InboxProps) {
  const account = useAccount();
  if (account.ready) return <NotificationList key={account.scope ?? 'guest'} onBack={onBack}>{children}</NotificationList>;
  return <>
    <div className="notification-heading">
      {onBack ? <h2>Notifications</h2> : <h1>Notifications</h1>}
    </div>
    <p role="status">Chargement des notifications…</p>
  </>;
}
