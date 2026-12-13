-- Configurable content for the storefront's "Trouvailles du moment" section.
alter table public.store_settings
  add column if not exists featured_title text not null default 'Nos trouvailles du moment',
  add column if not exists featured_description text not null default 'Une sélection de produits actifs, à découvrir au fil des envies.',
  add column if not exists featured_product_ids uuid[] not null default '{}'::uuid[];

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'store_settings_featured_title_length') then
    alter table public.store_settings add constraint store_settings_featured_title_length
      check (length(trim(featured_title)) between 1 and 100);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'store_settings_featured_description_length') then
    alter table public.store_settings add constraint store_settings_featured_description_length
      check (length(featured_description) <= 240);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'store_settings_featured_products_limit') then
    alter table public.store_settings add constraint store_settings_featured_products_limit
      check (cardinality(featured_product_ids) <= 12);
  end if;
end
$$;
