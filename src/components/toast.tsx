"use client";
import { useEffect,useState,useRef } from 'react';
import { CheckCircle2, CircleAlert, X } from 'lucide-react';
export function Toast({message,error=false,onClose}:{message:string;error?:boolean;onClose:()=>void}) {
 const [visible,setVisible]=useState(false);
 const close=useRef(onClose);close.current=onClose;
 useEffect(()=>{if(!message)return;setVisible(true);const timer=setTimeout(()=>{setVisible(false);close.current()},6000);return()=>clearTimeout(timer)},[message]);
 if(!message||!visible)return null;
 return <div className={`floating-toast ${error?'toast-error':''}`} role={error?'alert':'status'}>{error?<CircleAlert size={21}/>:<CheckCircle2 size={21}/>}<span>{message}</span><button aria-label="Fechar notificação" onClick={()=>{setVisible(false);onClose()}}><X size={18}/></button></div>
}
