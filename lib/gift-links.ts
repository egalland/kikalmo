export function isShareableGiftCode(code: string) {
 return /^[A-Z0-9-]{6,40}$/.test(code);
}

export function giftCodeFromHash(hash: string) {
 const code=new URLSearchParams(hash.slice(1)).get('code')?.trim().toUpperCase()??'';
 return isShareableGiftCode(code)?code:'';
}

export function isGiftReference(value: unknown): value is string {
 return typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function giftPath(code: string, page: '/cadeau'|'/compte'='/cadeau', card?: string) {
 return page+(isGiftReference(card)?'?'+new URLSearchParams({carte:card}):'')+'#'+new URLSearchParams({code});
}
