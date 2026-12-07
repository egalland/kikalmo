export function isShareableGiftCode(code: string) {
 return /^[A-Z0-9-]{6,40}$/.test(code);
}

export function giftCodeFromHash(hash: string) {
 const code=new URLSearchParams(hash.slice(1)).get('code')?.trim().toUpperCase()??'';
 return isShareableGiftCode(code)?code:'';
}

export function giftPath(code: string, page: '/cadeau'|'/compte'='/cadeau') {
 return page+'#'+new URLSearchParams({code});
}
