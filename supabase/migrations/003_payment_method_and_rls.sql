alter table public.orders
  add column if not exists payment_method text not null default 'mobile_money'
  check (payment_method in ('mobile_money', 'bank_transfer'));

-- Separate write policies from public-read policies to avoid duplicate SELECT policy evaluation.
drop policy if exists categories_admin_write on public.categories;
create policy categories_admin_insert on public.categories
for insert to authenticated with check ((select private.is_admin()));
create policy categories_admin_update on public.categories
for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy categories_admin_delete on public.categories
for delete to authenticated using ((select private.is_admin()));

drop policy if exists products_admin_write on public.products;
create policy products_admin_insert on public.products
for insert to authenticated with check ((select private.is_admin()));
create policy products_admin_update on public.products
for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy products_admin_delete on public.products
for delete to authenticated using ((select private.is_admin()));

drop policy if exists settings_admin_write on public.store_settings;
create policy settings_admin_insert on public.store_settings
for insert to authenticated with check ((select private.is_admin()));
create policy settings_admin_update on public.store_settings
for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy settings_admin_delete on public.store_settings
for delete to authenticated using ((select private.is_admin()));

create or replace function public.place_order(p_customer jsonb, p_delivery jsonb, p_cart jsonb)
returns table(order_id uuid, order_code text, subtotal_ar bigint, deposit_due_ar bigint, shipping_fee_ar bigint, total_ar bigint, shipping_quote_pending boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty integer;
  v_subtotal bigint := 0;
  v_shipping bigint := 0;
  v_total bigint;
  v_deposit bigint;
  v_order_id uuid;
  v_order_code text;
  v_delivery_type text;
  v_provider text;
  v_payment_method text;
  v_customer_name text;
  v_customer_phone text;
  v_customer_email text;
  v_address text;
  v_city text;
  v_region text;
  v_quote_pending boolean := false;
begin
  if p_customer is null or jsonb_typeof(p_customer) <> 'object' then
    raise exception 'Informations client manquantes';
  end if;
  if p_delivery is null or jsonb_typeof(p_delivery) <> 'object' then
    raise exception 'Informations de livraison manquantes';
  end if;
  if p_cart is null or jsonb_typeof(p_cart) <> 'array' or jsonb_array_length(p_cart) < 1 or jsonb_array_length(p_cart) > 30 then
    raise exception 'Panier invalide';
  end if;

  v_customer_name := trim(coalesce(p_customer ->> 'name', ''));
  v_customer_phone := trim(coalesce(p_customer ->> 'phone', ''));
  v_customer_email := nullif(trim(coalesce(p_customer ->> 'email', '')), '');
  v_payment_method := lower(trim(coalesce(p_customer ->> 'payment_method', 'mobile_money')));
  v_address := trim(coalesce(p_delivery ->> 'address', ''));
  v_city := trim(coalesce(p_delivery ->> 'city', ''));
  v_region := trim(coalesce(p_delivery ->> 'region', ''));
  v_delivery_type := lower(trim(coalesce(p_delivery ->> 'type', '')));
  v_provider := nullif(lower(trim(coalesce(p_delivery ->> 'provider', ''))), '');

  if length(v_customer_name) not between 2 and 120 or length(v_customer_phone) not between 6 and 40 then
    raise exception 'Nom ou téléphone invalide';
  end if;
  if length(v_address) not between 4 and 250 or length(v_city) not between 2 and 100 or length(v_region) > 100 then
    raise exception 'Adresse de livraison invalide';
  end if;
  if v_customer_email is not null and length(v_customer_email) > 200 then
    raise exception 'Adresse e-mail invalide';
  end if;
  if v_payment_method not in ('mobile_money', 'bank_transfer') then
    raise exception 'Choisissez Mobile Money ou virement bancaire';
  end if;
  if v_delivery_type = 'tana' then
    v_shipping := 5000;
    v_provider := null;
  elsif v_delivery_type = 'province' then
    if v_provider not in ('soatrans', 'cotisse', 'autre') then
      raise exception 'Choisissez un transporteur pour la province';
    end if;
    v_shipping := 0;
    v_quote_pending := true;
  else
    raise exception 'Type de livraison invalide';
  end if;

  for v_item in select value from jsonb_array_elements(p_cart)
  loop
    v_qty := coalesce((v_item ->> 'quantity')::integer, 0);
    if v_qty < 1 or v_qty > 50 then
      raise exception 'Quantité invalide';
    end if;
    select * into v_product from public.products
      where id = (v_item ->> 'product_id')::uuid and is_active = true
      for update;
    if not found then
      raise exception 'Un produit du panier n’est plus disponible';
    end if;
    if v_product.stock < v_qty then
      raise exception 'Stock insuffisant pour %', v_product.name;
    end if;
    v_subtotal := v_subtotal + (v_product.price_ar * v_qty);
  end loop;

  v_deposit := round(v_subtotal * 0.30)::bigint;
  v_total := v_subtotal + v_shipping;
  v_order_code := 'MS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));

  insert into public.orders (
    order_code, customer_name, customer_phone, customer_email, payment_method,
    delivery_type, delivery_address, city, region, delivery_provider,
    shipping_fee_ar, shipping_quote_pending, subtotal_ar, deposit_due_ar, total_ar
  ) values (
    v_order_code, v_customer_name, v_customer_phone, v_customer_email, v_payment_method,
    v_delivery_type, v_address, v_city, v_region, v_provider,
    v_shipping, v_quote_pending, v_subtotal, v_deposit, v_total
  ) returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_cart)
  loop
    v_qty := (v_item ->> 'quantity')::integer;
    select * into v_product from public.products where id = (v_item ->> 'product_id')::uuid;
    insert into public.order_items (order_id, product_id, product_name, unit_price_ar, quantity, line_total_ar)
      values (v_order_id, v_product.id, v_product.name, v_product.price_ar, v_qty, v_product.price_ar * v_qty);
    update public.products set stock = stock - v_qty, updated_at = now() where id = v_product.id;
  end loop;

  return query select v_order_id, v_order_code, v_subtotal, v_deposit, v_shipping, v_total, v_quote_pending;
end;
$$;
revoke all on function public.place_order(jsonb, jsonb, jsonb) from public;
grant execute on function public.place_order(jsonb, jsonb, jsonb) to anon, authenticated;
