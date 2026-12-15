"use client";
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function ConfirmationDialog({title,busy,children,onClose}:{title:string;busy:boolean;children:ReactNode;onClose:()=>void}) {
 const ref=useRef<HTMLDialogElement>(null),titleId=useId();
 const close=useRef(onClose);close.current=onClose;
 useEffect(()=>{const dialog=ref.current;if(!dialog)return;dialog.showModal();const overflow=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{dialog.close();document.body.style.overflow=overflow}},[]);
 return <dialog ref={ref} className="confirmation-dialog" aria-labelledby={titleId} aria-busy={busy} onCancel={e=>{e.preventDefault();if(!busy)close.current()}} onClick={e=>{if(e.target===e.currentTarget&&!busy)close.current()}}><div className="dialog-content"><div className="dialog-heading"><h2 id={titleId}>{title}</h2><button type="button" className="dialog-close" aria-label="Fechar confirmação" disabled={busy} onClick={onClose}><X size={19}/></button></div>{children}</div></dialog>
}
