-- Financial product data is private: catalog clients must never be able to query purchase costs or fees.
create table private.product_financials (
  product_id uuid primary key references public.products(id) on delete cascade,
  purchase_price_ar bigint not null default 0 check (purchase_price_ar >= 0),
  fees_ar bigint not null default 0 check (fees_ar >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
revoke all on table private.product_financials from public, anon, authenticated;

-- These tables contain customer PII and private unit-cost snapshots. Remove any
-- broad/default grants; authenticated admins retain read access through RLS.
revoke all on table public.orders, public.order_items from public, anon;
grant select on table public.orders, public.order_items to authenticated;

alter table public.orders
  add column if not exists discount_ar bigint not null default 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'orders_discount_ar_nonnegative'
  ) then
    alter table public.orders add constraint orders_discount_ar_nonnegative check (discount_ar >= 0);
  end if;
end
$$;

-- NULL snapshots mean the historical product cost was not known when that order was placed.
alter table public.order_items
  add column if not exists unit_purchase_cost_ar bigint,
  add column if not exists unit_fees_ar bigint,
  add column if not exists line_discount_ar bigint not null default 0;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'order_items_unit_purchase_cost_nonnegative') then
    alter table public.order_items add constraint order_items_unit_purchase_cost_nonnegative
      check (unit_purchase_cost_ar is null or unit_purchase_cost_ar >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'order_items_unit_fees_nonnegative') then
    alter table public.order_items add constraint order_items_unit_fees_nonnegative
      check (unit_fees_ar is null or unit_fees_ar >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'order_items_line_discount_nonnegative') then
    alter table public.order_items add constraint order_items_line_discount_nonnegative
      check (line_discount_ar >= 0);
  end if;
end
$$;

