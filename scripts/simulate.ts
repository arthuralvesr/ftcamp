import {createRound,finishMatch,progressTournament,startMatch} from '../src/lib/engine';
import {scheduleMatches,getScheduleConflicts} from '../src/lib/scheduler';
import type {TournamentState} from '../src/lib/types';
import {strict as assert} from 'node:assert';
function state(n:number):TournamentState {const c=crypto.randomUUID();return {id:crypto.randomUUID(),settings:{name:'Teste',date:'2026-12-14',startTime:'08:00',matchMinutes:30,restMinutes:10},categories:[{id:c,name:'A',color:'#000'}],players:Array.from({length:n*2},(_,i)=>({id:`p${i}`,name:`P${i}`})),teams:Array.from({length:n},(_,i)=>({id:`t${i}`,categoryId:c,playerIds:[`p${i*2}`,`p${i*2+1}`],seed:i+1,byeCount:0,eliminated:false})),courts:[1,2,3].map(i=>({id:`c${i}`,name:`Quadra ${i}`,priority:i===3?'repechage':'main'})),rounds:[],matches:[]};}
for(const n of [24,10,23]) {let s=state(n),c=s.categories[0].id;s=createRound(s,c);let steps=0,blocked=0,clock=Date.parse("2030-01-01T08:00:00Z");
 while(steps++<100){s=scheduleMatches(s,new Date(clock).toISOString()); for(const m of s.matches.filter(m=>m.status==='scheduled'))assert.deepEqual(getScheduleConflicts(s,m.id,m.courtId!,m.scheduledAt!,new Date(clock).toISOString()),[]);
  const pending=s.matches.find(m=>m.status==='scheduled'||m.status==='pending'); if(pending){assert.ok(Date.parse(pending.scheduledAt!)>=clock); clock=Date.parse(pending.scheduledAt!); s=startMatch(s,pending.id); s.matches.find(m=>m.id===pending.id)!.startedAt=new Date(clock).toISOString(); clock+=30*60000; s=finishMatch(s,pending.id,6,2); s.matches.find(m=>m.id===pending.id)!.endedAt=new Date(clock).toISOString(); continue;}
  const round=s.rounds.at(-1)!; if(round.status==='blocked'){blocked++;const remaining=s.teams.filter(t=>!t.eliminated);assert.equal(remaining.length,5);remaining[4].eliminated=true;s=progressTournament(s,c);continue;}
  if(round.kind==='final'&&round.status==='completed')break;s=progressTournament(s,c);
 }
 assert.ok(steps<100);assert.equal(s.rounds.at(-1)?.status,'completed'); if(n===23)assert.ok(s.matches.some(m=>m.status==='bye'));
 console.log(`${n} duplas: ${s.matches.length} partidas, ${blocked} decisão manual, final concluída`);
}
let s=state(10);s=createRound(s,s.categories[0].id);let m=s.matches[0];assert.throws(()=>finishMatch(s,m.id,2,2));s=finishMatch(s,m.id,0,0,'wo',m.teamAId);assert.equal(s.teams.find(t=>t.id===m.teamBId)?.eliminated,true);console.log('Empate rejeitado e WO elimina dupla.');

// Two categories share a player. A live match continues to occupy its court and
// player after its estimated end; completed matches impose individual rest.
let cross=state(4), cat2=crypto.randomUUID();
cross.categories.push({id:cat2,name:'B',color:'#fff'});
cross.teams.push(...Array.from({length:4},(_,i)=>({id:`b${i}`,categoryId:cat2,playerIds:[i===0?'p0':`bp${i}`,`bq${i}`] as [string,string],seed:i+1,byeCount:0,eliminated:false})));
cross=createRound(cross,cross.categories[0].id); cross=createRound(cross,cat2);
const a=cross.matches.find(x=>x.teamAId==='t0'||x.teamBId==='t0')!, b=cross.matches.find(x=>x.teamAId==='b0'||x.teamBId==='b0')!;
const now=Date.now(), iso=(n:number)=>new Date(n).toISOString();
a.courtId='c1';a.scheduledAt=iso(now-120*60000);a.status='live';a.startedAt=iso(now-120*60000);
b.courtId='c2';b.status='scheduled';b.scheduledAt=iso(now);
assert.throws(()=>startMatch(cross,b.id),/Jogador/);
const another=cross.matches.find(x=>x.id!==a.id&&x.id!==b.id)!;another.courtId='c1';another.status='scheduled';another.scheduledAt=iso(now);assert.throws(()=>startMatch(cross,another.id),/Quadra/);
assert.ok(getScheduleConflicts(cross,b.id,'c2',iso(now+20*60000),iso(now)).length);
let planned=scheduleMatches(cross,iso(now)); let bp=planned.matches.find(x=>x.id===b.id)!; assert.ok(Date.parse(bp.scheduledAt!)>=now+40*60000);
const held=planned.matches.find(x=>x.id===another.id)!; held.confirmed=true;const heldAt=held.scheduledAt;planned=scheduleMatches(planned,iso(now+60000)); assert.equal(planned.matches.find(x=>x.id===held.id)!.scheduledAt,heldAt);
let completed=structuredClone(cross);const live=completed.matches.find(x=>x.id===a.id)!;live.status='completed';live.endedAt=iso(now);assert.ok(getScheduleConflicts(completed,b.id,'c2',iso(now+9*60000),iso(now)).length);assert.deepEqual(getScheduleConflicts(completed,b.id,'c2',iso(now+10*60000),iso(now)),[]);
let semi=state(4);semi=createRound(semi,semi.categories[0].id);for(const game of semi.matches)semi=finishMatch(semi,game.id,6,1);semi=progressTournament(semi,semi.categories[0].id);assert.ok(!semi.matches.some(x=>x.kind==='repechage'));assert.equal(semi.matches.filter(x=>x.kind==='final').length,1);
let odd=state(7);odd.teams[0].byeCount=4;odd=createRound(odd,odd.categories[0].id,'t0');assert.equal(odd.matches.find(x=>x.status==='bye')?.teamAId,'t0');
let wd=state(4);wd=createRound(wd,wd.categories[0].id);const w=wd.matches[0];assert.throws(()=>finishMatch(wd,w.id,1.5,0));wd=finishMatch(wd,w.id,0,0,'withdrawal',w.teamAId);assert.equal(wd.teams.find(t=>t.id===w.teamBId)?.eliminated,true);
console.log('Conflitos entre categorias, atraso, descanso, partidas confirmadas, semifinal, BYE manual e desist?ncia verificados.');
