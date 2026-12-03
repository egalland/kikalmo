'use client';
import {useEffect, useRef, useState} from 'react';
import {BookmarkPlus, Trash2} from 'lucide-react';
import {useAccount} from './AccountProvider';
import AvatarPreview from './Avatar';
import {GUEST_OUTFITS_PREFIX, MAX_OUTFITS, OUTFIT_NAME_LENGTH, guestOutfits, outfitOwned, type FavoriteOutfit} from '../../lib/favorite-outfits';
import {cleanAvatar, type Avatar} from '../../lib/profile';

type Props = {avatar: Avatar; owned?: number[]; onEquip: (avatar: Avatar) => void};
type Change = {action: 'save'; outfit: FavoriteOutfit} | {action: 'remove'; id: string};

async function request(view: string, change?: Change, signal?: AbortSignal) {
 const response = await fetch('/api/outfits', {
  method: change ? 'POST' : 'GET', headers: {'Content-Type': 'application/json', 'X-Kikalmo-View': view},
  body: change ? JSON.stringify(change) : undefined, cache: 'no-store', signal,
 });
 const data = await response.json() as {outfits?: FavoriteOutfit[]; guestScope?: string; error?: string};
 if (!response.ok) throw Error(data.error || 'Vos tenues sont indisponibles.');
 return data;
}

