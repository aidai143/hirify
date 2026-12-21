-- Hirify: одна строка = одно завершённое интервью с оценкой разбора.
-- Вставьте целиком в Supabase -> SQL Editor -> Run. Запускать один раз.

create table if not exists public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id text not null,                      -- id интервью из браузера, защищает от дублей
  created_at timestamptz not null default now(),
  position text not null,
  persona_id text not null,
  character_id text not null,
  plan_length int not null,                     -- сколько вопросов было в плане
  answered int not null,                        -- на сколько ответили
  ended_early boolean not null,                 -- true, если нажали «Завершить интервью» раньше
  demo boolean not null default false,          -- true, если разбор из заготовок, а не от ИИ
  confidence_before smallint not null check (confidence_before between 1 and 10),
  confidence_after smallint not null check (confidence_after between 1 and 10),
  feedback_rating smallint not null check (feedback_rating between 1 and 5),  -- оценка разбора (North Star)
  improvement text,                             -- «что улучшите» (H2)
  unique (user_id, client_id)
);

-- Каждый видит и меняет только свои строки.
alter table public.interview_sessions enable row level security;

drop policy if exists "own rows select" on public.interview_sessions;
drop policy if exists "own rows insert" on public.interview_sessions;
drop policy if exists "own rows update" on public.interview_sessions;

create policy "own rows select" on public.interview_sessions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "own rows insert" on public.interview_sessions
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own rows update" on public.interview_sessions
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update on public.interview_sessions to authenticated;

-- ===== Запросы для метрик (запускать в SQL Editor, там видны все строки) =====

-- North Star: людей в неделю, завершивших интервью и оценивших разбор на 4–5
-- select date_trunc('week', created_at) as week, count(distinct user_id) as users
-- from public.interview_sessions
-- where not demo and not ended_early and feedback_rating >= 4
-- group by 1 order by 1;

-- H2: доля людей, назвавших хотя бы одно конкретное улучшение (порог 70%)
-- select round(100.0 * count(*) filter (where has_improvement) / count(*), 1) as percent, count(*) as users
-- from (
--   select user_id, bool_or(length(trim(coalesce(improvement, ''))) > 0) as has_improvement
--   from public.interview_sessions where not demo group by user_id
-- ) t;

-- Средняя оценка разбора и рост уверенности
-- select round(avg(feedback_rating), 2) as avg_rating,
--        round(avg(confidence_after - confidence_before), 2) as avg_confidence_gain
-- from public.interview_sessions where not demo;
