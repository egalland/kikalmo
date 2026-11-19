import {cleanAvatar, SHOP_SLOTS, type Avatar} from './profile';

export const MAX_OUTFITS = 12;
export const OUTFIT_NAME_LENGTH = 32;
export const GUEST_OUTFITS_PREFIX = 'kikalmo-guest-outfits-';

export type FavoriteOutfit = {id: string; name: string; avatar: Avatar};

export function validOutfitId(id: unknown): id is string {
 return typeof id === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id);
}

export function parseOutfit(value: unknown): FavoriteOutfit | null {
 if (!value || typeof value !== 'object') return null;
 const {id, name, avatar} = value as Partial<FavoriteOutfit>;
 if (!validOutfitId(id) || typeof name !== 'string' || !name.trim() || name.trim().length > OUTFIT_NAME_LENGTH) return null;
 if (!avatar || typeof avatar !== 'object' || Array.isArray(avatar)) return null;
 return {id, name: name.trim(), avatar: cleanAvatar(avatar)};
}

export function outfitOwned(avatar: Avatar, owned: readonly number[] | undefined) {
 return SHOP_SLOTS.every(slot => avatar[slot] === undefined || owned?.includes(avatar[slot]!));
}

export function guestOutfits(storage: Storage, key: string): FavoriteOutfit[] {
 const data: unknown = JSON.parse(storage.getItem(key) || '[]');
 if (!Array.isArray(data)) throw Error('Les tenues de ce navigateur sont illisibles.');
 return data.map(parseOutfit).filter((outfit): outfit is FavoriteOutfit => !!outfit).slice(0, MAX_OUTFITS);
}
