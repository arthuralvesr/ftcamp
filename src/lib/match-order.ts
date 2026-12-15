import type { Match,TournamentState } from './types'
const scheduledTime=(m:Match)=>Date.parse(m.startedAt||m.scheduledAt||'')||Infinity
export function chronologicalMatches(a:Match,b:Match) {
 const diff=scheduledTime(a)-scheduledTime(b)
 return (Number.isNaN(diff)?0:diff)||a.roundNumber-b.roundNumber||a.id.localeCompare(b.id)
}
export function matchQueues(matches:Match[]) {
 return {
  live:matches.filter(m=>m.status==='live').sort(chronologicalMatches),
  upcoming:matches.filter(m=>m.status==='pending'||m.status==='scheduled').sort(chronologicalMatches),
  completed:matches.filter(m=>m.status==='completed'||m.status==='bye').sort((a,b)=>chronologicalMatches(b,a)),
 }
}
export function courtScheduleMatches(matches:Match[],courtId:string) {
 const queue=matchQueues(matches.filter(m=>!courtId||m.courtId===courtId))
 return [...queue.live,...queue.upcoming,...queue.completed]
}
export function courtAvailability(state:TournamentState) {
 return state.courts.map(court=>{
  const queue=matchQueues(state.matches.filter(m=>m.courtId===court.id))
  return {court,free:queue.live.length===0,current:queue.live[0]||null,next:queue.upcoming[0]||null}
 })
}
