create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  song_no integer,
  title text not null check (length(btrim(title)) > 0),
  composer text,
  season text,
  lyrics_link text,
  source_link text,
  tempo text,
  song_type text,
  part text,
  assignee text,
  deadline date,
  previously_used text,
  comment text,
  members text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists songs_title_lower_idx on public.songs (lower(title));
create index if not exists songs_deadline_idx on public.songs (deadline);

create table if not exists public.song_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.touch_song_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists touch_songs_updated_at on public.songs;
create trigger touch_songs_updated_at
  before update on public.songs
  for each row execute function public.touch_song_updated_at();

alter table public.songs enable row level security;
alter table public.song_admins enable row level security;

create or replace function public.is_song_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.song_admins
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_song_admin() from public;
grant execute on function public.is_song_admin() to authenticated;

grant select on public.songs to anon, authenticated;
grant insert, update, delete on public.songs to authenticated;

drop policy if exists "Anyone can read songs" on public.songs;
create policy "Anyone can read songs"
  on public.songs for select
  to anon, authenticated
  using (true);

drop policy if exists "Song admins can insert songs" on public.songs;
create policy "Song admins can insert songs"
  on public.songs for insert
  to authenticated
  with check ((select public.is_song_admin()));

drop policy if exists "Song admins can update songs" on public.songs;
create policy "Song admins can update songs"
  on public.songs for update
  to authenticated
  using ((select public.is_song_admin()))
  with check ((select public.is_song_admin()));

drop policy if exists "Song admins can delete songs" on public.songs;
create policy "Song admins can delete songs"
  on public.songs for delete
  to authenticated
  using ((select public.is_song_admin()));
