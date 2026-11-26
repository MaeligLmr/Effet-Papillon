-- ════════════════════════════════════════════════════════════════
--  Effet papillon — schéma Supabase
--  À coller dans  Supabase → SQL Editor → New query → Run
--  La clé admin est GÉNÉRÉE ALÉATOIREMENT et affichée dans le résultat à la fin.
--  Pour la changer : update config set admin_key = 'ta-cle';
-- ════════════════════════════════════════════════════════════════

drop table if exists votes, tally, state, config cascade;

-- Clé admin : illisible côté public (RLS sans aucune policy)
create table config (admin_key text not null);
alter table config enable row level security;
insert into config values (substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));

-- État unique de la pièce (1 seule ligne)
create table state (
  id         int primary key default 1 check (id = 1),
  node_id    text not null,
  phase      text not null,            -- scene | ready | voting | result | end
  round      int  not null default 0,  -- +1 à chaque étape → isole les votes de chaque sondage
  n_options  int  not null default 0,
  ends_at    timestamptz,
  winner     int,
  history    jsonb not null default '[]',
  duration   int  not null default 20
);
insert into state (node_id, phase) values ('prologue', 'scene');

-- Compteur par sondage (tenu à jour par trigger)
create table tally (round int primary key, counts int[] not null);

-- Un vote = une ligne. La clé primaire garantit 1 vote / personne / sondage.
create table votes (
  round     int  not null,
  client_id text not null check (length(client_id) between 8 and 64),
  option    int  not null,
  primary key (round, client_id)
);

-- ── Droits : le public lit l'état et les compteurs, et peut seulement insérer un vote
alter table state enable row level security;
alter table tally enable row level security;
alter table votes enable row level security;
create policy "lire état"  on state for select using (true);
create policy "lire tally" on tally for select using (true);
create policy "voter"      on votes for insert with check (true);
revoke all on state, tally, votes from anon, authenticated;
grant select on state, tally to anon, authenticated;
grant insert on votes to anon, authenticated;

-- ── TRIGGER 1 (avant insert) : valide le vote
create function votes_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare s state%rowtype;
begin
  select * into s from state where id = 1;
  if s.phase <> 'voting' or now() > s.ends_at + interval '1500 milliseconds' then
    raise exception 'vote clos';
  end if;
  if new.option < 0 or new.option >= s.n_options then
    raise exception 'option invalide';
  end if;
  new.round := s.round;       -- le client ne choisit pas le sondage
  return new;
end $$;
create trigger trg_votes_guard before insert on votes
  for each row execute function votes_guard();

-- ── TRIGGER 2 (après insert) : incrémente le compteur
create function votes_tally() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update tally set counts[new.option + 1] = counts[new.option + 1] + 1 where round = new.round;
  return null;
end $$;
create trigger trg_votes_tally after insert on votes
  for each row execute function votes_tally();

-- ── Clôture du vote : appelable par n'importe qui, mais n'agit qu'une fois le temps écoulé
--    (les téléphones / l'écran / l'admin l'appellent à 0 s : pas besoin de pg_cron)
create function finish_vote() returns void
language plpgsql security definer set search_path = public as $$
declare s state%rowtype; c int[]; mx int; tops int[]; w int;
begin
  select * into s from state where id = 1 for update;
  if s.phase <> 'voting' or now() < s.ends_at then return; end if;
  select counts into c from tally where round = s.round;
  select max(x) into mx from unnest(c) x;
  select array_agg(i - 1) into tops from generate_subscripts(c, 1) i where c[i] = mx;
  w := tops[1 + floor(random() * array_length(tops, 1))::int];  -- égalité / 0 vote : tirage au sort
  update state set phase = 'result', winner = w,
    history = history || jsonb_build_object('nodeId', node_id, 'winner', w, 'counts', to_jsonb(c))
  where id = 1;
end $$;

-- ── Horloge serveur (pour synchroniser les comptes à rebours)
create function server_ms() returns bigint language sql stable as
$$ select (extract(epoch from clock_timestamp()) * 1000)::bigint $$;

-- ── Fonctions de la régie (protégées par la clé admin)
create function check_admin(k text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from config where admin_key = k) then raise exception 'clé admin invalide'; end if;
end $$;

create function admin_ok(k text) returns boolean
language sql security definer set search_path = public as
$$ select exists (select 1 from config where admin_key = k) $$;

create function admin_enter(k text, node text, ph text, n_opts int, do_reset boolean default false) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform check_admin(k);
  if do_reset then delete from votes where true; delete from tally where true; update state set history = '[]' where id = 1; end if;
  update state set node_id = node, phase = ph, round = round + 1, n_options = n_opts,
    ends_at = null, winner = null where id = 1;
  insert into tally select round, array_fill(0, array[greatest(n_opts, 1)]) from state where id = 1
    on conflict (round) do update set counts = excluded.counts;
end $$;

create function admin_start(k text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform check_admin(k);
  update state set phase = 'voting', ends_at = now() + duration * interval '1 second'
  where id = 1 and phase = 'ready';
end $$;

create function admin_close(k text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform check_admin(k);
  update state set ends_at = now() where id = 1 and phase = 'voting';
  perform finish_vote();
end $$;

create function admin_choose(k text, opt int) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform check_admin(k);
  update state set winner = opt,
    history = jsonb_set(history, array[(jsonb_array_length(history) - 1)::text, 'winner'], to_jsonb(opt))
  where id = 1 and phase = 'result' and opt >= 0 and opt < n_options;
end $$;

-- ── Temps réel
alter publication supabase_realtime add table state, tally;

-- ── 🔑 Ta clé admin (à saisir sur la page /admin) :
select admin_key as "CLÉ ADMIN" from config;
