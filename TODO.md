# TODO — Mada Shopping

- [x] **Deux entrées HTML distinctes** — L’entrée client reste `index.html`. L’entrée d’administration est `admin.html`, sans auto-inscription publique, et Vercel prend en charge `/admin` ainsi que les routes produit et catégorie.
- [x] **Projet Supabase dédié** — Le projet Mada Shopping est séparé de MadaMove. Les tables catalogue, catégories, paramètres boutique, commandes et lignes de commande ont RLS ; les buckets produits (public) et preuves de paiement (privé) sont créés.
- [x] **Boutique client sans compte** — Charger les menus et articles depuis Supabase, rechercher et filtrer le catalogue, consulter une fiche produit, conserver plusieurs articles dans le panier et passer commande sans créer de compte.
- [x] **Acompte et preuve** — Calculer un acompte de 30 % de la valeur des articles ; accepter Mobile Money ou virement manuel et joindre une image ou un PDF de preuve au panier/à la commande.
- [x] **Livraison** — Appliquer 5 000 Ar à Antananarivo ; pour la province, collecter le transporteur Soatrans Colis, COTISSE ou autre et marquer le tarif comme à confirmer.
- [x] **Administration catalogue** — Après connexion admin, ajouter/supprimer des menus et sous-menus, créer/supprimer des articles, gérer descriptions, prix, stock, visibilité et images.
- [x] **Administration des commandes et de la boutique** — Afficher les commandes et leurs preuves privées, changer leur statut, modifier l’image d’accueil et renseigner les instructions Mobile Money/virement.
- [ ] **Premier compte administrateur** — `andrianasolo.ndrato@gmail.com` est autorisée dans `private.admin_allowlist` ; le compte Auth confirmé sans courriel d’activation reste à créer.
- [ ] **Configuration et déploiement Vercel** — Ajouter `VITE_SUPABASE_URL` et la clé publishable dans les variables Vercel, puis déployer. Aucun déploiement Vercel n’a été effectué dans cette session.
- [x] **Publication GitHub Pages** — Construire la boutique et l’entrée admin avec GitHub Actions, déployer `dist/public`, et servir `404.html` comme repli pour les routes client.
- [x] **Catalogue de démonstration et carrousel d’accueil** — Ajouter 19 sous-menus et 57 produits actifs dans Supabase, dont les vêtements, chaussures, soins et parfums, puis afficher ces produits dans un carrousel automatique accessible, utilisable au clavier et au toucher, avec prise en charge de `prefers-reduced-motion`.
- [x] **Navigation des menus** — Rendre chaque menu principal directement cliquable et conserver l’accès à chaque sous-menu sans rechargement de la boutique.
