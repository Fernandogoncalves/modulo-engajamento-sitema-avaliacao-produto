-- nps_responses estava vazia; é substituída por products_feedbacks.
drop table if exists public.nps_responses;

create table if not exists public.products_feedbacks (
  id text primary key,
  score int not null check (score >= 1 and score <= 5),
  comment text not null,
  product_id text not null references public.products(id) on delete cascade,
  created_by text not null references public.accounts(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.products_feedbacks enable row level security;
