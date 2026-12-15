"use client";
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Minus, Plus, Scan } from 'lucide-react';

const limit=(value:number)=>Math.max(.04,Math.min(2,value));
export function BracketViewport({width,height,resetKey,children}:{width:number;height:number;resetKey:string;children:ReactNode}) {
 const viewport=useRef<HTMLDivElement>(null);
 const [available,setAvailable]=useState(0),[manualZoom,setManualZoom]=useState<number|null>(null);
 const fit=Math.min(1,Math.max(.04,(available||width)/width)),zoom=manualZoom??fit;
 const currentZoom=useRef(zoom);currentZoom.current=zoom;
 useEffect(()=>{setManualZoom(null);if(viewport.current)viewport.current.scrollLeft=0},[resetKey]);
 useEffect(()=>{const el=viewport.current;if(!el)return;const observer=new ResizeObserver(entries=>setAvailable(entries[0].contentRect.width));observer.observe(el);setAvailable(el.clientWidth);return()=>observer.disconnect()},[]);
 useEffect(()=>{
  const el=viewport.current;if(!el)return;
  let pinch:{distance:number;zoom:number}|null=null;
  const distance=(touches:TouchList)=>Math.hypot(touches[0].clientX-touches[1].clientX,touches[0].clientY-touches[1].clientY);
  const start=(event:TouchEvent)=>{if(event.touches.length===2){event.preventDefault();pinch={distance:distance(event.touches),zoom:currentZoom.current}}};
  const move=(event:TouchEvent)=>{if(event.touches.length===2&&pinch){event.preventDefault();setManualZoom(limit(pinch.zoom*distance(event.touches)/Math.max(1,pinch.distance)))}};
  const end=()=>{pinch=null};
  const wheel=(event:WheelEvent)=>{if(event.ctrlKey||event.metaKey){event.preventDefault();setManualZoom(limit(currentZoom.current*Math.exp(-event.deltaY*.008)))}};
  el.addEventListener('touchstart',start,{passive:false});el.addEventListener('touchmove',move,{passive:false});el.addEventListener('touchend',end);el.addEventListener('touchcancel',end);el.addEventListener('wheel',wheel,{passive:false});
  return()=>{el.removeEventListener('touchstart',start);el.removeEventListener('touchmove',move);el.removeEventListener('touchend',end);el.removeEventListener('touchcancel',end);el.removeEventListener('wheel',wheel)};
 },[]);
 const adjust=(factor:number)=>setManualZoom(limit(currentZoom.current*factor));
 const adjustToScreen=()=>{setManualZoom(null);if(viewport.current)viewport.current.scrollLeft=0};
 return <div className="bracket-workspace"><div className="bracket-zoom-toolbar" role="group" aria-label="Zoom do chaveamento"><button type="button" aria-label="Diminuir zoom" title="Diminuir zoom" disabled={zoom<=.04} onClick={()=>adjust(1/1.25)}><Minus size={18}/></button><button type="button" className="zoom-value" aria-label="Restaurar tamanho real" title="Tamanho real" onClick={()=>setManualZoom(1)}>{Math.round(zoom*100)}%</button><button type="button" aria-label="Aumentar zoom" title="Aumentar zoom" disabled={zoom>=2} onClick={()=>adjust(1.25)}><Plus size={18}/></button><span className="zoom-divider"/><button type="button" className="zoom-fit" onClick={adjustToScreen}><Scan size={17}/><span>Ajustar</span></button></div><div ref={viewport} className="bracket-viewport" tabIndex={0} role="region" aria-label="Chaveamento com zoom ajustável" onKeyDown={event=>{if(event.key==='+'||event.key==='='){event.preventDefault();adjust(1.25)}else if(event.key==='-'){event.preventDefault();adjust(1/1.25)}else if(event.key==='0'){event.preventDefault();adjustToScreen()}}}><div className="bracket-scale-space" style={{width:Math.ceil(width*zoom),height:Math.ceil(height*zoom)}}><div className="bracket-scale-transform" style={{width,height,transform:`scale(${zoom})`}}>{children}</div></div></div></div>
}
