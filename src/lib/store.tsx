'use client'
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { TournamentState } from './types'
import { createDemoState } from './demo'
import { supabase } from './supabase'
import { persistRegistrations } from './registration'

type Store = { state: TournamentState; loading: boolean; error: string | null; isAdmin: boolean; isDemo: boolean; save: (next: TournamentState) => Promise<void>; signIn: (email: string, password: string) => Promise<void>; signOut: () => Promise<void> }
const Context = createContext<Store | null>(null)
function emptyState(): TournamentState {
  const id = () => crypto.randomUUID()
  return { id: id(), settings: { name: 'Campeonato', date: new Date().toISOString().slice(0, 10), startTime: '09:00', matchMinutes: 20, restMinutes: 20 }, categories: [{ id: id(), name: 'Masculino', color: '#168052' }, { id: id(), name: 'Misto', color: '#7c5ce0' }], players: [], teams: [], courts: [1, 2, 3].map(n => ({ id: id(), name: `Quadra ${n}`, priority: n === 3 ? 'repechage' : 'main' })), rounds: [], matches: [] }
}

export function TournamentProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<TournamentState>(() => supabase ? emptyState() : createDemoState())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isAdmin, setIsAdmin] = useState(!supabase)
  const revision = useRef(0)
  const busy = useRef(false)
  const ready = useRef(!supabase)
  const generation = useRef(0)
  const pendingRefresh = useRef(false)
  const renderedRevision = revision.current
  const load = useCallback(async () => {
    if (!supabase) return true
    const request = ++generation.current
    try {
      const { data, error: err } = await supabase.rpc('read_tournament')
      if (err) throw err
      if (request !== generation.current) return false
      if (data) { revision.current = data.revision; setState(data.state as TournamentState) }
      else revision.current = 0
      ready.current = true
      setError(null)
      return true
    } catch (e) { if (request === generation.current) { ready.current = false; setError(e instanceof Error ? e.message : String(e)) }; return false } finally { if (request === generation.current) setLoading(false) }
  }, [])
  const checkAdmin = useCallback(async () => {
    if (!supabase) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setIsAdmin(false); return }
    const { data } = await supabase.from('admins').select('user_id').eq('user_id', user.id).maybeSingle()
    setIsAdmin(!!data)
  }, [])
  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    void load(); void checkAdmin()
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => { void checkAdmin() })
    const channel = supabase.channel('tournament-changes').on('postgres_changes', { event: '*', schema: 'public', table: 'tournaments' }, () => { if (busy.current) pendingRefresh.current = true; else void load() }).subscribe()
    return () => { subscription.unsubscribe(); void supabase?.removeChannel(channel) }
  }, [load, checkAdmin])
  const save = async (next: TournamentState) => {
    next = persistRegistrations(next)
    if (!Number.isInteger(next.settings.matchMinutes) || next.settings.matchMinutes < 1 || !Number.isInteger(next.settings.restMinutes) || next.settings.restMinutes < 0) throw new Error('Informe duração positiva e descanso igual ou maior que zero, em minutos inteiros.')
    if (!next.settings.name.trim() || !next.settings.date || !next.settings.startTime) throw new Error('Preencha nome, data e horário do campeonato.')
    if (!supabase) { setState(next); return }
    if (busy.current) throw new Error('Uma gravação já está em andamento. Aguarde e tente novamente.')
    busy.current = true
    try {
      if (!ready.current) { const ok = await load(); if (!ok) throw new Error('Não foi possível carregar o campeonato. Tente novamente.'); throw new Error('Campeonato atualizado. Revise os dados antes de salvar novamente.') }
      if (renderedRevision !== revision.current) throw new Error('O campeonato foi atualizado. Revise os dados antes de salvar novamente.')
      ++generation.current
      const { data, error: err } = await supabase.rpc('save_tournament', { payload: next, expected_revision: revision.current })
      if (err) {
        if (err.code === '40001') { ready.current = false; const ok = await load(); if (ok) setError('O campeonato foi alterado por outra pessoa. Revise os dados antes de salvar novamente.') }
        else setError(err.message)
        throw err
      }
      revision.current = data as number
      setState(next); setError(null)
      await load()
    } finally { busy.current = false; if (pendingRefresh.current) { pendingRefresh.current = false; void load() } }
  }
  const signIn = async (email: string, password: string) => {
    if (!supabase) return
    const { error: err } = await supabase.auth.signInWithPassword({ email, password })
    if (err) throw err
    await checkAdmin()
  }
  const signOut = async () => { if (supabase) { const { error: err } = await supabase.auth.signOut(); if (err) throw err; setIsAdmin(false) } }
  return <Context.Provider value={{ state, loading, error, isAdmin, isDemo: !supabase, save, signIn, signOut }}>{children}</Context.Provider>
}
export function useTournament() { const value = useContext(Context); if (!value) throw new Error('useTournament requer TournamentProvider'); return value }
