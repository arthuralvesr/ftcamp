export interface Player { id:string; name:string; categoryIds?:string[] }
export interface Category { id:string; name:string; color:string }
export interface Team { id:string; categoryId:string; playerIds:[string,string]; seed:number|null; byeCount:number; eliminated:boolean }
export interface Court { id:string; name:string; priority:'main'|'repechage' }
export interface Round { id:string; categoryId:string; number:number; kind:'qualifying'|'semifinal'|'final'; status:'pending'|'active'|'completed'|'blocked'; message?:string }
export interface Match { id:string; categoryId:string; roundId:string; roundNumber:number; kind:'main'|'repechage'|'semifinal'|'final'|'third'; teamAId:string; teamBId:string|null; status:'pending'|'scheduled'|'live'|'completed'|'bye'; scoreA:number; scoreB:number; winnerId:string|null; courtId:string|null; scheduledAt:string|null; confirmed:boolean; startedAt:string|null; endedAt:string|null; finishReason:'normal'|'wo'|'withdrawal'|'winner'|null }
export interface Settings { name:string; date:string; startTime:string; matchMinutes:number; restMinutes:number }
export interface TournamentState { id:string; settings:Settings; categories:Category[]; players:Player[]; teams:Team[]; courts:Court[]; rounds:Round[]; matches:Match[] }
