"use client";
import { Activity, CalendarClock, History } from 'lucide-react';
import { MatchEditor } from './match-editor';
import { matchQueues } from '@/lib/match-order';
import type { Match, TournamentState } from '@/lib/types';

export function MatchRounds({state,categoryId,act}:{state:TournamentState;categoryId:string;act:(fn:()=>TournamentState,quiet?:boolean)=>Promise<boolean>}) {
 const games=state.matches.filter(m=>m.categoryId===categoryId),queue=matchQueues(games);
 const upcomingRounds=[...new Set(queue.upcoming.map(m=>m.roundId))];
 const render=(matches:Match[])=><div className="match-editors">{matches.map(m=><MatchEditor key={m.id} state={state} match={m} act={act}/>)}</div>;
 if(!games.length)return <div className="card empty section">Nenhuma partida gerada. Abra “Preparar rodadas e confrontos” para começar.</div>;
 return <div className="match-queue"><section className="queue-section"><div className="queue-heading"><Activity size={20}/><h2>Em andamento</h2><span>{queue.live.length}</span></div>{queue.live.length?render(queue.live):<p className="queue-empty">Nenhuma partida em andamento.</p>}</section><section className="queue-section"><div className="queue-heading"><CalendarClock size={20}/><h2>Próximos jogos</h2><span>{queue.upcoming.length}</span></div><p className="muted">Jogos da principal e da repescagem juntos, em ordem de horário dentro de cada rodada.</p>{queue.upcoming.length?upcomingRounds.map(id=>{const round=state.rounds.find(r=>r.id===id);return <section className="upcoming-round" key={id}><h3>Rodada {round?.number}{round?.kind==='semifinal'?' · Semifinais':round?.kind==='final'?' · Final e terceiro lugar':''}</h3>{render(queue.upcoming.filter(m=>m.roundId===id))}</section>}):<p className="queue-empty">Nenhum jogo aguardando início.</p>}</section>{queue.completed.length>0&&<details className="round-group completed-matches"><summary><History size={18}/><strong>Resultados anteriores</strong><span className="badge">{queue.completed.length} jogos</span></summary><div className="round-group-content">{render(queue.completed)}</div></details>}</div>;
}
