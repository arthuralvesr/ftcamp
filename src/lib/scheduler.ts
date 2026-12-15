import type { TournamentState, Match } from './types';
const occupied=(m:Match)=>['scheduled','live','completed'].includes(m.status)&&!!(m.scheduledAt||m.startedAt||m.endedAt);
const time=(m:Match,duration:number)=>m.startedAt?Date.parse(m.startedAt):m.status==='completed'&&m.endedAt?Date.parse(m.endedAt)-duration:Date.parse(m.scheduledAt!);
const players=(s:TournamentState,m:Match)=>new Set(s.teams.filter(t=>t.id===m.teamAId||t.id===m.teamBId).flatMap(t=>t.playerIds));
export function getScheduleConflicts(s:TournamentState,matchId:string,courtId:string,scheduledAt:string, now?:string):string[] {
 const m=s.matches.find(x=>x.id===matchId); if(!m)return ['Partida não encontrada.'];
 const start=Date.parse(scheduledAt), duration=s.settings.matchMinutes*60000, rest=s.settings.restMinutes*60000; if(!Number.isFinite(start))return ['Horário inválido.'];
 const reference=now ? Date.parse(now) : Date.now();
 const p=players(s,m), errors=new Set<string>();
 for(const other of s.matches){if(other.id===matchId||!occupied(other))continue; const a=time(other,duration), end=other.status==='live' ? Math.max(a+duration,reference+duration) : other.endedAt?Date.parse(other.endedAt):a+duration; if(!Number.isFinite(a))continue;
  if(other.courtId===courtId&&start<end&&start+duration>a)errors.add('Quadra ocupada.');
  if([...players(s,other)].some(x=>p.has(x))&&start<end+rest&&start+duration+rest>a)errors.add('Jogador ocupado ou sem descanso.');
 }
 return [...errors];
}
export function scheduleMatches(state:TournamentState,now?:string):TournamentState {
 const s=structuredClone(state); const candidates=s.matches.filter(m=>['pending','scheduled'].includes(m.status)&&m.teamBId&&!m.confirmed);
 for(const m of candidates){m.status='pending';m.courtId=null;m.scheduledAt=null;m.confirmed=false;}
 if(!s.courts.length)return s;
 const reference=now ? Date.parse(now) : Date.now(); const base=Math.max(Date.parse(`${s.settings.date}T${s.settings.startTime}`),reference); if(!Number.isFinite(base))throw new Error('Data ou horário inválido.');
 const last:Record<string,number>={};
 while(candidates.length){
  let best:{m:Match,courtId:string,at:number,score:number}|undefined;
  for(const m of candidates){
   const preferred=s.courts.filter(c=>c.priority==='main');
   const available=m.kind==='repechage'?s.courts:preferred.length?preferred:s.courts;
   for(const court of available){
    let at=base; let guard=0;
    while(getScheduleConflicts(s,m.id,court.id,new Date(at).toISOString(),new Date(reference).toISOString()).length&&guard++<20000)at+=60000;
    if(guard>=20000)continue;
    const score=at+(last[m.categoryId]??0)*1000+(m.kind==='repechage'&&court.priority!=='repechage'?1:0);
    if(!best||score<best.score)best={m,courtId:court.id,at,score};
   }
  }
  if(!best)break;
  Object.assign(best.m,{status:'scheduled',courtId:best.courtId,scheduledAt:new Date(best.at).toISOString()}); last[best.m.categoryId]=(last[best.m.categoryId]??0)+1; candidates.splice(candidates.indexOf(best.m),1);
 }
 return s;
}

