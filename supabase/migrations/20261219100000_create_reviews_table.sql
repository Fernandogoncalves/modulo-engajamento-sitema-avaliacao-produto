create table public.reviews (
  id text primary key,
  account_id text not null references public.accounts(id),
  product_id text not null,
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_account_product_unique unique (account_id, product_id)
);

create index reviews_product_created_idx on public.reviews (product_id, created_at desc);

alter table public.reviews enable row level security;
