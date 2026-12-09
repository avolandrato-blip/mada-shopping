# Mise en ligne de Mada Shopping sur Vercel

Le dépôt est configuré pour un build Vite statique avec deux entrées : `index.html` pour les clients et `admin.html` pour l’administration. Vercel lit les paramètres de build dans `vercel.json`.

Dans **Project Settings → Environment Variables**, ajoutez ces variables pour Production, Preview et Development, selon les environnements utilisés :

- `VITE_SUPABASE_URL` — `https://lympeprohmsvywhfwqsz.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY` — la clé publishable du projet Supabase Mada Shopping.

Ces deux valeurs sont destinées au navigateur. Ne mettez jamais une clé `service_role` dans Vercel avec le préfixe `VITE_`, dans le dépôt ou dans le code client. Après leur ajout, relancez un déploiement Vercel.

Le client utilise `/` ; l’administration est accessible sur `/admin` ou `/admin.html`. L’interface admin n’a pas d’inscription publique. Pour le premier accès, créez un utilisateur dans Supabase Auth puis autorisez son adresse exacte dans la liste privée `private.admin_allowlist`. Cette autorisation doit être faite avec l’adresse communiquée par le propriétaire de la boutique. Le formulaire de connexion de la page admin n’accepte que des utilisateurs déjà autorisés.

Les commandes clients n’exigent pas de compte. Le client joint une preuve Mobile Money ou virement à sa commande ; le fichier reste dans le bucket privé `payment-proofs`. L’administration consulte la preuve avec un lien temporaire. Les images de produits et l’image d’accueil sont stockées dans le bucket public `product-images`.
