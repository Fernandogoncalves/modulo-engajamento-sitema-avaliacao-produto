create table public.nps_responses (
  id text primary key,
  score smallint not null check (score between 0 and 10),
  comment text check (comment is null or char_length(comment) <= 500),
  created_at timestamptz not null default now()
);

alter table public.nps_responses enable row level security;
