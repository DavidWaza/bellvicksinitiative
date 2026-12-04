-- Team members get a short biography (plain paragraphs, separated by blank lines), shown on /about.
alter table public.team_members
  add column bio text not null default '' check (length(bio) <= 4000);
