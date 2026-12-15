import { ArrowRight } from 'lucide-react';
import { nextRoundProjection } from '@/lib/projections';
import type { TournamentState } from '@/lib/types';
export function NextRound({state,categoryId}:{state:TournamentState;categoryId:string}) {
 const projection=nextRoundProjection(state,categoryId)
 return <section className="next-round"><div className="section-head"><h2>Próxima rodada</h2><span className="badge">{projection.provisional?'Previsão provisória':'Cruzamentos previstos'}</span></div><p className="muted">{projection.message}</p><div className="projection-list">{projection.matches.map((m,i)=><article className="projection-card" key={i}><span className="projection-index">{m.kind==='final'?'Final':m.kind==='third'?'3º lugar':`Próximo jogo ${i+1}`}</span><div><span>{m.a}</span><ArrowRight size={15}/><span>{m.b}</span></div></article>)}</div></section>
}
