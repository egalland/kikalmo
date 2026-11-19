'use client';
import {useId,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
const COLORS=[['#b93f49','#f5ddac'],['#387a68','#edd2a0'],['#547ca1','#f3e0bd'],['#9c6792','#f2dba8'],['#ce8746','#faf0ce'],['#71894c','#f3cfbd'],['#7b638f','#e7dcc3'],['#bc6654','#e7d8a7']];
export const GIFT_REVEAL_MS=4800;
/** A stitched, dimensional parcel; origin is the actual opened door in viewport coordinates. */
export default function WoolGiftReveal({day,x,y}:{day:number;x:number;y:number}){
 const id=useId().replace(/:/g,''),[body,ribbon]=COLORS[(day-1)%COLORS.length];
 const style={'--gift-x':`${x-innerWidth/2}px`,'--gift-y':`${y-innerHeight/2}px`,'--gift-color':body} as CSSProperties;
 return createPortal(<div className="wool-gift-flight" style={style} aria-hidden="true"><div className="wool-gift-halo"/><div className="wool-gift-object"><svg viewBox="0 0 260 280" className="wool-gift-svg"><defs>
 <pattern id={id+'knit'} width="10" height="12" patternUnits="userSpaceOnUse"><path d="M5 11C0 9 0 3 1 1C4 2 5 6 5 11ZM5 11C10 9 10 3 9 1C6 2 5 6 5 11Z" fill="none" stroke="#fff6dd" strokeOpacity=".32" strokeWidth="1.8"/><path d="M5 0V12" stroke="#342017" strokeOpacity=".15" strokeWidth="1"/></pattern>
 <filter id={id+'felt'} x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".12" numOctaves="3" seed={day} result="fibers"/><feDisplacementMap in="SourceGraphic" in2="fibers" scale=".9" xChannelSelector="R" yChannelSelector="G"/></filter>
 <linearGradient id={id+'shade'} x2="1" y2="1"><stop stopColor="#fff5d5" stopOpacity=".18"/><stop offset="1" stopColor="#351a18" stopOpacity=".32"/></linearGradient></defs>
 <ellipse cx="130" cy="258" rx="87" ry="10" fill="#271916" opacity=".17"/>
 <g className="wool-gift-treasure"><path d="m130 85 12 26 29 4-21 21 5 29-25-14-26 14 5-29-21-21 29-4Z" fill="#f2c971" stroke="#fff1ba" strokeWidth="4"/><path d="m130 85 12 26 29 4-21 21 5 29-25-14-26 14 5-29-21-21 29-4Z" fill={'url(#'+id+'knit)'}/></g>
 <g className="wool-gift-box" filter={'url(#'+id+'felt)'}><path d="M40 138 130 118 220 138 220 233Q220 246 207 248L132 264 50 246Q40 243 40 232Z" fill={body}/><path d="M132 159 220 138V233Q220 246 207 248L132 264Z" fill="#211821" opacity=".22"/><path d="M40 138 132 159 220 138V233Q220 246 207 248L132 264 50 246Q40 243 40 232Z" fill={'url(#'+id+'knit)'}/><path d="m81 147 21 5v105l-21-5Zm82 5 22-5v106l-22 5Z" fill={ribbon}/><path d="M40 138 132 159 220 138V233Q220 246 207 248L132 264 50 246Q40 243 40 232Z" fill={'url(#'+id+'shade)'}/></g>
 <g className="wool-gift-lid" filter={'url(#'+id+'felt)'}><path d="M33 120 128 98 227 119V146L132 169 33 146Z" fill={body}/><path d="m33 120 99 23 95-24-99-21Z" fill={ribbon} opacity=".24"/><path d="m132 143 95-24v27l-95 23Z" fill="#24191c" opacity=".2"/><path d="M33 120 128 98 227 119V146L132 169 33 146Z" fill={'url(#'+id+'knit)'}/><path d="m79 109 22-5 99 22-22 6ZM81 131l22 5v26l-22-5Zm82 4 22-5v26l-22 5Z" fill={ribbon}/><path d="M130 112C105 112 65 96 76 79C90 60 119 87 130 112ZM130 112C154 109 189 86 174 74C157 62 136 89 130 112Z" fill="none" stroke="#38231e" strokeOpacity=".25" strokeWidth="15"/><path d="M130 108C105 108 65 92 76 75C90 56 119 83 130 108ZM130 108C154 105 189 82 174 70C157 58 136 85 130 108Z" fill="none" stroke={ribbon} strokeWidth="13" strokeLinecap="round"/><path d="M130 106Q111 119 106 135M130 106Q143 120 160 124" fill="none" stroke={ribbon} strokeWidth="12" strokeLinecap="round"/><circle cx="130" cy="106" r="10" fill={ribbon}/></g>
 </svg></div><p className="wool-gift-caption">Une surprise tout en laine…<small>{day} décembre</small></p></div>,document.body);
}
