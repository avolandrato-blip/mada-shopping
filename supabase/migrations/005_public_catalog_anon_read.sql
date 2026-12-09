-- Anonymous shoppers only need active catalog records; keep the admin predicate
-- out of anon policies because anon is intentionally not allowed to execute it.
drop policy if exists categories_read_live_or_admin on public.categories;
create policy categories_read_live on public.categories
for select to anon using (is_active);
create policy categories_read_live_or_admin on public.categories
for select to authenticated using (is_active or (select private.is_admin()));

drop policy if exists products_read_live_or_admin on public.products;
create policy products_read_live on public.products
for select to anon using (is_active);
create policy products_read_live_or_admin on public.products
for select to authenticated using (is_active or (select private.is_admin()));
