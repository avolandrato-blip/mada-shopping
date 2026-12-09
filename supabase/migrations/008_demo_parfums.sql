-- Complément du catalogue de démonstration : parfums et brumes beauté.
-- La catégorie et les produits sont ajoutés uniquement si leurs slugs n'existent pas.

with requested_category(name, slug, description, parent_slug, sort_order) as (
  values ('Parfums', 'beaute-parfums', 'Eaux de parfum, brumes et senteurs pour tous les jours.', 'beaute', 34)
)
insert into public.categories (name, slug, description, parent_id, sort_order, is_active)
select requested.name, requested.slug, requested.description, parent.id, requested.sort_order, true
from requested_category requested
join public.categories parent on parent.slug = requested.parent_slug and parent.parent_id is null
where not exists (
  select 1 from public.categories existing where existing.slug = requested.slug
);

with seed_products(name, slug, description, category_slug, price_ar, compare_at_price_ar, stock, image_path, seller, origin, sort_order) as (
  values
    ('Parfum vanille et ylang-ylang', 'parfum-vanille-ylang-ylang', 'Une senteur douce et solaire inspirée des jardins de Madagascar.', 'beaute-parfums', 48000, 56000, 10, 'https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Composition Madagascar', 3401),
    ('Eau de parfum boisée', 'eau-de-parfum-boisee', 'Une fragrance élégante aux notes chaudes pour les sorties et les cadeaux.', 'beaute-parfums', 62000, 74000, 7, 'https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 3402),
    ('Brume corps fleurie', 'brume-corps-fleurie', 'Une brume légère et fraîche à vaporiser après la douche ou dans la journée.', 'beaute-parfums', 29000, null, 14, 'https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Sélection Madagascar', 3403)
)
insert into public.products (name, slug, description, category_id, price_ar, compare_at_price_ar, stock, image_path, seller, origin, sort_order, is_active)
select seed.name, seed.slug, seed.description, category.id, seed.price_ar, seed.compare_at_price_ar, seed.stock, seed.image_path, seed.seller, seed.origin, seed.sort_order, true
from seed_products seed
join public.categories category on category.slug = seed.category_slug
where not exists (
  select 1 from public.products existing where existing.slug = seed.slug
);
