-- Catalogue de démonstration Mada Shopping.
-- Cette migration ajoute uniquement les sous-menus et produits dont les slugs
-- n'existent pas encore. Les catégories et produits existants sont conservés.

with requested_categories(name, slug, description, parent_slug, sort_order) as (
  values
    ('Rangement', 'maison-rangement', 'Paniers, boîtes et solutions simples pour organiser la maison.', 'maison', 11),
    ('Décoration', 'maison-decoration', 'Objets chaleureux pour personnaliser chaque pièce.', 'maison', 12),
    ('Cuisine', 'maison-cuisine', 'Accessoires utiles pour cuisiner et recevoir au quotidien.', 'maison', 13),
    ('Sacs et accessoires', 'mode-sacs-accessoires', 'Sacs, pochettes et accessoires faciles à porter.', 'mode', 21),
    ('Vêtements', 'mode-vetements', 'Vêtements confortables pour les journées malgaches.', 'mode', 22),
    ('Chaussures', 'mode-chaussures', 'Chaussures décontractées pour tous les jours.', 'mode', 23),
    ('Soins visage', 'beaute-soins-visage', 'Gestes doux et essentiels pour la peau.', 'beaute', 31),
    ('Soins cheveux', 'beaute-soins-cheveux', 'Huiles, baumes et accessoires pour prendre soin des cheveux.', 'beaute', 32),
    ('Bien-être', 'beaute-bien-etre', 'Petits rituels pour ralentir et prendre soin de soi.', 'beaute', 33),
    ('Jouets', 'enfants-jouets', 'Jeux simples et imaginatifs pour les enfants.', 'enfants', 41),
    ('Fournitures scolaires', 'enfants-fournitures-scolaires', 'Essentiels pratiques pour apprendre et créer.', 'enfants', 42),
    ('Accessoires enfants', 'enfants-accessoires', 'Accessoires utiles et colorés pour les petits.', 'enfants', 43),
    ('Audio', 'electronique-audio', 'Écouter sa musique et ses podcasts partout.', 'electronique', 51),
    ('Téléphonie', 'electronique-telephonie', 'Accessoires pratiques pour les téléphones.', 'electronique', 52),
    ('Maison connectée', 'electronique-maison-connectee', 'Petits équipements connectés pour le quotidien.', 'electronique', 53),
    ('Raphia', 'artisanat-raphia', 'Créations tressées et accessoires en raphia.', 'artisanat', 61),
    ('Textile', 'artisanat-textile', 'Pièces tissées et détails textiles faits avec soin.', 'artisanat', 62),
    ('Bois sculpté', 'artisanat-bois-sculpte', 'Objets décoratifs et utiles en bois travaillé.', 'artisanat', 63)
)
insert into public.categories (name, slug, description, parent_id, sort_order, is_active)
select rc.name, rc.slug, rc.description, parent.id, rc.sort_order, true
from requested_categories rc
join public.categories parent on parent.slug = rc.parent_slug and parent.parent_id is null
where not exists (
  select 1 from public.categories existing where existing.slug = rc.slug
);

