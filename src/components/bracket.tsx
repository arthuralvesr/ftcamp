import { ArrowRight } from 'lucide-react'
import { matchLabel, nextRoundProjection, repechageProjection } from '@/lib/projections'
import type { Match, TournamentState } from '@/lib/types'

type Slot={id:string;title:string;a:string;b:string;game?:Match;predicted?:boolean;sources:{id:string;loss:boolean}[]}
type Stage={title:string;note:string;main:Slot[];rep:Slot[];lowerTitle:string;message?:string}

export function Bracket({state,categoryId}:{state:TournamentState;categoryId:string}) {
 const team=(id:string|null)=>{const t=state.teams.find(t=>t.id===id);return t?t.playerIds.map(id=>state.players.find(p=>p.id===id)?.name).join(' / '):'Classificação automática'}
 const rounds=state.rounds.filter(r=>r.categoryId===categoryId).sort((a,b)=>a.number-b.number)
 const latest=rounds.at(-1)
 const stages:Stage[]=[]
 const actual=(m:Match):Slot=>({id:m.id,title:matchLabel(state,m),a:team(m.teamAId),b:team(m.teamBId),game:m,sources:[]})
 for(const round of rounds){
  const games=state.matches.filter(m=>m.roundId===round.id)
  const stage:Stage={title:round.kind==='qualifying'?`Rodada ${round.number}`:round.kind==='semifinal'?'Semifinais':'Final',note:round.status==='blocked'?'Definição da organização':round.status==='completed'?'Concluída':'Confrontos definidos',main:games.filter(m=>!['repechage','third'].includes(m.kind)).map(actual),rep:games.filter(m=>m.kind==='repechage'||m.kind==='third').map(actual),lowerTitle:round.kind==='final'?'Terceiro lugar':'Repescagem',message:round.status==='blocked'?round.message:undefined}
  if(round.id===latest?.id&&round.kind==='qualifying'&&round.status!=='blocked'&&!stage.rep.length){
   const predicted=repechageProjection(state,round.id)
   stage.rep=predicted.matches.map((m,i)=>({id:`rep-preview:${round.id}:${i}`,title:`Repescagem ${i+1} · ${predicted.provisional?'Provisória':'Prevista'}`,a:m.a,b:m.b,predicted:true,sources:[m.sourceAId,m.sourceBId].filter((id):id is string=>!!id).map(id=>({id,loss:true}))}))
  }
  stages.push(stage)
 }
 const projection=nextRoundProjection(state,categoryId)
 if(latest&&projection.matches.length){
  const current=stages.at(-1)!
  const source=(id:string|undefined,label:string)=>id||(/Repescagem (\d+)/.test(label)?current.rep[Number(label.match(/Repescagem (\d+)/)![1])-1]?.id:undefined)
  const slots=projection.matches.map((m,i):Slot=>({id:`next-preview:${latest.id}:${i}`,title:m.kind==='final'?'Final prevista':m.kind==='third'?'Terceiro lugar previsto':`Jogo ${i+1} · Previsto`,a:m.a,b:m.b,predicted:true,sources:[{id:source(m.sourceAId,m.a),loss:m.kind==='third'},{id:source(m.sourceBId,m.b),loss:m.kind==='third'}].filter((s):s is {id:string;loss:boolean}=>!!s.id)}))
  const futureMain=slots.filter(s=>!s.title.includes('Terceiro'))
  const futureRep=slots.filter(s=>s.title.includes('Terceiro'))
  if(latest.kind==='qualifying'&&futureMain.length>2){
   for(let i=0;i<futureMain.length;i+=2)futureRep.push({id:`future-rep:${latest.id}:${i}`,title:`Repescagem ${Math.floor(i/2)+1} · Prevista`,a:`Perdedora do Jogo ${i+1}`,b:futureMain[i+1]?`Perdedora do Jogo ${i+2}`:'BYE a definir',predicted:true,sources:[futureMain[i],futureMain[i+1]].filter(Boolean).map(slot=>({id:slot.id,loss:true}))})
  }
  stages.push({title:latest.kind==='semifinal'?'Final e pódio':`Rodada ${latest.number+1}`,note:projection.provisional?'Previsão provisória · depende de BYEs':'Cruzamentos previstos',main:futureMain,rep:futureRep,lowerTitle:latest.kind==='semifinal'?'Terceiro lugar':'Repescagem'})
 }
 if(!stages.length)stages.push({title:'Primeira rodada',note:'Aguardando definição',main:[],rep:[],lowerTitle:'Repescagem',message:'Os confrontos e suas previsões aparecem após a organização gerar a primeira rodada.'})

 const rowHeight=142,mainHeight=Math.max(2,...stages.map(s=>s.main.length))*rowHeight
 const lowerTop=mainHeight+160,lowerHeight=Math.max(1,...stages.map(s=>s.rep.length))*rowHeight
 const hasLower=stages.some(s=>s.rep.length),height=hasLower?lowerTop+lowerHeight+30:mainHeight+110
 const nodes=stages.flatMap((s,ci)=>[...s.main.map((slot,i)=>({slot,ci,x:ci*360+18,y:85+(mainHeight/s.main.length)*(i+.5)-55,lower:false})),...s.rep.map((slot,i)=>({slot,ci,x:ci*360+18,y:lowerTop+50+(lowerHeight/s.rep.length)*(i+.5)-55,lower:true}))])
 const byId=new Map(nodes.map(n=>[n.slot.id,n]))
 const edges:{key:string;path:string;loss:boolean;predicted:boolean}[]=[]
 for(const target of nodes){
  let sources=target.slot.sources
  const game=target.slot.game
  if(game){sources=[game.teamAId,game.teamBId].filter((id):id is string=>!!id).flatMap(id=>{
   const previous=nodes.filter(n=>n.slot.game&&n.slot.id!==game.id&&[n.slot.game.teamAId,n.slot.game.teamBId].includes(id)&&((target.lower&&n.ci===target.ci&&!n.lower)||(n.ci<target.ci))).sort((a,b)=>b.ci-a.ci||Number(b.lower)-Number(a.lower))[0]
   return previous?[{id:previous.slot.id,loss:target.lower&&target.ci===previous.ci||game.kind==='third'}]:[]
  })}
  sources.forEach((ref,index)=>{const origin=byId.get(ref.id);if(!origin)return
   const sx=origin.x+280,sy=origin.y+55,tx=target.x,ty=target.y+55
   // Same-column losses run down the gutter into the lower repechage lane.
   const path=origin.ci===target.ci?`M ${sx} ${sy} H ${sx+24+index*5} V ${target.y-14} H ${tx+140} V ${target.y}`:`M ${sx} ${sy} H ${sx+35+index*6} V ${ty} H ${tx}`
   edges.push({key:`${ref.id}-${target.slot.id}-${index}`,path,loss:ref.loss,predicted:!!target.slot.predicted||!!origin.slot.predicted})
  })
 }
 return <><div className="section-head"><div><h2>Caminho até o título</h2><p className="muted">Chave principal em cima; repescagem embaixo. Arraste para acompanhar as próximas rodadas.</p></div><span className="badge"><ArrowRight size={13}/> Confrontos e previsões</span></div><div className="bracket-legend"><span><i/>Chave principal</span><span><i className="legend-rep"/>Repescagem</span><span><i className="legend-preview"/>Confronto previsto</span></div>{!rounds.length&&<div className="card registered-bracket"><h3>Duplas inscritas</h3><div className="entrant-list">{state.teams.filter(t=>t.categoryId===categoryId).map(t=><span key={t.id}>{team(t.id)}</span>)}</div></div>}<div className="bracket-canvas-scroll"><div className="bracket-canvas bracket-with-lanes" style={{width:stages.length*360,height}}>{hasLower&&<div className="repechage-lane-background" style={{top:lowerTop-10,height:lowerHeight+70,width:'100%'}}/>}<svg className="bracket-lines" width="100%" height="100%" aria-hidden="true">{edges.map(e=><path key={e.key} d={e.path} fill="none" stroke={e.loss?'#d6a955':'currentColor'} strokeWidth="1.5" strokeDasharray={e.predicted?'5 5':undefined}/>)}</svg>{stages.map((stage,i)=><div key={i}><div className="bracket-stage-heading" style={{left:i*360+18}}><strong>{stage.title}</strong><small>{stage.note}</small>{!stage.main.length&&<div className="bracket-placeholder"><p>{stage.message||'Aguardando confrontos'}</p></div>}</div>{stage.rep.length>0&&<div className="bracket-lower-heading" style={{left:i*360+18,top:lowerTop}}><strong>{stage.lowerTitle}</strong><small>{stage.lowerTitle==='Terceiro lugar'?'Disputa pelo pódio':stage.rep.some(s=>s.predicted)?'Simulação · pode mudar com BYEs':'Vencedoras retornam à próxima rodada'}</small></div>}</div>)}{nodes.map(({slot,x,y,lower})=><article key={slot.id} className={`bracket-node ${lower?'bracket-repechage':''} ${slot.predicted?'bracket-predicted':''}`} style={{left:x,top:y}}><div className="bracket-node-label"><strong>{slot.title}</strong>{slot.game?` · ${slot.game.status==='live'?'Ao vivo':slot.game.status==='bye'?'BYE':slot.game.status==='completed'?'Encerrada':'A disputar'}`:''}</div>{[slot.a,slot.b].map((name,i)=><div key={i} className={`bracket-team ${slot.game?.winnerId===(i===0?slot.game?.teamAId:slot.game?.teamBId)&&slot.game?.winnerId?'bracket-winner':''}`}><span title={name}>{name}</span><b>{slot.predicted?'?':slot.game?.finishReason==='winner'?(slot.game.winnerId===(i===0?slot.game.teamAId:slot.game.teamBId)?'V':'–'):slot.game&&['completed','live'].includes(slot.game.status)?(i===0?slot.game.scoreA:slot.game.scoreB):'–'}</b></div>)}</article>)}</div></div><p className="muted">{projection.message} A repescagem elimina suas perdedoras. Não há repescagem na semifinal ou final.</p></>
}
