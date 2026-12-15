import type { TournamentState } from './types'

export function createDemoState(): TournamentState {
  const id = () => crypto.randomUUID()
  const categoryId = id(), tournamentId = id(), roundId = id()
  const names = ['Ana Costa', 'Marina Alves', 'Beatriz Lima', 'Julia Santos', 'Camila Rocha', 'Larissa Melo', 'Pedro Silva', 'Lucas Oliveira', 'Rafael Souza', 'Bruno Martins', 'Gabriel Costa', 'Matheus Lima', 'Felipe Alves', 'Tiago Santos', 'André Rocha', 'Daniel Melo']
  const players = names.map(name => ({ id: id(), name }))
  const teams = Array.from({ length: 8 }, (_, i) => ({ id: id(), categoryId, playerIds: [players[i * 2].id, players[i * 2 + 1].id] as [string, string], seed: i + 1, byeCount: 0, eliminated: false }))
  const courts = [1, 2, 3].map((n) => ({ id: id(), name: `Quadra ${n}`, priority: (n === 3 ? 'repechage' : 'main') as 'main' | 'repechage' }))
  const now = new Date().toISOString()
  return { id: tournamentId, settings: { name: 'Copa de Verão', date: now.slice(0, 10), startTime: '09:00', matchMinutes: 20, restMinutes: 20 }, categories: [{ id: categoryId, name: 'Masculino', color: '#168052' }, { id: id(), name: 'Misto', color: '#7c5ce0' }], players, teams, courts, rounds: [{ id: roundId, categoryId, number: 1, kind: 'qualifying', status: 'active' }], matches: Array.from({ length: 4 }, (_, i) => ({ id: id(), categoryId, roundId, roundNumber: 1, kind: 'main' as const, teamAId: teams[i * 2].id, teamBId: teams[i * 2 + 1].id, status: i < 3 ? 'live' as const : 'pending' as const, scoreA: i < 3 ? [6, 4, 7][i] : 0, scoreB: i < 3 ? [4, 5, 5][i] : 0, winnerId: null, courtId: i < 3 ? courts[i].id : null, scheduledAt: i < 3 ? now : null, confirmed: i < 3, startedAt: i < 3 ? now : null, endedAt: null, finishReason: null })) }
}
