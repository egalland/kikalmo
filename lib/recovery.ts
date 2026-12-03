const utf8 = new TextEncoder();
async function vaultKey(secret: string) {
  if (!secret) throw Error('Coffre indisponible');
  const material = await crypto.subtle.digest('SHA-256', utf8.encode('kikalmo/account-recovery/v1\0' + secret));
  return crypto.subtle.importKey('raw', material, 'AES-GCM', false, ['encrypt','decrypt']);
}
export async function seal(key: string, hash: string, secret: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf8.encode(hash)},await vaultKey(secret),utf8.encode(key));
  return btoa(String.fromCharCode(...iv,...new Uint8Array(data)));
}
export async function unseal(value: string, hash: string, secret: string) {
  const data = Uint8Array.from(atob(value), c=>c.charCodeAt(0));
  const clear = await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12),additionalData:utf8.encode(hash)},await vaultKey(secret),data.slice(12));
  return new TextDecoder().decode(clear);
}
export const makeKey=()=>'KK1_'+btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');

type RecoverySecrets = {
  KIKALMO_RECOVERY_SECRET?: string;
  KIKALMO_ADMIN_SESSION_SECRET?: string;
};

export function sealRecovery(key: string, hash: string, secrets: RecoverySecrets) {
  if (!secrets.KIKALMO_RECOVERY_SECRET) throw Error('Coffre indisponible');
  return seal(key, hash, secrets.KIKALMO_RECOVERY_SECRET).then(value => 'v2:' + value);
}

export function openRecovery(value: string, hash: string, secrets: RecoverySecrets) {
  if (value.startsWith('v2:')) return unseal(value.slice(3), hash, secrets.KIKALMO_RECOVERY_SECRET ?? '');
  return unseal(value, hash, secrets.KIKALMO_ADMIN_SESSION_SECRET ?? '');
}