function Shelf({avatar, owned, onEquip, view}: Props & {view: string}) {
 const [outfits, setOutfits] = useState<FavoriteOutfit[] | null>(null), [name, setName] = useState('');
 const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
 const [attempt, setAttempt] = useState(0), [pendingRemove, setPendingRemove] = useState<string | null>(null);
 const guestKey = useRef(''), pending = useRef(false), changes = useRef(0);
 const draftId = useRef<{data: string; id: string} | null>(null);
 const canSave = outfitOwned(avatar, owned);
 useEffect(() => {
  const controller = new AbortController();
  let latest = 0;
  async function refresh() {
   if (pending.current) return;
   const seq = ++latest, version = changes.current;
   try {
    const data = await request(view, undefined, controller.signal);
    if (controller.signal.aborted || seq !== latest || version !== changes.current) return;
    if (view === 'guest' && data.guestScope) {
     guestKey.current = GUEST_OUTFITS_PREFIX + data.guestScope;
     setOutfits(guestOutfits(localStorage, guestKey.current));
    } else if (view !== 'guest' && Array.isArray(data.outfits)) setOutfits(data.outfits);
    else throw Error('Votre session a changé. Rouvrez les favoris.');
    setError('');
   } catch (e) {
    if (!controller.signal.aborted && seq === latest && version === changes.current) setError(e instanceof Error ? e.message : 'Lecture des tenues impossible.');
   }
  }
  const onVisible = () => { if (!document.hidden) void refresh(); };
  const onStorage = (e: StorageEvent) => { if (guestKey.current && (e.key === guestKey.current || e.key === null)) void refresh(); };
  void refresh();
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('storage', onStorage);
  return () => { controller.abort(); document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('storage', onStorage); };
 }, [view, attempt]);

 async function update(change: Change) {
  if (pending.current || !outfits) return;
  pending.current = true;
  changes.current++;
  setBusy(true); setError(''); setNotice('');
  try {
   if (view === 'guest') {
    const write = () => {
     const key = guestKey.current;
     if (!key) throw Error('Session invitée indisponible.');
     const rows = guestOutfits(localStorage, key);
     if (change.action === 'save' && rows.length >= MAX_OUTFITS) throw Error('Retirez une tenue pour libérer un emplacement.');
     const next = change.action === 'save' ? [change.outfit, ...rows.filter(r => r.id !== change.outfit.id)] : rows.filter(r => r.id !== change.id);
     localStorage.setItem(key, JSON.stringify(next));
     return next;
    };
    setOutfits(navigator.locks ? await navigator.locks.request(guestKey.current, write) : write());
   } else {
    const data = await request(view, change);
    if (!data.outfits) throw Error('Les tenues n’ont pas pu être relues.');
    setOutfits(data.outfits);
   }
   if (change.action === 'save') { setName(''); draftId.current = null; setNotice('Tenue ajoutée aux favoris.'); }
   else { setPendingRemove(null); setNotice('Tenue retirée des favoris.'); }
  } catch (e) { setError(e instanceof Error ? e.message : 'Modification impossible.'); }
  finally { pending.current = false; setBusy(false); }
 }
 function save() {
  if (!canSave || !name.trim() || !outfits || outfits.length >= MAX_OUTFITS) return;
  const data = {name: name.trim(), avatar: cleanAvatar(avatar)}, signature = JSON.stringify(data);
  if (draftId.current?.data !== signature) draftId.current = {data: signature, id: crypto.randomUUID()};
  void update({action: 'save', outfit: {...data, id: draftId.current.id}});
 }
 return <section className="outfit-favorites" aria-labelledby="outfit-favorites-title">
  <div className="outfits-heading"><h3 id="outfit-favorites-title">Tenues favorites</h3>{outfits && <span>{outfits.length} / {MAX_OUTFITS}</span>}</div>
  <p>{view === 'guest' ? 'Vos tenues sont conservées sur ce navigateur.' : 'Retrouvez vos tenues sur tous les appareils connectés à votre compte.'}</p>
  {error && <p role="alert" className="notice error">{error} <button type="button" onClick={() => setAttempt(n => n + 1)} disabled={busy}>Réessayer</button></p>}
  {!outfits && !error && <p role="status">Chargement des tenues…</p>}
  {outfits && <>
   <label htmlFor="outfit-name">Nom de la tenue actuelle</label>
   <div className="outfit-save"><input id="outfit-name" value={name} disabled={busy} maxLength={OUTFIT_NAME_LENGTH} placeholder="Ex. Veillée de Noël"
    onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (!e.nativeEvent.isComposing) save(); } }}/>
    <button type="button" onClick={save} disabled={busy || !canSave || !name.trim() || outfits.length >= MAX_OUTFITS}><BookmarkPlus size={17} aria-hidden="true"/> Ajouter</button></div>
   {!canSave && <small>Vérifiez que tous les articles de la tenue sont dans votre collection.</small>}
   {outfits.length === MAX_OUTFITS && <small>Retirez une tenue pour libérer un emplacement.</small>}
   {!!outfits.length && <ul className="outfit-list">{outfits.map(outfit => <li key={outfit.id}>
    <div className="outfit-thumbnail"><AvatarPreview value={outfit.avatar} animated={false} effectsMotion={false} label={outfit.name}/></div>
    <div className="outfit-choice"><strong>{outfit.name}</strong>{pendingRemove === outfit.id
     ? <div className="outfit-actions"><button type="button" disabled={busy} onClick={() => void update({action: 'remove', id: outfit.id})}>Confirmer le retrait</button><button type="button" disabled={busy} onClick={() => setPendingRemove(null)}>Annuler</button></div>
     : <div className="outfit-actions"><button type="button" disabled={busy || !outfitOwned(outfit.avatar, owned)} onClick={() => {
      onEquip(cleanAvatar(outfit.avatar)); setNotice('Tenue « ' + outfit.name + ' » sélectionnée. Enregistrez votre personnage pour la porter en jeu.');
     }}>Équiper</button><button type="button" className="outfit-remove" disabled={busy} aria-label={'Retirer « ' + outfit.name + ' » des favoris'} onClick={() => setPendingRemove(outfit.id)}><Trash2 size={16}/></button></div>}</div>
   </li>)}</ul>}
  </>}
  <span role="status">{notice}</span>
 </section>;
}

export default function OutfitFavorites(props: Props) {
 const account = useAccount();
 if (!account.ready) return <p role="status">Vérification du compte…</p>;
 if (account.error || (account.connected && !account.scope)) return <p role="alert" className="notice error">{account.error || 'Session indisponible.'} <button type="button" onClick={() => void account.refresh()}>Actualiser le compte</button></p>;
 const view = account.connected ? account.scope! : 'guest';
 return <Shelf key={view} {...props} view={view}/>;
}
