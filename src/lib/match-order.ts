import type { Match } from './types'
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
 return matches.filter(m=>!courtId||m.courtId===courtId).sort(chronologicalMatches)
}
