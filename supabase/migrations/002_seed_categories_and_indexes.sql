create index if not exists categories_parent_id_idx on public.categories (parent_id);
create index if not exists order_items_product_id_idx on public.order_items (product_id);

insert into public.categories (name, slug, description, parent_id, sort_order, is_active)
values
  ('Maison', 'maison', 'Objets et essentiels pour la maison', null, 10, true),
  ('Mode', 'mode', 'Vêtements, accessoires et style', null, 20, true),
  ('Beauté', 'beaute', 'Soin et beauté au quotidien', null, 30, true),
  ('Enfants', 'enfants', 'Articles pour enfants et famille', null, 40, true),
  ('Électronique', 'electronique', 'Accessoires et petits équipements électroniques', null, 50, true),
  ('Artisanat', 'artisanat', 'Créations et produits artisanaux de Madagascar', null, 60, true)
on conflict (slug) do nothing;
