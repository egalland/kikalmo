
'use client';
import {useSyncExternalStore} from 'react';
const query='(max-width: 900px)';
const subscribe=(f:()=>void)=>{const media=window.matchMedia(query);media.addEventListener('change',f);return()=>media.removeEventListener('change',f);};
const snapshot=()=>window.matchMedia(query).matches;
// Native input on every phone, including browsers with an old saved site-keyboard preference.
export default function useSiteKeyboard(_enabled:boolean){
 const mobile=useSyncExternalStore(subscribe,snapshot,()=>false);
 return {mobile,custom:false,setNative:(_value:boolean)=>{}};
}
