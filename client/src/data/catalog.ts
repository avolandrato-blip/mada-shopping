export type Category = {
  slug: string;
  label: string;
  icon: string;
  color: string;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  oldPrice?: number;
  rating: number;
  reviews: number;
  image: string;
  badge?: string;
  description: string;
  seller: string;
  origin: "Création locale" | "Sélection Mada Shopping";
};

export const categories: Category[] = [
  { slug: "mode", label: "Mode & accessoires", icon: "✳", color: "lilac" },
  { slug: "maison", label: "Maison & déco", icon: "⌂", color: "peach" },
  { slug: "tech", label: "Téléphonie & tech", icon: "▣", color: "mint" },
  { slug: "beaute", label: "Beauté & bien-être", icon: "✿", color: "pink" },
  { slug: "cuisine", label: "Cuisine", icon: "◒", color: "yellow" },
  { slug: "enfants", label: "Enfants & jouets", icon: "✦", color: "blue" },
];

export const products: Product[] = [
  {
    id: "p1", slug: "sac-raphia-ravinala", name: "Sac en raphia Ravinala", category: "mode", price: 35000, oldPrice: 42000,
    rating: 4.9, reviews: 28, image: "/images/raffia-tote.jpg", badge: "Fait à Madagascar",
    description: "Un sac en raphia tressé à la main, léger et facile à porter au quotidien. Chaque pièce a ses petites nuances, qui la rendent unique.",
    seller: "Atelier Ravinala", origin: "Création locale",
  },
  {
    id: "p2", slug: "lunettes-soleil-masoandro", name: "Lunettes de soleil Masoandro", category: "mode", price: 18000,
    rating: 4.7, reviews: 16, image: "/images/accessories.jpg", badge: "Petit prix",
    description: "Une monture légère au style intemporel, pensée pour vos sorties ensoleillées. Forme enveloppante et verres teintés.",
    seller: "Boutique officielle", origin: "Sélection Mada Shopping",
  },
  {
    id: "p3", slug: "boucles-fanilo", name: "Boucles d’oreilles Fanilo", category: "beaute", price: 8500,
    rating: 4.8, reviews: 12, image: "/images/jewelry.jpg", badge: "Création locale",
    description: "Des boucles légères et colorées pour donner une touche originale à une tenue simple. Créées en petite série à Antananarivo.",
    seller: "Atelier Fanilo", origin: "Création locale",
  },
  {
    id: "p4", slug: "panier-tresse-tsara", name: "Panier tressé Tsara", category: "maison", price: 27000, oldPrice: 32000,
    rating: 4.9, reviews: 21, image: "/images/malagasy-bags.jpg", badge: "Fait à Madagascar",
    description: "Un panier polyvalent en fibres naturelles, utile pour le rangement ou pour compléter votre décoration intérieure.",
    seller: "Atelier Ravinala", origin: "Création locale",
  },
  {
    id: "p5", slug: "organisateur-maison", name: "Organisateur Maison Zen", category: "maison", price: 22000,
    rating: 4.6, reviews: 9, image: "/images/home-decor.jpg", badge: "Nouveau",
    description: "Une idée simple pour garder vos essentiels à portée de main et apporter une note chaleureuse à votre intérieur.",
    seller: "Boutique officielle", origin: "Sélection Mada Shopping",
  },
  {
    id: "p6", slug: "pochette-tissu-lamba", name: "Pochette tissu Lamba", category: "mode", price: 15000,
    rating: 4.8, reviews: 14, image: "/images/colorful-bags.jpg", badge: "Création locale",
    description: "Une pochette pratique confectionnée dans un tissu coloré d’inspiration malgache. Format compact pour les sorties.",
    seller: "Mada Créations", origin: "Création locale",
  },
  {
    id: "p7", slug: "bracelet-perles-tiana", name: "Bracelet perles Tiana", category: "beaute", price: 12000,
    rating: 4.7, reviews: 11, image: "/images/jewelry.jpg", badge: "À offrir",
    description: "Un bracelet coloré monté à la main, facile à porter seul ou à associer à d’autres bijoux.",
    seller: "Mada Créations", origin: "Création locale",
  },
  {
    id: "p8", slug: "sac-shopping-mena", name: "Cabas tissé Mena", category: "mode", price: 29000,
    rating: 4.8, reviews: 19, image: "/images/malagasy-bags.jpg", badge: "Populaire",
    description: "Un cabas spacieux en fibres tressées avec des poignées confortables. Une pièce du quotidien faite pour durer.",
    seller: "Atelier Ravinala", origin: "Création locale",
  },
];

export const formatPrice = (price: number) => `${new Intl.NumberFormat("fr-FR").format(price)} Ar`;
