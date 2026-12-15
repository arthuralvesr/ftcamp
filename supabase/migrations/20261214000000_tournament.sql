create table public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.admins enable row level security;
create policy "admins see own membership" on public.admins for select to authenticated using (user_id = auth.uid());

create table public.tournaments (id uuid primary key, settings jsonb not null, revision bigint not null default 0, created_at timestamptz not null default now());
create table public.categories (id uuid primary key, tournament_id uuid not null references public.tournaments on delete cascade, position int not null, data jsonb not null);
create table public.players (id uuid primary key, tournament_id uuid not null references public.tournaments on delete cascade, position int not null, data jsonb not null);
create table public.teams (id uuid primary key, tournament_id uuid not null references public.tournaments on delete cascade, category_id uuid not null references public.categories, position int not null, data jsonb not null);
create table public.team_members (tournament_id uuid not null references public.tournaments on delete cascade, team_id uuid not null references public.teams on delete cascade, category_id uuid not null references public.categories, player_id uuid not null references public.players, primary key(team_id, player_id), unique(category_id, player_id));
create table public.courts (id uuid primary key, tournament_id uuid not null references public.tournaments on delete cascade, position int not null, data jsonb not null);
create table public.rounds (id uuid primary key, tournament_id uuid not null references public.tournaments on delete cascade, category_id uuid not null references public.categories, position int not null, data jsonb not null);
create table public.matches (id uuid primary key, tournament_id uuid not null references public.tournaments on delete cascade, category_id uuid not null references public.categories, round_id uuid not null references public.rounds, team_a_id uuid not null references public.teams, team_b_id uuid references public.teams, court_id uuid references public.courts, position int not null, data jsonb not null);

