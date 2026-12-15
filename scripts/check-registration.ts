import { strict as assert } from 'node:assert'
import { registeredPlayers, playerCategories, persistRegistrations } from '../src/lib/registration'
import type { TournamentState } from '../src/lib/types'
const state:TournamentState={id:'test',settings:{name:'Copa',date:'2026-12-19',startTime:'09:00',matchMinutes:20,restMinutes:20},categories:[{id:'m',name:'Masculino',color:'#000'},{id:'x',name:'Misto',color:'#fff'}],players:[{id:'a',name:'Arthur Alves'},{id:'r',name:'Rebecca'},{id:'p',name:'Pedro'},{id:'new',name:'Nova pessoa',categoryIds:['x']}],teams:[],matches:[],rounds:[],courts:[]}
assert.deepEqual(registeredPlayers(state,'m').map(p=>p.id),['a','p'])
assert.deepEqual(registeredPlayers(state,'x').map(p=>p.id),['a','r','new'])
assert.deepEqual(playerCategories({...state.players[0],categoryIds:[]},state),[])
state.teams.push({id:'wrong',categoryId:'m',playerIds:['a','r'],seed:null,byeCount:0,eliminated:false})
assert.ok(!registeredPlayers(state,'m').some(p=>p.id==='r'),'Uma dupla cadastrada incorretamente não altera a inscrição original')
const persisted=persistRegistrations(state)
assert.equal(persisted.players.length,4)
assert.deepEqual(persisted.players[0].categoryIds,['m','x'])
console.log('Inscrições por categoria, jogador compartilhado, override manual e persistência: OK')
