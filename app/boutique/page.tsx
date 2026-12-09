'use client';
import {useEffect, useState} from 'react';
import {useAccount} from '../components/AccountProvider';
import CosmeticShop from '../components/CosmeticShop';
import ProfileEditor from '../components/ProfileEditor';
import SiteHeader from '../components/SiteHeader';
import FriendsPanel from '../components/FriendsPanel';
import PrivateMessenger from '../components/PrivateMessenger';
import useFriends from '../hooks/useFriends';
import {roomHref} from '../../lib/lobby.mjs';
import {DEFAULT_AVATAR, PROFILE_KEY, equipItem, type Profile} from '../../lib/profile';
import type {Wallet} from '../../lib/cosmetics';

export default function Boutique() {
  const account = useAccount();
  const profile = account.profile;
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [editing, setEditing] = useState<{draft: Profile | null} | null>(null);
  const [error, setError] = useState('');
  const friends = useFriends(profile);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [privateOpen, setPrivateOpen] = useState(false);
  const [privatePeer, setPrivatePeer] = useState('');
  const [walletVersion, setWalletVersion] = useState(0);

  function openPrivate(code: string) {
    setPrivatePeer(code);
    setPrivateOpen(true);
    setFriendsOpen(false);
  }

  function openCharacter(id?: number) {
    const draft = id && profile && wallet?.owned.includes(id)
      ? {...profile, avatar: equipItem(profile.avatar, id)}
      : profile;
    setEditing({draft});
  }

  function refresh() {
    setWalletVersion(v => v + 1);
  }

  useEffect(() => {
    if (!account.ready) return;
    const request = new AbortController();
    fetch('/api/economy', {cache: 'no-store', signal: request.signal})
      .then(async r => {
        const d = await r.json() as Wallet & {error?: string};
        if (!r.ok) throw Error(d.error || 'Collection indisponible.');
        if (!request.signal.aborted) {
          setWallet(d);
          setError('');
        }
      })
      .catch(e => {
        if (!request.signal.aborted) setError(e instanceof Error ? e.message : 'Collection indisponible.');
      });
    window.addEventListener('kikalmo-wallet-updated', refresh);
    return () => {
      request.abort();
      window.removeEventListener('kikalmo-wallet-updated', refresh);
    };
  }, [account.ready, account.scope, account.connected, walletVersion]);

  async function save(p: Profile, revision?: number) {
    const saved = await account.save(p, revision);
    if (!account.connected) {
      try {
        localStorage.setItem(PROFILE_KEY, JSON.stringify(saved));
      } catch {
        throw Error('La sauvegarde est bloquée par ce navigateur.');
      }
    }
    setEditing(null);
  }

  return <>
  <SiteHeader menu={{
      current: 'shop',
      character: {label: 'Mon personnage', disabled: !account.ready, open: () => openCharacter()},
      friends: {pending: friends.data.incoming.length, open: () => setFriendsOpen(true)},
    }}/>
  <main className="page-frame yarn-boutique">
    {error && <p className="notice error" role="alert">{error} <button onClick={refresh}>Réessayer</button></p>}
    <CosmeticShop avatar={profile?.avatar || DEFAULT_AVATAR} wallet={wallet} onWallet={setWallet}
      onCharacter={() => openCharacter()} onTryOn={openCharacter}/>
    <PrivateMessenger controller={friends} profile={profile} open={privateOpen} onOpen={setPrivateOpen}
      selectedCode={privatePeer} onSelect={setPrivatePeer} onFriends={() => setFriendsOpen(true)} onProfile={() => openCharacter()}/>
    {friendsOpen && <FriendsPanel onChat={openPrivate} controller={friends} profile={profile} currentRoom=""
      onClose={() => setFriendsOpen(false)} onProfile={() => openCharacter()}
      onJoin={id => {window.location.assign(roomHref(id));}}/>}
    {editing && <ProfileEditor accountRevision={account.connected ? account.revision : undefined}
      initial={editing.draft} onSave={save} onCancel={() => setEditing(null)} inRoom={false}/>}
  </main>
  </>;
}
