import {sessionToken} from './account-identity';
import {CURRENT_ORIGIN, LEGACY_ORIGIN, LEGACY_RETURN, legacyReturnPath} from './profile-transfer';

// Never redirect the transfer itself, admin pages, assets or API traffic.
const playerPage = /^\/(?:(?:(?:quiz|salons)\/[a-z0-9-]+|quiz|mot-du-jour|avent|boutique|cadeau|compte|confidentialite|historique|mentions-legales|notifications|profil|regles-du-jeu|statistiques)\/?)?$/;
const checkpoint = '/retour-kikalmo/';
const lifetime = 30_000;
const utf8 = new TextEncoder();

function redirect(location: string) {
  return new Response(null, {status: 307, headers: {
    Location: location,
    'Cache-Control': 'private, no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow',
    Vary: 'Cookie',
  }});
}

async function activeAccount(db: D1Database, token: string, now: number) {
  // A second session can be on another device. Only the destination's own
  // first-party cookie can confirm that this browser has the same account.
  return db.prepare(
    'SELECT a.key_hash FROM account_sessions s JOIN player_accounts a ON a.player=s.player '+
    'WHERE s.token=? AND s.expires_at>? AND EXISTS ('+
    'SELECT 1 FROM account_sessions other WHERE other.player=s.player AND other.token<>s.token AND other.expires_at>?)'
  ).bind(token, now, now).first<{key_hash:string}>();
}

// A randomized, short-lived comparison only. The checkpoint never opens a
// session, returns a player identifier, or grants access to the profile.
function comparisonKey(hash: string) {
  return crypto.subtle.importKey('raw', utf8.encode(hash), {name:'HMAC', hash:'SHA-256'}, false, ['sign','verify']);
}
const message = (nonce: string, path: string) => utf8.encode('kikalmo/return/v1\n'+nonce+'\n'+path);

export async function profileRedirect(request: Request, db: D1Database | undefined, now=Date.now()):Promise<Response|null> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  const dest = request.headers.get('sec-fetch-dest');
  if ((dest && dest !== 'document') || request.headers.has('RSC') || request.headers.has('Next-Router-Prefetch')) return null;
  const url = new URL(request.url);
  const token = sessionToken(request);
  if (url.origin === LEGACY_ORIGIN) {
    if (!playerPage.test(url.pathname) || legacyReturnPath(url)) return null;
    const path = url.pathname + url.search;
    // Send first visits straight to .fr, before the old app creates a guest.
    // An older recovery cookie can outlive the player session.
    if (!token) {
      if (/(?:^|;\s*)kk_(?:account_key|stats|guest|maille_edit)=[^;]+/.test(request.headers.get('cookie') || '')) return null;
      return redirect(CURRENT_ORIGIN + path);
    }
    if (!db) return null;
    try {
      const account = await activeAccount(db, token, now);
      if (!account) return null;
      const nonce = now + '.' + crypto.randomUUID();
      const signature = await crypto.subtle.sign('HMAC', await comparisonKey(account.key_hash), message(nonce, path));
      const tag = Array.from(new Uint8Array(signature), byte=>byte.toString(16).padStart(2,'0')).join('');
      return redirect(CURRENT_ORIGIN + checkpoint + nonce + '.' + tag + path);
    } catch {
      return null; // An unavailable check must not block access to the old site.
    }
  }
  if (url.origin !== CURRENT_ORIGIN || !url.pathname.startsWith(checkpoint)) return null;
  const match = url.pathname.slice(checkpoint.length).match(/^((\d{13})\.[a-f0-9-]{36})\.([a-f0-9]{64})(\/.*)$/);
  if (!match || !playerPage.test(match[4])) return null;
  const [,nonce,issued,tag,pathname] = match;
  const path = pathname + url.search;
  const age = now - Number(issued);
  if (db && token && age >= -5000 && age < lifetime) {
    try {
      const account = await activeAccount(db, token, now);
      const signature = Uint8Array.from(tag.match(/../g)!, pair=>parseInt(pair,16));
      if (account && await crypto.subtle.verify('HMAC', await comparisonKey(account.key_hash), signature, message(nonce,path))) {
        return redirect(CURRENT_ORIGIN + path);
      }
    } catch {
      // Fall through to the original page when the destination cannot confirm.
    }
  }
  return redirect(LEGACY_ORIGIN + path + (url.search ? '&' : '?') + LEGACY_RETURN);
}