do $$ declare t text; begin
  foreach t in array array['tournaments','categories','players','teams','team_members','courts','rounds','matches'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy public_read on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

-- A single SQL statement uses one MVCC snapshot for the revision and all rows.
create function public.read_tournament() returns jsonb
language sql stable security invoker set search_path = public, pg_temp as $$
  select jsonb_build_object('revision', t.revision, 'state', jsonb_build_object(
    'id', t.id, 'settings', t.settings,
    'categories', coalesce((select jsonb_agg(data order by position) from public.categories where tournament_id = t.id), '[]'::jsonb),
    'players', coalesce((select jsonb_agg(data order by position) from public.players where tournament_id = t.id), '[]'::jsonb),
    'teams', coalesce((select jsonb_agg(data order by position) from public.teams where tournament_id = t.id), '[]'::jsonb),
    'courts', coalesce((select jsonb_agg(data order by position) from public.courts where tournament_id = t.id), '[]'::jsonb),
    'rounds', coalesce((select jsonb_agg(data order by position) from public.rounds where tournament_id = t.id), '[]'::jsonb),
    'matches', coalesce((select jsonb_agg(data order by position) from public.matches where tournament_id = t.id), '[]'::jsonb)
  )) from public.tournaments t order by t.created_at, t.id limit 1
$$;
revoke all on function public.read_tournament() from public;
grant execute on function public.read_tournament() to anon, authenticated;

create function public.save_tournament(payload jsonb, expected_revision bigint) returns bigint
language plpgsql security definer set search_path = public, pg_temp as $$
declare tid uuid; current_revision bigint; item jsonb; pos int; category uuid; team uuid; player uuid; r uuid; a uuid; b uuid; c uuid; next_revision bigint;
begin
  if auth.uid() is null or not exists (select 1 from public.admins where user_id = auth.uid()) then raise exception 'Acesso restrito a administradores'; end if;
  if jsonb_typeof(payload) <> 'object' or jsonb_typeof(payload->'settings') <> 'object' then raise exception 'Campeonato inválido'; end if;
  tid := (payload->>'id')::uuid;
  if tid is null or expected_revision is null or expected_revision < 0 then raise exception 'Identificador ou revisão inválidos'; end if;
  foreach item in array array[payload->'categories',payload->'players',payload->'teams',payload->'courts',payload->'rounds',payload->'matches'] loop
    if item is null or jsonb_typeof(item) <> 'array' then raise exception 'Coleção inválida'; end if;
  end loop;
  -- Serialize first creation as well: two fresh clients must not create separate tournaments.
  perform pg_advisory_xact_lock(126378221, 1);
  if exists(select 1 from public.tournaments where id <> tid) then raise exception 'Conflito de revisão: recarregue o campeonato' using errcode = '40001'; end if;
  insert into public.tournaments(id, settings, revision) values(tid, payload->'settings', 0) on conflict do nothing;
  select revision into current_revision from public.tournaments where id = tid for update;
  if current_revision <> expected_revision then raise exception 'Conflito de revisão: recarregue o campeonato' using errcode = '40001'; end if;
  delete from public.matches where tournament_id = tid;
  delete from public.rounds where tournament_id = tid;
  delete from public.team_members where tournament_id = tid;
  delete from public.teams where tournament_id = tid;
  delete from public.courts where tournament_id = tid;
  delete from public.players where tournament_id = tid;
  delete from public.categories where tournament_id = tid;
  for item, pos in select value, ordinality::int from jsonb_array_elements(payload->'categories') with ordinality loop
    if coalesce(trim(item->>'name'),'') = '' then raise exception 'Categoria sem nome'; end if;
    insert into public.categories values ((item->>'id')::uuid, tid, pos, item);
  end loop;
  for item, pos in select value, ordinality::int from jsonb_array_elements(payload->'players') with ordinality loop
    if coalesce(trim(item->>'name'),'') = '' then raise exception 'Jogador sem nome'; end if;
    insert into public.players values ((item->>'id')::uuid, tid, pos, item);
  end loop;
  for item, pos in select value, ordinality::int from jsonb_array_elements(payload->'teams') with ordinality loop
    team := (item->>'id')::uuid; category := (item->>'categoryId')::uuid;
    if not exists(select 1 from public.categories where id = category and tournament_id = tid) or jsonb_typeof(item->'playerIds') <> 'array' or jsonb_array_length(item->'playerIds') <> 2 then raise exception 'Dupla inválida'; end if;
    insert into public.teams values(team, tid, category, pos, item);
    for player in select value::uuid from jsonb_array_elements_text(item->'playerIds') loop
      if not exists(select 1 from public.players where id = player and tournament_id = tid) then raise exception 'Jogador inválido'; end if;
      insert into public.team_members values(tid, team, category, player);
    end loop;
  end loop;
  for item, pos in select value, ordinality::int from jsonb_array_elements(payload->'courts') with ordinality loop
    if coalesce(trim(item->>'name'),'') = '' or item->>'priority' not in ('main','repechage') then raise exception 'Quadra inválida'; end if;
    insert into public.courts values((item->>'id')::uuid, tid, pos, item);
  end loop;
  for item, pos in select value, ordinality::int from jsonb_array_elements(payload->'rounds') with ordinality loop
    category := (item->>'categoryId')::uuid;
    if not exists(select 1 from public.categories where id = category and tournament_id = tid) then raise exception 'Fase inválida'; end if;
    insert into public.rounds values((item->>'id')::uuid, tid, category, pos, item);
  end loop;
  for item, pos in select value, ordinality::int from jsonb_array_elements(payload->'matches') with ordinality loop
    category := (item->>'categoryId')::uuid; r := (item->>'roundId')::uuid; a := (item->>'teamAId')::uuid; b := (item->>'teamBId')::uuid; c := (item->>'courtId')::uuid;
    if not exists(select 1 from public.rounds where id = r and tournament_id = tid and category_id = category) or not exists(select 1 from public.teams where id = a and tournament_id = tid and category_id = category) or (b is not null and (a = b or not exists(select 1 from public.teams where id = b and tournament_id = tid and category_id = category))) or (c is not null and not exists(select 1 from public.courts where id = c and tournament_id = tid)) then raise exception 'Partida inválida'; end if;
    if coalesce((item->>'scoreA')::int, -1) < 0 or coalesce((item->>'scoreB')::int, -1) < 0 or (item->>'winnerId' is not null and (item->>'winnerId')::uuid is distinct from a and (item->>'winnerId')::uuid is distinct from b) then raise exception 'Resultado inválido'; end if;
    if item->>'status' = 'completed' and coalesce(item->>'finishReason', 'normal') = 'normal' and (b is null or (item->>'scoreA')::int = (item->>'scoreB')::int or (item->>'winnerId')::uuid is distinct from case when (item->>'scoreA')::int > (item->>'scoreB')::int then a else b end) then raise exception 'Partida concluída precisa de placar sem empate e vencedor correspondente'; end if;
    insert into public.matches values((item->>'id')::uuid, tid, category, r, a, b, c, pos, item);
  end loop;
  next_revision := current_revision + 1;
  update public.tournaments set settings = payload->'settings', revision = next_revision where id = tid;
  return next_revision;
end $$;
revoke all on function public.save_tournament(jsonb,bigint) from public, anon;
grant execute on function public.save_tournament(jsonb,bigint) to authenticated;
alter publication supabase_realtime add table public.tournaments;
