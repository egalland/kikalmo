'use client';

import {useSyncExternalStore} from 'react';
import {ArrowRight} from 'lucide-react';
import {CURRENT_ORIGIN, LEGACY_ORIGIN} from '../../lib/profile-transfer';

// Both domains serve the same HTML. Check the browser origin on hydration,
// independently of the account request, without subscribing to game updates.
const subscribe = () => () => {};
const isLegacy = () => window.location.origin === LEGACY_ORIGIN;
const serverSnapshot = () => false;

export default function LegacyProfileNotice() {
  const visible = useSyncExternalStore(subscribe, isLegacy, serverSnapshot);
  if (!visible) return null;

  return <aside className="legacy-profile-notice" aria-labelledby="legacy-profile-title">
    <img src="/app-icon-192.png" width="64" height="64" alt="" />
    <div>
      <strong id="legacy-profile-title">Le jeu continue sur Kikalmo.fr</strong>
      <p>Confirmez votre personnage pour garder vos pièces, vos costumes et vos badges sans saisir de clé.</p>
    </div>
    <a href={CURRENT_ORIGIN + '/transfert'}>
      Récupérer mon profil <ArrowRight size={18} aria-hidden="true" />
    </a>
  </aside>;
}
