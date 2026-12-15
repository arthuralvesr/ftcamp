import { strict as assert } from 'node:assert'
import { matchQueues,courtScheduleMatches } from '../src/lib/match-order'
import type { Match } from '../src/lib/types'
const base:Match={id:'',categoryId:'male',roundId:'r1',roundNumber:1,kind:'main',teamAId:'a',teamBId:'b',status:'scheduled',scoreA:0,scoreB:0,winnerId:null,courtId:'c1',scheduledAt:'2026-12-19T09:00:00Z',confirmed:false,startedAt:null,endedAt:null,finishReason:null}
const games:Match[]=[{...base,id:'old',status:'completed',winnerId:'a'}, {...base,id:'next-late',scheduledAt:'2026-12-19T12:00:00Z'}, {...base,id:'live',status:'live',categoryId:'mixed',startedAt:'2026-12-19T10:00:00Z',roundNumber:2}, {...base,id:'rep-next',kind:'repechage',scheduledAt:'2026-12-19T11:00:00Z',courtId:'c2'}, {...base,id:'unscheduled',status:'pending',scheduledAt:null,courtId:null}]
const q=matchQueues(games)
assert.deepEqual(q.live.map(m=>m.id),['live'])
assert.deepEqual(q.upcoming.map(m=>m.id),['rep-next','next-late','unscheduled'],'Repescagem mais cedo aparece antes da principal posterior; sem horário fica no fim')
assert.deepEqual(q.completed.map(m=>m.id),['old'])
const court=courtScheduleMatches(games,'c1')
assert.ok(court.some(m=>m.categoryId==='male')&&court.some(m=>m.categoryId==='mixed'),'Cronograma de uma quadra reúne ambas as categorias')
assert.ok(court.every(m=>m.courtId==='c1'))
assert.equal(courtScheduleMatches(games,'').length,games.length)
assert.equal(games[0].id,'old','Ordenação não modifica os dados compartilhados')
console.log('Fila ao vivo/próximos/encerrados e cronograma por quadra com as duas categorias: OK')