create or replace function public.admin_list_product_financials()
returns table(product_id uuid, purchase_price_ar bigint, fees_ar bigint, costs_configured boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Accès réservé à l’administration';
  end if;
  return query
    select p.id,
           coalesce(f.purchase_price_ar, 0),
           coalesce(f.fees_ar, 0),
           (f.product_id is not null)
      from public.products p
      left join private.product_financials f on f.product_id = p.id;
end;
$$;
revoke all on function public.admin_list_product_financials() from public, anon;
grant execute on function public.admin_list_product_financials() to authenticated;

create or replace function public.admin_set_product_financials(
  p_product_id uuid,
  p_purchase_price_ar bigint,
  p_fees_ar bigint
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Accès réservé à l’administration';
  end if;
  if p_product_id is null or p_purchase_price_ar is null or p_purchase_price_ar < 0
     or p_fees_ar is null or p_fees_ar < 0 then
    raise exception 'Les coûts doivent être des montants positifs ou nuls';
  end if;
  if not exists (select 1 from public.products p where p.id = p_product_id) then
    raise exception 'Article introuvable';
  end if;
  insert into private.product_financials as current_costs (product_id, purchase_price_ar, fees_ar)
    values (p_product_id, p_purchase_price_ar, p_fees_ar)
  on conflict (product_id) do update
    set purchase_price_ar = excluded.purchase_price_ar,
        fees_ar = excluded.fees_ar,
        updated_at = now();
  return true;
end;
$$;
revoke all on function public.admin_set_product_financials(uuid, bigint, bigint) from public, anon;
grant execute on function public.admin_set_product_financials(uuid, bigint, bigint) to authenticated;

create or replace function public.admin_product_financial_report()
returns table(
  product_id uuid,
  product_name text,
  purchase_price_ar bigint,
  fees_ar bigint,
  costs_configured boolean,
  stock integer,
  price_ar bigint,
  inventory_purchase_ar bigint,
  inventory_fees_ar bigint,
  inventory_sale_ar bigint,
  inventory_margin_ar bigint,
  sold_quantity bigint,
  sales_gross_ar bigint,
  discount_allocated_ar bigint,
  sales_net_ar bigint,
  known_sales_revenue_ar bigint,
  known_sales_margin_ar bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Accès réservé à l’administration';
  end if;
  return query
  with item_lines as (
    select oi.product_id,
           oi.quantity,
           oi.line_total_ar,
           oi.line_discount_ar as discount_share_ar,
           oi.unit_purchase_cost_ar,
           oi.unit_fees_ar
      from public.order_items oi
      join public.orders o on o.id = oi.order_id
     where o.status <> 'cancelled'
       and oi.product_id is not null
  ), sales as (
    select il.product_id,
           sum(il.quantity)::bigint as sold_quantity,
           sum(il.line_total_ar)::bigint as sales_gross_ar,
           sum(coalesce(il.discount_share_ar, 0))::bigint as discount_allocated_ar,
           sum(il.line_total_ar - coalesce(il.discount_share_ar, 0))::bigint as sales_net_ar,
           sum(il.line_total_ar - coalesce(il.discount_share_ar, 0))
             filter (where il.unit_purchase_cost_ar is not null and il.unit_fees_ar is not null)::bigint as known_sales_revenue_ar,
           sum((il.unit_purchase_cost_ar + il.unit_fees_ar) * il.quantity)
             filter (where il.unit_purchase_cost_ar is not null and il.unit_fees_ar is not null)::bigint as known_sales_cost_ar
      from item_lines il
     group by il.product_id
  )
  select p.id,
         p.name,
         coalesce(f.purchase_price_ar, 0),
         coalesce(f.fees_ar, 0),
         (f.product_id is not null),
         p.stock,
         p.price_ar,
         case when f.product_id is null then null else f.purchase_price_ar * p.stock end,
         case when f.product_id is null then null else f.fees_ar * p.stock end,
         p.price_ar * p.stock,
         case when f.product_id is null then null else (p.price_ar - f.purchase_price_ar - f.fees_ar) * p.stock end,
         coalesce(s.sold_quantity, 0),
         coalesce(s.sales_gross_ar, 0),
         coalesce(s.discount_allocated_ar, 0),
         coalesce(s.sales_net_ar, 0),
         s.known_sales_revenue_ar,
         case when s.known_sales_revenue_ar is null then null
              else s.known_sales_revenue_ar - s.known_sales_cost_ar end
    from public.products p
    left join private.product_financials f on f.product_id = p.id
    left join sales s on s.product_id = p.id
   order by p.name;
end;
$$;
revoke all on function public.admin_product_financial_report() from public, anon;
grant execute on function public.admin_product_financial_report() to authenticated;

create or replace function public.admin_financial_summary()
returns table(
  non_cancelled_order_count bigint,
  sales_gross_ar bigint,
  discounts_ar bigint,
  sales_net_ar bigint,
  known_sales_revenue_ar bigint,
  known_purchase_cost_ar bigint,
  known_fees_ar bigint,
  known_sales_margin_ar bigint,
  costed_stock_products bigint,
  uncosted_stock_products bigint,
  inventory_purchase_ar bigint,
  inventory_fees_ar bigint,
  inventory_sale_ar bigint,
  inventory_margin_ar bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Accès réservé à l’administration';
  end if;
  return query
  with order_totals as (
    select count(*)::bigint as order_count,
           coalesce(sum(o.subtotal_ar), 0)::bigint as gross_ar,
           coalesce(sum(o.discount_ar), 0)::bigint as discounts_ar,
           coalesce(sum(o.subtotal_ar - o.discount_ar), 0)::bigint as net_ar
      from public.orders o
     where o.status <> 'cancelled'
  ), item_totals as (
    select coalesce(sum(oi.line_total_ar - oi.line_discount_ar)
             filter (where oi.unit_purchase_cost_ar is not null and oi.unit_fees_ar is not null), 0)::bigint as known_revenue_ar,
           coalesce(sum(oi.unit_purchase_cost_ar * oi.quantity)
             filter (where oi.unit_purchase_cost_ar is not null and oi.unit_fees_ar is not null), 0)::bigint as known_purchase_ar,
           coalesce(sum(oi.unit_fees_ar * oi.quantity)
             filter (where oi.unit_purchase_cost_ar is not null and oi.unit_fees_ar is not null), 0)::bigint as known_fees_ar
      from public.order_items oi
      join public.orders o on o.id = oi.order_id
     where o.status <> 'cancelled'
  ), inventory as (
    select count(*) filter (where f.product_id is not null and p.stock > 0)::bigint as costed_stock_count,
           count(*) filter (where f.product_id is null and p.stock > 0)::bigint as uncosted_stock_count,
           coalesce(sum(f.purchase_price_ar * p.stock) filter (where f.product_id is not null), 0)::bigint as purchase_ar,
           coalesce(sum(f.fees_ar * p.stock) filter (where f.product_id is not null), 0)::bigint as fees_ar,
           coalesce(sum(p.price_ar * p.stock), 0)::bigint as sale_ar,
           coalesce(sum((p.price_ar - f.purchase_price_ar - f.fees_ar) * p.stock)
             filter (where f.product_id is not null), 0)::bigint as margin_ar
      from public.products p
      left join private.product_financials f on f.product_id = p.id
  )
  select ot.order_count,
         ot.gross_ar,
         ot.discounts_ar,
         ot.net_ar,
         it.known_revenue_ar,
         it.known_purchase_ar,
         it.known_fees_ar,
         it.known_revenue_ar - it.known_purchase_ar - it.known_fees_ar,
         inv.costed_stock_count,
         inv.uncosted_stock_count,
         inv.purchase_ar,
         inv.fees_ar,
         inv.sale_ar,
         inv.margin_ar
    from order_totals ot
    cross join item_totals it
    cross join inventory inv;
end;
$$;
revoke all on function public.admin_financial_summary() from public, anon;
grant execute on function public.admin_financial_summary() to authenticated;

-- Apply the volume promotion at the trusted database boundary. Legacy bank-transfer
-- orders remain readable, but new guest checkouts can only use Mobile Money or cash.
drop function if exists public.place_order(jsonb, jsonb, jsonb);
create function public.place_order(p_customer jsonb, p_delivery jsonb, p_cart jsonb)
returns table(
  order_id uuid,
  order_code text,
  subtotal_ar bigint,
  deposit_due_ar bigint,
  shipping_fee_ar bigint,
  total_ar bigint,
  shipping_quote_pending boolean,
  discount_ar bigint
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty integer;
  v_line_index bigint;
  v_item_count integer := 0;
  v_subtotal bigint := 0;
  v_discount bigint := 0;
  v_line_discount bigint := 0;
  v_allocated_discount bigint := 0;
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
  if exists (
    select 1 from jsonb_array_elements(p_cart) as cart_line(value)
     group by cart_line.value ->> 'product_id'
    having count(*) > 1
  ) then
    raise exception 'Un même article apparaît plusieurs fois dans le panier';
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
  if v_delivery_type <> 'pickup'
     and (length(v_address) not between 4 and 250 or length(v_city) not between 2 and 100 or length(v_region) > 100) then
    raise exception 'Adresse de livraison invalide';
  end if;
  if v_delivery_type = 'pickup' then
    v_address := 'Récupération gratuite';
    v_city := 'À convenir';
    v_region := '';
  end if;
  if v_customer_email is not null and length(v_customer_email) > 200 then
    raise exception 'Adresse e-mail invalide';
  end if;
  if v_payment_method not in ('mobile_money', 'cash') then
    raise exception 'Choisissez Mobile Money ou espèces';
  end if;
  if v_delivery_type = 'pickup' then
    v_shipping := 0;
    v_provider := null;
  elsif v_delivery_type = 'tana' then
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
    v_item_count := v_item_count + v_qty;
    v_subtotal := v_subtotal + (v_product.price_ar * v_qty);
  end loop;

  if v_item_count >= 3 and v_subtotal > 100000 then
    v_discount := round(v_subtotal * 0.05)::bigint;
  end if;
  v_deposit := round((v_subtotal - v_discount) * 0.30)::bigint;
  v_total := v_subtotal - v_discount + v_shipping;
  v_order_code := 'MS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));

  insert into public.orders (
    order_code, customer_name, customer_phone, customer_email, payment_method,
    delivery_type, delivery_address, city, region, delivery_provider,
    shipping_fee_ar, shipping_quote_pending, subtotal_ar, discount_ar, deposit_due_ar, total_ar
  ) values (
    v_order_code, v_customer_name, v_customer_phone, v_customer_email, v_payment_method,
    v_delivery_type, v_address, v_city, v_region, v_provider,
    v_shipping, v_quote_pending, v_subtotal, v_discount, v_deposit, v_total
  ) returning id into v_order_id;

  for v_item, v_line_index in
    select cart_line.value, cart_line.ordinality
      from jsonb_array_elements(p_cart) with ordinality as cart_line(value, ordinality)
     order by cart_line.ordinality
  loop
    v_qty := (v_item ->> 'quantity')::integer;
    select * into v_product from public.products where id = (v_item ->> 'product_id')::uuid;
    if v_discount = 0 then
      v_line_discount := 0;
    elsif v_line_index = jsonb_array_length(p_cart) then
      v_line_discount := v_discount - v_allocated_discount;
    else
      v_line_discount := trunc((v_product.price_ar * v_qty)::numeric * v_discount / v_subtotal)::bigint;
    end if;
    v_allocated_discount := v_allocated_discount + v_line_discount;
    insert into public.order_items (
      order_id, product_id, product_name, unit_price_ar, quantity, line_total_ar,
      unit_purchase_cost_ar, unit_fees_ar, line_discount_ar
    ) values (
      v_order_id, v_product.id, v_product.name, v_product.price_ar, v_qty, v_product.price_ar * v_qty,
      (select f.purchase_price_ar from private.product_financials f where f.product_id = v_product.id),
      (select f.fees_ar from private.product_financials f where f.product_id = v_product.id),
      v_line_discount
    );
    update public.products set stock = stock - v_qty, updated_at = now() where id = v_product.id;
  end loop;

  return query select v_order_id, v_order_code, v_subtotal, v_deposit, v_shipping, v_total, v_quote_pending, v_discount;
end;
$$;
revoke all on function public.place_order(jsonb, jsonb, jsonb) from public, authenticated;
grant execute on function public.place_order(jsonb, jsonb, jsonb) to anon;
