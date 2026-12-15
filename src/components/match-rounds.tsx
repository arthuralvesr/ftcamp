"use client";
import { MatchEditor } from './match-editor';
import type { Match, TournamentState } from '@/lib/types';

export function MatchRounds({state,categoryId,act}:{state:TournamentState;categoryId:string;act:(fn:()=>TournamentState,quiet?:boolean)=>Promise<boolean>}) {
 const rounds=state.rounds.filter(r=>r.categoryId===categoryId).sort((a,b)=>a.number-b.number);
 const render=(games:Match[])=> <div className="match-editors">{[...games].sort((a,b)=>Number(['completed','bye'].includes(a.status))-Number(['completed','bye'].includes(b.status))).map(m=><MatchEditor key={m.id} state={state} match={m} act={act}/>)}</div>;
 if(!rounds.length)return <div className="card empty section">Nenhuma partida gerada. Abra “Preparar rodadas e confrontos” para começar.</div>;
 return <div className="match-round-groups">{rounds.map(round=>{
  const games=state.matches.filter(m=>m.roundId===round.id),main=games.filter(m=>m.kind!=='repechage'),rep=games.filter(m=>m.kind==='repechage');
  const completed=games.filter(m=>['completed','bye'].includes(m.status)).length;
  return <details key={round.id} className="round-group" open={round.status!=='completed'}><summary><span><strong>Rodada {round.number}{round.kind==='semifinal'?' · Semifinais':round.kind==='final'?' · Final e terceiro lugar':''}</strong><small>{round.kind==='qualifying'?'Chave principal + repescagem da mesma fase':'Sem repescagem'}</small></span><span className="badge">{completed}/{games.length} encerradas</span><span className="round-chevron">⌄</span></summary><div className="round-group-content">{main.length>0&&<section className="round-phase"><h3>{round.kind==='qualifying'?'Chave principal':round.kind==='semifinal'?'Semifinais':'Disputas de pódio'}</h3>{render(main)}</section>}{round.kind==='qualifying'&&<section className="round-phase round-phase-repechage"><h3>Repescagem · Rodada {round.number}</h3>{rep.length?render(rep):<p className="muted">A repescagem desta rodada será definida ao concluir os jogos da chave principal.</p>}</section>}{round.status==='blocked'&&<p className="muted">{round.message}</p>}</div></details>
 })}</div>;
}
