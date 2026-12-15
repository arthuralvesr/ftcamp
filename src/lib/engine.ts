import type { TournamentState, Match, Round, Team } from './types';
import { orderedQualifiers } from './projections';
const id = () => crypto.randomUUID();
const copy = (s:TournamentState):TournamentState => structuredClone(s);
const done = (m:Match) => m.status === 'completed' || m.status === 'bye';
function match(r:Round, a:string, b:string|null, kind:Match['kind']):Match {
 return {id:id(),categoryId:r.categoryId,roundId:r.id,roundNumber:r.number,kind,teamAId:a,teamBId:b,status:b?'pending':'bye',scoreA:0,scoreB:0,winnerId:b?null:a,courtId:null,scheduledAt:null,confirmed:false,startedAt:null,endedAt:b?null:new Date().toISOString(),finishReason:null};
}
function pairs(s:TournamentState,r:Round,teams:Team[],kind:Match['kind'],manual?:string,ordered=false) {
 const shuffle = <T,>(items:T[]):T[] => { const result=[...items]; for(let i=result.length-1;i>0;i--){ const values=new Uint32Array(1); const limit=Math.floor(0x100000000/(i+1))*(i+1); do {crypto.getRandomValues(values);} while(values[0]>=limit); const j=values[0]%(i+1); [result[i],result[j]]=[result[j],result[i]]; } return result; };
 // Keep stronger seeds in opposite halves while drawing the remaining positions.
 const ranked=teams.filter(t=>t.seed!==null).sort((a,b)=>a.seed!-b.seed!);
 const split=Math.ceil(teams.length/2), protectedSeeds=ranked.slice(0,Math.min(split,ranked.length));
 const pool=ordered?[...teams]:[...shuffle(protectedSeeds),...shuffle(teams.filter(t=>!protectedSeeds.includes(t)))];
 if(pool.length%2){
  const minBye=Math.min(...pool.map(t=>t.byeCount));
  const eligible=pool.filter(t=>t.byeCount===minBye);
  const chosen=manual ? pool.find(t=>t.id===manual) : shuffle(eligible)[0];
  if(!chosen) throw new Error('Dupla escolhida para BYE não está disponível.');
  chosen.byeCount++; pool.splice(pool.indexOf(chosen),1); s.matches.push(match(r,chosen.id,null,kind));
 }
 while(pool.length) s.matches.push(match(r,pool.shift()!.id,(ordered?pool.shift():pool.pop())!.id,kind));
}
export function createRound(state:TournamentState,categoryId:string,manualByeTeamId?:string):TournamentState {
 const s=copy(state); const active=s.teams.filter(t=>t.categoryId===categoryId&&!t.eliminated);
 const previous=s.rounds.filter(r=>r.categoryId===categoryId).sort((a,b)=>b.number-a.number)[0];
 if(previous?.kind==='final' && previous.status==='completed') throw new Error('Campeonato encerrado nesta categoria.');
 if(previous && previous.status!=='completed' && previous.status!=='blocked') throw new Error('Conclua a rodada atual.');
 if(previous?.status==='blocked' && ![2,4].includes(active.length)) return s;
 if(active.length<2) return s;
 if(previous?.status==='blocked') s.rounds.splice(s.rounds.indexOf(previous),1);
 const number=(previous?.status==='blocked'?previous.number:(previous?.number??0)+1);
 const r:Round={id:id(),categoryId,number,kind:active.length<=2?'final':active.length===4?'semifinal':'qualifying',status:[3,5].includes(active.length)?'blocked':'active'};
 if(active.length===3) r.message='Três duplas não reduzem com repescagem. Selecione duas finalistas manualmente.';
 if(active.length===5) r.message='A repescagem não reduziria as cinco duplas. Selecione manualmente quatro classificadas e avance.';
 s.rounds.push(r); if(r.status==='blocked') return s;
 const ordered=previous?.kind==='qualifying'&&previous.status==='completed';
 const qualifiers=ordered?orderedQualifiers(s,previous.id):active;
 pairs(s,r,qualifiers.length===active.length?qualifiers:active,r.kind==='qualifying'?'main':r.kind,manualByeTeamId,ordered); return s;
}
export function progressTournament(state:TournamentState,categoryId:string):TournamentState {
 let s=copy(state); const r=s.rounds.filter(x=>x.categoryId===categoryId).sort((a,b)=>b.number-a.number)[0];
 if(!r) return createRound(s,categoryId); if(r.status==='blocked') return createRound(s,categoryId);
 const games=s.matches.filter(m=>m.roundId===r.id); if(!games.length||games.some(m=>!done(m))) return s;
 if(r.kind==='qualifying') {
  const main=games.filter(m=>m.kind==='main'); const rep=games.filter(m=>m.kind==='repechage');
  if(!rep.length){
   const losers=main.filter(m=>m.teamBId && m.winnerId).map(m=>s.teams.find(t=>t.id===(m.winnerId===m.teamAId?m.teamBId:m.teamAId))!).filter(t=>t&&!t.eliminated);
   if(losers.length){pairs(s,r,losers,'repechage',undefined,true); return s;}
  }
  for(const m of s.matches.filter(m=>m.roundId===r.id&&m.kind==='repechage'&&m.teamBId)) {const loser=m.winnerId===m.teamAId?m.teamBId:m.teamAId; const t=s.teams.find(t=>t.id===loser); if(t)t.eliminated=true;}
 } else if(r.kind==='semifinal') {
  const semis=games.filter(m=>m.kind==='semifinal'); const winners=semis.map(m=>m.winnerId).filter((x):x is string=>!!x);
  const losers=semis.map(m=>m.winnerId===m.teamAId?m.teamBId:m.teamAId).filter((x):x is string=>!!x && !s.teams.find(t=>t.id===x)?.eliminated);
  r.status='completed'; const next:Round={id:id(),categoryId,number:r.number+1,kind:'final',status:'active'}; s.rounds.push(next);
  if(winners.length===2) s.matches.push(match(next,winners[0],winners[1],'final'));
  if(losers.length===2) s.matches.push(match(next,losers[0],losers[1],'third')); return s;
 } else {r.status='completed'; return s;}
 r.status='completed'; return createRound(s,categoryId);
}
export function startMatch(state:TournamentState,matchId:string):TournamentState {
 const s=copy(state),m=s.matches.find(x=>x.id===matchId);
 if(!m||!['pending','scheduled'].includes(m.status)||!m.teamBId) throw new Error('Partida não pode ser iniciada.');
 if(!m.courtId||!s.courts.some(c=>c.id===m.courtId)) throw new Error('Selecione uma quadra válida.');
 const players=(game:Match)=>new Set(s.teams.filter(t=>t.id===game.teamAId||t.id===game.teamBId).flatMap(t=>t.playerIds));
 const participants=players(m);
 for(const live of s.matches.filter(x=>x.status==='live')) {
  if(live.courtId===m.courtId) throw new Error('Quadra ocupada por partida em andamento.');
  if([...players(live)].some(p=>participants.has(p))) throw new Error('Jogador já está em partida em andamento.');
 }
 m.status='live';m.startedAt=new Date().toISOString();return s;
}
export function finishMatch(state:TournamentState,matchId:string,scoreA:number,scoreB:number,reason:Match['finishReason']='normal',winnerId?:string):TournamentState {
 const s=copy(state),m=s.matches.find(x=>x.id===matchId); if(!m||done(m)||!m.teamBId) throw new Error('Partida não pode ser encerrada.');
 if(!Number.isInteger(scoreA)||!Number.isInteger(scoreB)||scoreA<0||scoreB<0) throw new Error('Placar inválido.');
 if(reason==='normal'&&scoreA===scoreB) throw new Error('Partida empatada não pode ser encerrada.');
 const winner=reason==='normal'?(scoreA>scoreB?m.teamAId:m.teamBId):winnerId;
 if(!winner || ![m.teamAId,m.teamBId].includes(winner)) throw new Error('Informe a dupla vencedora.');
 Object.assign(m,{scoreA,scoreB,winnerId:winner,status:'completed',endedAt:new Date().toISOString(),finishReason:reason});
 if(reason==='wo'||reason==='withdrawal') {const loser=winner===m.teamAId?m.teamBId:m.teamAId; const t=s.teams.find(x=>x.id===loser); if(t)t.eliminated=true; s.matches=s.matches.filter(x=>x.id===m.id||done(x)||x.status==='live'||(x.teamAId!==loser&&x.teamBId!==loser));}
 return s;
}
