-- Sai Arcade global leaderboard.
-- Paste into Supabase → SQL Editor → Run.

create table if not exists public.scores (
  id          bigint generated always as identity primary key,
  game_id     text not null check (game_id in ('fishing', 'maze', 'reflex', 'cyber')),
  name        text not null check (char_length(btrim(name)) between 1 and 20),
  score       integer not null check (score between 0 and 100000),
  difficulty  text not null check (difficulty in ('Easy', 'Medium', 'Advanced')),
  note        text check (note is null or char_length(note) <= 120),
  created_at  timestamptz not null default now()
);

create index if not exists scores_game_score_idx on public.scores (game_id, score desc);

-- Anyone may read and add scores; nobody can edit or delete them from the browser.
alter table public.scores enable row level security;

drop policy if exists "scores are public" on public.scores;
create policy "scores are public" on public.scores
  for select to anon using (true);

drop policy if exists "anyone can submit a score" on public.scores;
create policy "anyone can submit a score" on public.scores
  for insert to anon with check (true);

-- To wipe the global board, run as the project owner:
--   truncate public.scores;
