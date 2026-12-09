create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;
grant usage on schema private to anon;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 100),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null default '',
  parent_id uuid references public.categories(id) on delete set null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  price_ar bigint not null check (price_ar >= 0),
  sort_order integer not null default 0,
  compare_at_price_ar bigint check (compare_at_price_ar is null or compare_at_price_ar >= price_ar),
  stock integer not null default 0 check (stock >= 0),
  image_path text not null default '',
  seller text not null default 'Mada Shopping',
  origin text not null default 'Sélection Mada Shopping',
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_active_category_idx on public.products (category_id, is_active, sort_order);

create table public.store_settings (
  id boolean primary key default true check (id),
  home_hero_image text not null default '',
  mobile_money_instructions text not null default '',
  bank_transfer_instructions text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.store_settings (id) values (true) on conflict (id) do nothing;

create table private.admin_allowlist (
  email text primary key check (email = lower(trim(email))),
  created_at timestamptz not null default now()
);
revoke all on private.admin_allowlist from public, anon, authenticated;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  delivery_type text not null check (delivery_type in ('tana', 'province')),
  delivery_address text not null,
  city text not null,
  region text not null default '',
  delivery_provider text check (delivery_provider is null or delivery_provider in ('soatrans', 'cotisse', 'autre')),
  shipping_fee_ar bigint not null default 0 check (shipping_fee_ar >= 0),
  shipping_quote_pending boolean not null default false,
  subtotal_ar bigint not null check (subtotal_ar >= 0),
  deposit_due_ar bigint not null check (deposit_due_ar >= 0),
  total_ar bigint not null check (total_ar >= 0),
  status text not null default 'awaiting_deposit' check (status in ('awaiting_deposit', 'proof_submitted', 'deposit_verified', 'preparing', 'shipped', 'delivered', 'cancelled')),
  payment_proof_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_created_at_idx on public.orders (created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price_ar bigint not null check (unit_price_ar >= 0),
  quantity integer not null check (quantity > 0),
  line_total_ar bigint not null check (line_total_ar >= 0)
);
create index order_items_order_id_idx on public.order_items (order_id);

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and exists (
      select 1 from private.admin_allowlist a
      where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
    );
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

create or replace function public.is_current_user_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$ select private.is_admin(); $$;
revoke all on function public.is_current_user_admin() from public, anon;
grant execute on function public.is_current_user_admin() to authenticated;

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.store_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

grant select on public.categories, public.products, public.store_settings to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.store_settings to authenticated;
grant select on public.orders, public.order_items to authenticated;

grant usage, select on all sequences in schema public to anon, authenticated;

create policy categories_read_live_or_admin on public.categories
for select to anon, authenticated using (is_active or (select private.is_admin()));
create policy categories_admin_write on public.categories
for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create policy products_read_live_or_admin on public.products
for select to anon, authenticated using (is_active or (select private.is_admin()));
create policy products_admin_write on public.products
for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create policy settings_read_public on public.store_settings
for select to anon, authenticated using (true);
create policy settings_admin_write on public.store_settings
for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create policy orders_admin_read on public.orders
for select to authenticated using ((select private.is_admin()));
create policy order_items_admin_read on public.order_items
for select to authenticated using ((select private.is_admin()));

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
    order_code, customer_name, customer_phone, customer_email,
    delivery_type, delivery_address, city, region, delivery_provider,
    shipping_fee_ar, shipping_quote_pending, subtotal_ar, deposit_due_ar, total_ar
  ) values (
    v_order_code, v_customer_name, v_customer_phone, v_customer_email,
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

create or replace function private.can_upload_order_proof(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_order_id uuid;
begin
  if p_name is null or p_name !~ '^[0-9a-fA-F-]{36}/[A-Za-z0-9][A-Za-z0-9._-]{0,180}$' then
    return false;
  end if;
  v_order_id := split_part(p_name, '/', 1)::uuid;
  return exists (
    select 1 from public.orders o
    where o.id = v_order_id and o.status = 'awaiting_deposit' and o.payment_proof_path is null
  );
end;
$$;
revoke all on function private.can_upload_order_proof(text) from public;
grant execute on function private.can_upload_order_proof(text) to anon, authenticated;

create or replace function public.attach_payment_proof(p_order_id uuid, p_object_name text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if split_part(coalesce(p_object_name, ''), '/', 1) <> p_order_id::text then
    raise exception 'Référence de preuve invalide';
  end if;
  if not private.can_upload_order_proof(p_object_name) then
    raise exception 'Commande ou fichier invalide';
  end if;
  if not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'payment-proofs' and o.name = p_object_name
  ) then
    raise exception 'Fichier de preuve introuvable';
  end if;
  update public.orders set payment_proof_path = p_object_name, status = 'proof_submitted', updated_at = now()
    where id = p_order_id and status = 'awaiting_deposit' and payment_proof_path is null;
  if not found then
    raise exception 'La preuve ne peut pas être ajoutée à cette commande';
  end if;
  return true;
end;
$$;
revoke all on function public.attach_payment_proof(uuid, text) from public;
grant execute on function public.attach_payment_proof(uuid, text) to anon, authenticated;

create or replace function public.admin_set_order_status(p_order_id uuid, p_status text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old_status text;
  v_line record;
begin
  if not private.is_admin() then
    raise exception 'Accès réservé à l’administration';
  end if;
  if p_status not in ('awaiting_deposit', 'proof_submitted', 'deposit_verified', 'preparing', 'shipped', 'delivered', 'cancelled') then
    raise exception 'Statut invalide';
  end if;
  select status into v_old_status from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Commande introuvable';
  end if;
  if p_status = 'cancelled' and v_old_status <> 'cancelled' then
    for v_line in select product_id, quantity from public.order_items where order_id = p_order_id and product_id is not null
    loop
      update public.products set stock = stock + v_line.quantity, updated_at = now() where id = v_line.product_id;
    end loop;
  elsif v_old_status = 'cancelled' and p_status <> 'cancelled' then
    raise exception 'Une commande annulée ne peut pas être réactivée';
  end if;
  update public.orders set status = p_status, updated_at = now() where id = p_order_id;
  return true;
end;
$$;
revoke all on function public.admin_set_order_status(uuid, text) from public, anon;
grant execute on function public.admin_set_order_status(uuid, text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('payment-proofs', 'payment-proofs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy product_images_public_read on storage.objects
for select to anon, authenticated using (bucket_id = 'product-images');
create policy product_images_admin_insert on storage.objects
for insert to authenticated with check (bucket_id = 'product-images' and (select private.is_admin()));
create policy product_images_admin_update on storage.objects
for update to authenticated using (bucket_id = 'product-images' and (select private.is_admin()))
with check (bucket_id = 'product-images' and (select private.is_admin()));
create policy product_images_admin_delete on storage.objects
for delete to authenticated using (bucket_id = 'product-images' and (select private.is_admin()));

create policy payment_proofs_buyer_upload on storage.objects
for insert to anon, authenticated with check (bucket_id = 'payment-proofs' and private.can_upload_order_proof(name));
create policy payment_proofs_admin_read on storage.objects
for select to authenticated using (bucket_id = 'payment-proofs' and (select private.is_admin()));
create policy payment_proofs_admin_delete on storage.objects
for delete to authenticated using (bucket_id = 'payment-proofs' and (select private.is_admin()));
