import type { Match, TournamentState, Team } from './types'

export function matchLabel(state:TournamentState,match:Match):string {
 const siblings=state.matches.filter(m=>m.roundId===match.roundId&&m.kind===match.kind)
 const number=siblings.findIndex(m=>m.id===match.id)+1
 return `${match.kind==='repechage'?'Repescagem':match.kind==='semifinal'?'Semifinal':match.kind==='final'?'Final':match.kind==='third'?'Terceiro lugar':'Jogo'} ${number}`
}
export function orderedQualifiers(state:TournamentState,roundId:string):Team[] {
 const winners=(kind:Match['kind'])=>state.matches.filter(m=>m.roundId===roundId&&m.kind===kind&&m.winnerId).map(m=>m.winnerId!)
 const main=winners('main'),rep=winners('repechage'),ids:string[]=[]
 for(let i=0;i<Math.max(main.length,rep.length);i++){if(main[i])ids.push(main[i]);if(rep[i])ids.push(rep[i])}
 return ids.map(id=>state.teams.find(t=>t.id===id)).filter((t):t is Team=>!!t&&!t.eliminated)
}
export interface Projection { a:string;b:string;sourceAId?:string;sourceBId?:string;kind:'main'|'final'|'third' }
export function repechageProjection(state:TournamentState,roundId:string):{matches:Projection[];provisional:boolean} {
 const games=state.matches.filter(m=>m.roundId===roundId&&m.kind==='main'&&m.teamBId&&!['wo','withdrawal'].includes(m.finishReason||''))
 const matches:Projection[]=[]
 for(let i=0;i<games.length;i+=2)matches.push({a:`Perdedora do ${matchLabel(state,games[i])}`,b:games[i+1]?`Perdedora do ${matchLabel(state,games[i+1])}`:'BYE a definir',sourceAId:games[i].id,sourceBId:games[i+1]?.id,kind:'main'})
 return {matches,provisional:games.length%2!==0||state.matches.some(m=>m.roundId===roundId&&['wo','withdrawal'].includes(m.finishReason||''))}
}
export function nextRoundProjection(state:TournamentState,categoryId:string):{matches:Projection[];provisional:boolean;message:string} {
 const round=state.rounds.filter(r=>r.categoryId===categoryId).sort((a,b)=>b.number-a.number)[0]
 if(!round)return {matches:[],provisional:false,message:'As previsões aparecem após a definição da primeira rodada.'}
 if(round.status==='blocked')return {matches:[],provisional:true,message:'A próxima fase depende da definição dos classificados pela organização.'}
 if(round.kind==='final')return {matches:[],provisional:false,message:'Última fase: final e disputa de terceiro lugar.'}
 const games=state.matches.filter(m=>m.roundId===round.id)
 if(round.kind==='semifinal'){
  const semis=games.filter(m=>m.kind==='semifinal')
  if(semis.length!==2)return {matches:[],provisional:true,message:'Aguardando definição das semifinais.'}
  return {matches:[{a:'Vencedora da Semifinal 1',b:'Vencedora da Semifinal 2',sourceAId:semis[0].id,sourceBId:semis[1].id,kind:'final'},{a:'Perdedora da Semifinal 1',b:'Perdedora da Semifinal 2',sourceAId:semis[0].id,sourceBId:semis[1].id,kind:'third'}],provisional:games.some(m=>m.finishReason==='withdrawal'||m.finishReason==='wo'),message:'As vencedoras disputam a final; as perdedoras, o terceiro lugar.'}
 }
 const main=games.filter(m=>m.kind==='main'),rep=games.filter(m=>m.kind==='repechage')
 const possibleLosers=main.filter(m=>m.teamBId&&!['wo','withdrawal'].includes(m.finishReason||''))
 const repCount=rep.length||Math.ceil(possibleLosers.length/2)
 const pool:{label:string;id?:string}[]=[]
 for(let i=0;i<Math.max(main.length,repCount);i++){
  if(main[i])pool.push({label:`Vencedora do ${matchLabel(state,main[i])}`,id:main[i].id})
  if(i<repCount)pool.push({label:`Vencedora da Repescagem ${i+1}`,id:rep[i]?.id})
 }
 if([3,5].includes(pool.length))return {matches:[],provisional:true,message:`Com ${pool.length} classificadas, a organização precisa resolver a passagem para a próxima fase.`}
 const projected:Projection[]=[]
 for(let i=0;i+1<pool.length;i+=2)projected.push({a:pool[i].label,b:pool[i+1].label,sourceAId:pool[i].id,sourceBId:pool[i+1].id,kind:'main'})
 const odd=pool.length%2===1
 const repBye=!rep.length&&possibleLosers.length%2!==0;
 return {matches:projected,provisional:!!odd||repBye||games.some(m=>m.finishReason==='withdrawal'||m.finishReason==='wo'),message:odd||repBye?'Encaixes provisórios: o BYE será definido entre as duplas com menos classificações automáticas e pode alterar os confrontos.':'Cruzamentos pela ordem dos jogos. Desistências, mudanças manuais ou BYEs podem alterar a previsão.'}
}
