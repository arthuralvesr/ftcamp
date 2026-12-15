import { strict as assert } from 'node:assert'
import { createRound, finishMatch, progressTournament } from '../src/lib/engine'
import { nextRoundProjection } from '../src/lib/projections'
import type { TournamentState } from '../src/lib/types'
function fixture(n:number):TournamentState{return {id:'t',settings:{name:'Copa',date:'2026-12-19',startTime:'09:00',matchMinutes:20,restMinutes:20},categories:[{id:'c',name:'Masculino',color:'#000'}],players:[],teams:Array.from({length:n},(_,i)=>({id:`t${i}`,categoryId:'c',playerIds:[`p${i*2}`,`p${i*2+1}`],seed:null,byeCount:0,eliminated:false})),rounds:[],matches:[],courts:[]}}
let s=createRound(fixture(8),'c')
let forecast=nextRoundProjection(s,'c')
assert.equal(forecast.matches.length,3)
assert.equal(forecast.matches[0].a,'Vencedora do Jogo 1')
assert.equal(forecast.matches[0].b,'Vencedora da Repescagem 1')
for(const m of s.matches)s=finishMatch(s,m.id,6,2)
s=progressTournament(s,'c')
for(const m of s.matches.filter(m=>m.kind==='repechage'))s=finishMatch(s,m.id,6,2)
forecast=nextRoundProjection(s,'c')
assert.equal(forecast.provisional,false)
const expected=forecast.matches.map(m=>[s.matches.find(g=>g.id===m.sourceAId)!.winnerId,s.matches.find(g=>g.id===m.sourceBId)!.winnerId])
s=progressTournament(s,'c')
assert.deepEqual(s.matches.filter(m=>m.roundNumber===2).map(m=>[m.teamAId,m.teamBId]),expected)
assert.equal(nextRoundProjection(createRound(fixture(11),'c'),'c').provisional,true,'BYE exige previsão provisória')
assert.equal(nextRoundProjection(createRound(fixture(5),'c'),'c').matches.length,0,'Não inventa cruzamentos em fase bloqueada')
const semis=createRound(fixture(4),'c');const podium=nextRoundProjection(semis,'c');assert.deepEqual(podium.matches.map(m=>m.kind),['final','third'])
console.log('Previsões coincidem com os confrontos reais; BYE e exceções sinalizados; final e terceiro previstos: OK')
