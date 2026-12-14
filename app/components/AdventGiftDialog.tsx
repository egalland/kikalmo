'use client';
import {X} from 'lucide-react';
import {useEffect,useRef,type ReactNode} from 'react';
export default function AdventGiftDialog({children,onClose,locked=false}:{children:ReactNode;onClose:()=>void;locked?:boolean}){
 const ref=useRef<HTMLDialogElement>(null),current=useRef({onClose,locked});current.current={onClose,locked};
 useEffect(()=>{const d=ref.current;if(d&&!d.open)d.showModal();return()=>{d?.close();};},[]);
 return <dialog className="advent-gift-dialog" ref={ref} aria-label="Le cadeau de Noël" onCancel={e=>{e.preventDefault();if(!current.current.locked)current.current.onClose();}} onClick={e=>{if(e.target===e.currentTarget&&!locked)onClose();}}><button type="button" className="advent-dialog-close" aria-label="Fermer le cadeau" disabled={locked} onClick={onClose}><X size={20} aria-hidden="true"/></button>{children}</dialog>;
}
