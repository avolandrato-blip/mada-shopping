-- Remplace l’image temporairement invalide de la première version du seed.
update public.products
set image_path = 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=900&q=80', updated_at = now()
where slug in ('statuette-bois-douce', 'plateau-bois-naturel', 'photophore-bois-ajoure')
  and image_path = 'https://images.unsplash.com/photo-1602874801006-e26c37f6e2f6?auto=format&fit=crop&w=900&q=80';
