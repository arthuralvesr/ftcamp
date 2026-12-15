import { strict as assert } from 'node:assert'
import { createRound,finishMatch,progressTournament } from '../src/lib/engine'
import { scheduleMatches } from '../src/lib/scheduler'
import type { TournamentState } from '../src/lib/types'
function fixture():TournamentState {return {id:'t',settings:{name:'Copa',date:'2026-12-19',startTime:'09:00',matchMinutes:20,restMinutes:20},categories:[{id:'cat',name:'Masculino',color:'#000'}],players:Array.from({length:16},(_,i)=>({id:`p${i}`,name:`Jogador ${i}`})),teams:Array.from({length:8},(_,i)=>({id:`t${i}`,categoryId:'cat',playerIds:[`p${i*2}`,`p${i*2+1}`],seed:null,byeCount:0,eliminated:false})),courts:[{id:'c1',name:'Quadra 1',priority:'main'},{id:'c2',name:'Quadra 2',priority:'main'},{id:'c3',name:'Quadra 3',priority:'repechage'}],rounds:[],matches:[]}}
let s=createRound(fixture(),'cat');s=scheduleMatches(s,'2026-12-19T09:00:00');assert.ok(s.matches.every(m=>m.courtId==='c1'||m.courtId==='c2'),'Principal nunca ocupa quadra 3 automaticamente')
const first=s.matches[0];s=finishMatch(s,first.id,0,0,'winner',first.teamAId);assert.equal(s.matches[0].winnerId,first.teamAId);assert.equal(s.matches[0].scoreA,0);assert.equal(s.teams.find(t=>t.id===first.teamBId)!.eliminated,false,'Vitória direta mantém perdedora para repescagem');
for(const m of s.matches.filter(m=>m.status!=='completed'))s=finishMatch(s,m.id,6,3)
s=progressTournament(s,'cat');s=scheduleMatches(s,'2026-12-19T09:00:00');
const repGames=s.matches.filter(m=>m.kind==='repechage');
assert.equal(repGames[0].courtId,'c3','Repescagem prefere quadra 3 quando o horário é igual');
assert.ok(repGames.some(m=>m.courtId==='c1'||m.courtId==='c2'),'Repescagem aproveita quadras 1/2 disponíveis');
assert.equal(repGames[0].scheduledAt,repGames[1].scheduledAt,'Não deixa a segunda repescagem esperando a quadra 3 se outra está livre');
assert.ok(repGames.every(m=>m.roundId===first.roundId),'Principal e repescagem pertencem à mesma rodada');
const rep=s.matches.find(m=>m.kind==='repechage')!;s=finishMatch(s,rep.id,0,0,'withdrawal',rep.teamAId);assert.equal(s.teams.find(t=>t.id===rep.teamBId)!.eliminated,true)
let manual=createRound(fixture(),'cat');manual.matches[0]={...manual.matches[0],courtId:'c3',scheduledAt:'2026-12-19T12:00:00',confirmed:true,status:'scheduled'};manual=scheduleMatches(manual,'2026-12-19T09:00:00');assert.equal(manual.matches[0].courtId,'c3','Troca manual é preservada')
console.log('Vitória sem placar, rodada com repescagem, preferência da quadra 3 e uso automático das quadras 1/2: OK')
