-- Contagem e média das notas de um produto, calculadas no banco.
-- average_rating é null quando o produto não tem avaliações.
create or replace function public.product_review_summary(p_product_id text)
returns table (review_count bigint, average_rating numeric)
language sql
stable
set search_path = public
as $$
  select
    count(*) as review_count,
    round(avg(rating)::numeric, 1) as average_rating
  from public.reviews
  where product_id = p_product_id;
$$;

-- Só o servidor (service_role) chama a função; não expor a anon/authenticated.
revoke execute on function public.product_review_summary(text) from public, anon, authenticated;
grant execute on function public.product_review_summary(text) to service_role;
