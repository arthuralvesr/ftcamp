import { strict as assert } from 'node:assert'
import { matchQueues,courtScheduleMatches,courtAvailability } from '../src/lib/match-order'
import type { Match,TournamentState } from '../src/lib/types'
const base:Match={id:'',categoryId:'male',roundId:'r1',roundNumber:1,kind:'main',teamAId:'a',teamBId:'b',status:'scheduled',scoreA:0,scoreB:0,winnerId:null,courtId:'c1',scheduledAt:'2026-12-19T09:00:00Z',confirmed:false,startedAt:null,endedAt:null,finishReason:null}
const games:Match[]=[{...base,id:'old',status:'completed',winnerId:'a'}, {...base,id:'next-late',scheduledAt:'2026-12-19T12:00:00Z'}, {...base,id:'live',status:'live',categoryId:'mixed',startedAt:'2026-12-19T10:00:00Z',roundNumber:2}, {...base,id:'rep-next',kind:'repechage',scheduledAt:'2026-12-19T11:00:00Z',courtId:'c2'}, {...base,id:'unscheduled',status:'pending',scheduledAt:null,courtId:null}]
const q=matchQueues(games)
assert.deepEqual(q.live.map(m=>m.id),['live'])
assert.deepEqual(q.upcoming.map(m=>m.id),['rep-next','next-late','unscheduled'],'Repescagem mais cedo aparece antes da principal posterior; sem horário fica no fim')
assert.deepEqual(q.completed.map(m=>m.id),['old'])
const court=courtScheduleMatches(games,'c1')
assert.ok(court.some(m=>m.categoryId==='male')&&court.some(m=>m.categoryId==='mixed'),'Cronograma de uma quadra reúne ambas as categorias')
assert.ok(court.every(m=>m.courtId==='c1'))
assert.equal(court[0].id,'live','Cronograma mostra jogos ao vivo antes dos antigos e próximos')
assert.equal(courtScheduleMatches(games,'').length,games.length)
assert.equal(games[0].id,'old','Ordenação não modifica os dados compartilhados')
const state:TournamentState={id:'t',settings:{name:'Copa',date:'2026-12-19',startTime:'09:00',matchMinutes:20,restMinutes:20},categories:[],players:[],teams:[],rounds:[],matches:games,courts:[{id:'c1',name:'Quadra 1',priority:'main'},{id:'c2',name:'Quadra 2',priority:'main'},{id:'c3',name:'Quadra 3',priority:'repechage'}]}
const available=courtAvailability(state)
assert.equal(available[0].free,false)
assert.equal(available[0].current?.categoryId,'mixed')
assert.equal(available[0].next?.id,'next-late')
assert.equal(available[1].free,true,'Um horário previsto não equivale a partida em andamento')
assert.equal(available[1].next?.id,'rep-next')
assert.equal(available[2].free,true)
assert.equal(available[2].next,null)
const after=courtAvailability({...state,matches:games.map(m=>m.id==='live'?{...m,status:'completed'}:m)})
assert.equal(after[0].free,true,'Quadra liberada após término do jogo real')
console.log('Fila ao vivo/próximos/encerrados e cronograma por quadra com as duas categorias: OK')
