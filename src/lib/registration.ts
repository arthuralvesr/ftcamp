import type { Player, TournamentState } from './types'
const normalize = (name:string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase()
const male = new Set('Rafael Bereta|Maikon Torezani|Batoré|Valmir|Lohan|Heitor Morelato|Saulo|Gabriel|Dudu|Romulo Lirio|Davi Pancieri|Zocatelli|Vandinho Machado|Neto|Pedro|Léo Lavagnoli|Márcio Peichinho|Vitim|MT Falchetto|Maradona|Arthur Alves|Vinicius Maia|Guilherme Viana|Pizetta|Netto|Jonathas|GB|Wdson|Rick|George|Juninho|Bernardo|Ricão|Luiz Antônio|Rafael Xisto|Kalel|Marlo|Marcelo|Luiz Davi|Lucas Rosa|Marcelão'.split('|').map(normalize))
const mixed = new Set('Valmir|Dudu|Davi Pancieri|Arthur Alves|Rebecca|Maria Clara Belmond|Gabriely Venzel|Lorrainy Milanezi|George|Thainara Alves|Amanda Pertel|Tainah Pagung|TX|GB|Batoré|Taina Mendes|Diana Kuster|Bernardo|Netto|Amanda Portugal|Duda Rosa|Ricão|Larissa|Pizetta'.split('|').map(normalize))

export function playerCategories(player:Player,state:TournamentState):string[] {
  if (player.categoryIds !== undefined) return player.categoryIds
  const known = male.has(normalize(player.name)) || mixed.has(normalize(player.name))
  const ids = new Set(known ? [] : state.teams.filter(t=>t.playerIds.includes(player.id)).map(t=>t.categoryId))
  for (const category of state.categories) {
    const name=normalize(category.name)
    if ((name.includes('masculin') && male.has(normalize(player.name))) || (name.includes('mist') && mixed.has(normalize(player.name)))) ids.add(category.id)
  }
  return [...ids]
}
export function registeredPlayers(state:TournamentState,categoryId:string) {
  return state.players.filter(p=>playerCategories(p,state).includes(categoryId))
}
export function persistRegistrations(state:TournamentState):TournamentState {
  return {...state,players:state.players.map(p=>({...p,categoryIds:playerCategories(p,state)}))}
}