with seed_products(name, slug, description, category_slug, price_ar, compare_at_price_ar, stock, image_path, seller, origin, sort_order) as (
  values
    ('Panier de rangement tressé', 'panier-rangement-tresse', 'Un panier souple pour ranger plaids, jouets ou linge avec élégance.', 'maison-rangement', 28000, 34000, 12, 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Sélection Madagascar', 1101),
    ('Boîte de rangement en tissu', 'boite-rangement-tissu', 'Une boîte légère avec couvercle pour garder les petits objets à portée de main.', 'maison-rangement', 19000, null, 18, 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 1102),
    ('Organiseur mural naturel', 'organiseur-mural-naturel', 'Un organiseur compact pour les clés, courriers et accessoires du quotidien.', 'maison-rangement', 24000, 29000, 9, 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Sélection Madagascar', 1103),
    ('Coussin coton soleil', 'coussin-coton-soleil', 'Un coussin doux aux tons chaleureux pour le canapé ou la chambre.', 'maison-decoration', 22000, 27000, 15, 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 1201),
    ('Lampe de table en rotin', 'lampe-table-rotin', 'Une lampe douce qui apporte une lumière chaleureuse à un coin lecture.', 'maison-decoration', 68000, 79000, 6, 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 1202),
    ('Vase en céramique terre', 'vase-ceramique-terre', 'Un vase minimal pour fleurs fraîches ou feuillages séchés.', 'maison-decoration', 36000, null, 8, 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 1203),
    ('Bol en céramique artisanale', 'bol-ceramique-artisanale', 'Un bol polyvalent aux formes douces pour le petit déjeuner ou le goûter.', 'maison-cuisine', 18000, 22000, 20, 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 1301),
    ('Plateau en bambou', 'plateau-bambou', 'Un plateau léger pour servir boissons et petites collations.', 'maison-cuisine', 32000, 38000, 11, 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Sélection Madagascar', 1302),
    ('Set de cuillères en bois', 'set-cuilleres-bois', 'Trois cuillères en bois pour cuisiner et présenter les plats.', 'maison-cuisine', 15000, null, 25, 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 1303),

    ('Sac en raphia naturel', 'sac-raphia-naturel-demo', 'Un sac souple et spacieux pour les courses, la plage ou la ville.', 'mode-sacs-accessoires', 42000, 49000, 10, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 2101),
    ('Pochette tissée rayée', 'pochette-tissee-rayee', 'Une pochette légère pour garder téléphone et essentiels bien rangés.', 'mode-sacs-accessoires', 26000, 31000, 13, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 2102),
    ('Chapeau de paille souple', 'chapeau-paille-souple', 'Un chapeau facile à plier pour se protéger du soleil avec style.', 'mode-sacs-accessoires', 30000, null, 8, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Sélection Madagascar', 2103),
    ('Chemise en coton légère', 'chemise-coton-legere-demo', 'Une chemise respirante à porter au travail comme en week-end.', 'mode-vetements', 59000, 69000, 7, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 2201),
    ('Robe longue imprimée', 'robe-longue-imprimee', 'Une robe fluide et colorée pour les journées ensoleillées.', 'mode-vetements', 72000, 85000, 6, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Sélection Madagascar', 2202),
    ('Pantalon en toile confortable', 'pantalon-toile-confortable', 'Un pantalon souple à la coupe facile pour bouger toute la journée.', 'mode-vetements', 64000, null, 9, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 2203),
    ('Sandales en cuir souple', 'sandales-cuir-souple-demo', 'Des sandales simples et confortables pour les sorties quotidiennes.', 'mode-chaussures', 55000, 65000, 8, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 2301),
    ('Baskets en toile urbaine', 'baskets-toile-urbaine', 'Une paire légère pour accompagner les trajets et les loisirs.', 'mode-chaussures', 78000, 89000, 5, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 2302),
    ('Mules tressées du quotidien', 'mules-tressees-quotidien', 'Des mules faciles à enfiler avec une finition tressée naturelle.', 'mode-chaussures', 47000, null, 10, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Sélection Madagascar', 2303),

    ('Savon doux au moringa', 'savon-doux-moringa', 'Un savon solide délicat pour nettoyer la peau sans la dessécher.', 'beaute-soins-visage', 9000, 11000, 22, 'https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 3101),
    ('Huile visage au ravintsara', 'huile-visage-ravintsara', 'Une huile légère à utiliser le soir pour un rituel simple et apaisant.', 'beaute-soins-visage', 24000, 29000, 12, 'https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Sélection Madagascar', 3102),
    ('Sérum hydratant à laloe', 'serum-hydratant-aloe', 'Un sérum frais pour apporter confort et souplesse à la peau.', 'beaute-soins-visage', 32000, null, 8, 'https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 3103),
    ('Huile cheveux coco', 'huile-cheveux-coco', 'Une huile nourrissante pour les longueurs et les pointes sèches.', 'beaute-soins-cheveux', 18000, 22000, 16, 'https://images.unsplash.com/photo-1596755389378-c31d21fd1273?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Sélection Madagascar', 3201),
    ('Baume karité pour les pointes', 'baume-karite-pointes', 'Un baume riche à appliquer en petite quantité sur les cheveux.', 'beaute-soins-cheveux', 21000, null, 11, 'https://images.unsplash.com/photo-1596755389378-c31d21fd1273?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 3202),
    ('Peigne en bois à dents larges', 'peigne-bois-dents-larges', 'Un peigne doux pour démêler sans tirer les cheveux.', 'beaute-soins-cheveux', 12000, 15000, 20, 'https://images.unsplash.com/photo-1596755389378-c31d21fd1273?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 3203),
    ('Bougie soja vanille', 'bougie-soja-vanille', 'Une petite bougie parfumée pour créer une ambiance douce à la maison.', 'beaute-bien-etre', 27000, 32000, 9, 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 3301),
    ('Serviette coton douceur', 'serviette-coton-douceur', 'Une serviette moelleuse pour accompagner les moments de soin.', 'beaute-bien-etre', 23000, null, 14, 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 3302),
    ('Masque repos lavable', 'masque-repos-lavable', 'Un masque confortable pour se créer une pause calme, à la maison ou en voyage.', 'beaute-bien-etre', 14000, 17000, 18, 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 3303),

    ('Puzzle en bois animaux', 'puzzle-bois-animaux', 'Un puzzle coloré pour découvrir les animaux en s amusant.', 'enfants-jouets', 26000, 31000, 10, 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 4101),
    ('Jeu d empilage couleurs', 'jeu-empilage-couleurs', 'Un jeu de pièces à empiler pour développer la coordination des petites mains.', 'enfants-jouets', 29000, 35000, 8, 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 4102),
    ('Peluche lémurien douce', 'peluche-lemurien-douce', 'Une peluche toute douce pour les câlins et les histoires du soir.', 'enfants-jouets', 34000, null, 7, 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Sélection Madagascar', 4103),
    ('Set de crayons de couleur', 'set-crayons-couleur', 'Douze crayons pour dessiner, colorier et inventer des histoires.', 'enfants-fournitures-scolaires', 11000, 14000, 25, 'https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 4201),
    ('Trousse en toile simple', 'trousse-toile-simple', 'Une trousse solide pour crayons, stylos et petits trésors.', 'enfants-fournitures-scolaires', 15000, 18000, 17, 'https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 4202),
    ('Cahier couverture kraft', 'cahier-couverture-kraft', 'Un cahier à emporter en classe pour écrire, dessiner et réviser.', 'enfants-fournitures-scolaires', 8000, null, 25, 'https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 4203),
    ('Sac à dos léger enfant', 'sac-a-dos-leger-enfant', 'Un petit sac confortable pour la maternelle, les sorties et les activités.', 'enfants-accessoires', 46000, 54000, 9, 'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 4301),
    ('Gourde inox enfant', 'gourde-inox-enfant', 'Une gourde pratique pour garder une boisson à portée de main.', 'enfants-accessoires', 28000, 34000, 13, 'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 4302),
    ('Casquette coton enfant', 'casquette-coton-enfant', 'Une casquette légère pour les journées ensoleillées.', 'enfants-accessoires', 19000, null, 12, 'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Sélection Madagascar', 4303),

    ('Écouteurs sans fil compacts', 'ecouteurs-sans-fil-compacts', 'Des écouteurs simples pour écouter musique et appels au quotidien.', 'electronique-audio', 89000, 105000, 8, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 5101),
    ('Enceinte portable compacte', 'enceinte-portable-compacte', 'Une petite enceinte facile à déplacer pour partager un son chaleureux.', 'electronique-audio', 115000, 135000, 5, 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 5102),
    ('Casque filaire confort', 'casque-filaire-confort', 'Un casque filaire confortable pour travailler ou regarder des vidéos.', 'electronique-audio', 72000, null, 9, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 5103),
    ('Batterie externe 10 000 mAh', 'batterie-externe-10000', 'Une réserve d énergie pratique pour les journées loin d une prise.', 'electronique-telephonie', 98000, 115000, 7, 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 5201),
    ('Câble USB-C tressé', 'cable-usbc-tresse', 'Un câble renforcé pour recharger les appareils compatibles.', 'electronique-telephonie', 22000, 27000, 20, 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 5202),
    ('Support téléphone de bureau', 'support-telephone-bureau', 'Un support stable pour garder le téléphone visible pendant la journée.', 'electronique-telephonie', 26000, null, 15, 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 5203),
    ('Lampe LED tactile', 'lampe-led-tactile', 'Une lampe compacte avec intensité réglable pour le bureau ou la table de nuit.', 'electronique-maison-connectee', 68000, 82000, 6, 'https://images.unsplash.com/photo-1558008258-3256797b43f3?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 5301),
    ('Prise connectée compacte', 'prise-connectee-compacte', 'Un accessoire connecté pour programmer simplement un appareil du quotidien.', 'electronique-maison-connectee', 59000, 69000, 8, 'https://images.unsplash.com/photo-1558008258-3256797b43f3?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 5302),
    ('Veilleuse à capteur', 'veilleuse-a-capteur', 'Une petite lumière automatique pour les passages nocturnes.', 'electronique-maison-connectee', 45000, null, 11, 'https://images.unsplash.com/photo-1558008258-3256797b43f3?auto=format&fit=crop&w=900&q=80', 'Mada Shopping', 'Importation sélectionnée', 5303),

    ('Panier de marché en raphia', 'panier-marche-raphia', 'Un panier tressé à la main pour les courses et les sorties.', 'artisanat-raphia', 38000, 45000, 10, 'https://images.unsplash.com/photo-1528698827591-e19ccd7bc23d?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 6101),
    ('Dessous de plat rond', 'dessous-plat-rond', 'Un dessous de plat naturel qui protège la table avec une jolie texture.', 'artisanat-raphia', 16000, 19000, 22, 'https://images.unsplash.com/photo-1528698827591-e19ccd7bc23d?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 6102),
    ('Pochette en raphia tressé', 'pochette-raphia-tresse', 'Une pochette légère aux fibres naturelles pour les petits essentiels.', 'artisanat-raphia', 29000, null, 12, 'https://images.unsplash.com/photo-1528698827591-e19ccd7bc23d?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 6103),
    ('Étole en coton tissé', 'etole-coton-tisse', 'Une étole souple et facile à porter quand la soirée se rafraîchit.', 'artisanat-textile', 52000, 62000, 7, 'https://images.unsplash.com/photo-1544967082-d9d25d867d66?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 6201),
    ('Coussin motifs géométriques', 'coussin-motifs-geometriques', 'Un coussin tissé pour donner du relief à une pièce de vie.', 'artisanat-textile', 34000, 40000, 8, 'https://images.unsplash.com/photo-1544967082-d9d25d867d66?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 6202),
    ('Chemin de table tissé', 'chemin-table-tisse', 'Un chemin de table naturel pour recevoir avec simplicité.', 'artisanat-textile', 41000, null, 6, 'https://images.unsplash.com/photo-1544967082-d9d25d867d66?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 6203),
    ('Statuette en bois douce', 'statuette-bois-douce', 'Une petite forme sculptée pour décorer une étagère ou un bureau.', 'artisanat-bois-sculpte', 47000, 56000, 5, 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 6301),
    ('Plateau en bois naturel', 'plateau-bois-naturel', 'Un plateau décoratif et pratique aux bords légèrement relevés.', 'artisanat-bois-sculpte', 58000, 68000, 7, 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 6302),
    ('Photophore en bois ajouré', 'photophore-bois-ajoure', 'Un photophore qui diffuse une lumière douce sur une table ou une console.', 'artisanat-bois-sculpte', 31000, null, 9, 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=900&q=80', 'Créateurs sélectionnés', 'Fait main', 6303)
)
insert into public.products (name, slug, description, category_id, price_ar, compare_at_price_ar, stock, image_path, seller, origin, sort_order, is_active)
select sp.name, sp.slug, sp.description, category.id, sp.price_ar, sp.compare_at_price_ar, sp.stock, sp.image_path, sp.seller, sp.origin, sp.sort_order, true
from seed_products sp
join public.categories category on category.slug = sp.category_slug
where not exists (
  select 1 from public.products existing where existing.slug = sp.slug
);
