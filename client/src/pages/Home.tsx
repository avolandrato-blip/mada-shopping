import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, ChevronRight,
  Heart, Menu, Search, ShoppingBag, ShoppingBasket, SlidersHorizontal, Sparkles,
  Store, Truck, X,
} from "lucide-react";
import { categories, formatPrice, products, type Product } from "@/data/catalog";

type HomeProps = { productSlug?: string; categorySlug?: string };

function Brand() {
  return (
    <a className="brand" href="/" aria-label="Mada Shopping, accueil">
      <span className="brand-mark" aria-hidden="true"><span>m</span><i /></span>
      <span className="brand-name">mada<span>shopping</span></span>
    </a>
  );
}

function Header({ search, setSearch, favoriteCount, basketCount }: {
  search: string; setSearch: (value: string) => void; favoriteCount: number; basketCount: number;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [, setLocation] = useLocation();
  return (
    <>
      <div className="announcement"><span>LES BONNES TROUVAILLES SONT ICI</span><span className="announce-dot">✳</span><span>Découvre le meilleur du quotidien</span><ArrowRight size={14} /></div>
      <header className="site-header">
        <div className="header-main wrap">
          <button className="icon-button mobile-menu" aria-label="Ouvrir le menu" onClick={() => setMenuOpen(!menuOpen)}><Menu size={21} /></button>
          <Brand />
          <div className="searchbar">
            <Search size={18} />
            <input aria-label="Rechercher un produit" placeholder="Tu cherches quoi aujourd’hui ?" value={search} onChange={(event) => setSearch(event.target.value)} />
            {search && <button aria-label="Effacer la recherche" className="search-clear" onClick={() => setSearch("")}><X size={15} /></button>}
            <kbd>⌘ K</kbd>
          </div>
          <div className="header-actions">
            <button className="header-action" onClick={() => toast("Ton compte sera bientôt disponible.")}><span className="action-icon"><Store size={19} /></span><span>Mon compte</span></button>
            <button className="header-action" onClick={() => toast(favoriteCount ? `${favoriteCount} favori${favoriteCount > 1 ? "s" : ""} enregistré${favoriteCount > 1 ? "s" : ""} sur cet appareil.` : "Ajoute un article à tes favoris.")}><span className="action-icon"><Heart size={19} />{favoriteCount > 0 && <b className="counter">{favoriteCount}</b>}</span><span>Favoris</span></button>
            <button className="header-action cart-action" onClick={() => toast(basketCount ? `${basketCount} article${basketCount > 1 ? "s" : ""} dans le panier démo. Les commandes ne sont pas activées.` : "Ton panier démo est vide.")}><span className="action-icon"><ShoppingBag size={19} />{basketCount > 0 && <b className="counter">{basketCount}</b>}</span><span>Panier</span></button>
          </div>
        </div>
        <nav className={`category-nav ${menuOpen ? "nav-open" : ""}`} aria-label="Catégories">
          <div className="wrap nav-inner">
            <button className="nav-link nav-all" onClick={() => { setMenuOpen(false); setLocation("/"); }}>Tout voir <ChevronDown size={14} /></button>
            {categories.map((category) => <a key={category.slug} href={`/categories/${category.slug}`} onClick={() => setMenuOpen(false)}>{category.label}</a>)}
            <span className="nav-spacer" />
            <button className="nav-link nav-seller" onClick={() => toast("L’espace vendeurs arrive dans une prochaine étape.")}><Store size={15} /> Vendre sur Mada</button>
          </div>
        </nav>
      </header>
    </>
  );
}

function ProductCard({ product, favorite, onFavorite, onAdd }: {
  product: Product; favorite: boolean; onFavorite: () => void; onAdd: () => void;
}) {
  return (
    <article className="product-card">
      <a className="product-image" href={`/produit/${product.slug}`} aria-label={`Voir ${product.name}`}>
        <img src={product.image} alt={product.name} loading="lazy" />
        {product.badge && <span className={`product-badge ${product.badge.includes("Fait") || product.badge.includes("Création") ? "badge-local" : ""}`}>{product.badge}</span>}
      </a>
      <button className={`favorite-button ${favorite ? "is-favorite" : ""}`} aria-label={favorite ? `Retirer ${product.name} des favoris` : `Ajouter ${product.name} aux favoris`} onClick={onFavorite}><Heart size={18} fill={favorite ? "currentColor" : "none"} /></button>
      <div className="product-info">
        <div className="product-category">{categories.find((item) => item.slug === product.category)?.label}</div>
        <a href={`/produit/${product.slug}`} className="product-title">{product.name}</a>
        <div className="rating-line"><span className="star">★</span><b>{product.rating.toFixed(1)}</b><span>({product.reviews})</span><span className="seller-mini">· {product.seller}</span></div>
        <div className="product-price-row"><div><strong>{formatPrice(product.price)}</strong>{product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}</div><button className="add-button" onClick={onAdd} aria-label={`Ajouter ${product.name} au panier démo`}><ShoppingBasket size={17} /></button></div>
      </div>
    </article>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-top">
        <div><Brand /><p>Les trouvailles du quotidien, réunies au même endroit. Pensé avec le cœur à Madagascar.</p></div>
        <div className="footer-col"><b>Explorer</b><a href="/">Tous les produits</a><a href="/categories/mode">Mode & accessoires</a><a href="/categories/maison">Maison & déco</a></div>
        <div className="footer-col"><b>La boutique</b><a href="#a-propos">À propos de Mada Shopping</a><a href="#local">Les créations locales</a><a href="#vendeurs">Devenir vendeur</a></div>
        <div className="footer-note"><span className="demo-pill"><span /> Site de démonstration</span><p>Les produits et les prix affichés sont des exemples. La prise de commande et le paiement en ligne ne sont pas activés.</p></div>
      </div>
      <div className="wrap footer-bottom"><span>© 2026 Mada Shopping</span><span>Une marketplace pensée pour Madagascar <span className="madagascar-heart">♥</span></span></div>
    </footer>
  );
}

export default function Home({ productSlug, categorySlug }: HomeProps) {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState(categorySlug ?? "tout");
  const [sort, setSort] = useState("recommande");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [basketCount, setBasketCount] = useState(0);

  const selectedProduct = products.find((product) => product.slug === productSlug);
  const selectedCategory = categories.find((category) => category.slug === categorySlug);
  const listingProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr-FR");
    const matching = products.filter((product) => {
      const matchesCategory = activeCategory === "tout" || product.category === activeCategory;
      const category = categories.find((item) => item.slug === product.category)?.label ?? "";
      const matchesQuery = !query || `${product.name} ${product.description} ${product.category} ${category} ${product.seller}`.toLocaleLowerCase("fr-FR").includes(query);
      return matchesCategory && matchesQuery;
    });
    if (sort === "prix-croissant") return [...matching].sort((a, b) => a.price - b.price);
    if (sort === "prix-decroissant") return [...matching].sort((a, b) => b.price - a.price);
    if (sort === "notes") return [...matching].sort((a, b) => b.rating - a.rating);
    return matching;
  }, [activeCategory, search, sort]);

  const toggleFavorite = (slug: string) => setFavorites((current) => current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug]);
  const addDemoBasket = () => {
    setBasketCount((count) => count + 1);
    toast.success("Ajouté au panier démo", { description: "Aucune commande ne sera passée." });
  };
  const isSpecialPage = Boolean(productSlug || categorySlug);

  return (
    <div className="app-shell">
      <Header search={search} setSearch={setSearch} favoriteCount={favorites.length} basketCount={basketCount} />
      <main>
        {productSlug ? (
          selectedProduct ? <ProductDetails product={selectedProduct} onBack={() => setLocation("/")} favorite={favorites.includes(selectedProduct.slug)} onFavorite={() => toggleFavorite(selectedProduct.slug)} onAdd={addDemoBasket} /> : <div className="wrap empty-state"><h2>Produit introuvable</h2><a href="/">Retour à l’accueil</a></div>
        ) : (
          <>
            {!isSpecialPage && !search && activeCategory === "tout" && <Hero />}
            {!isSpecialPage && !search && activeCategory === "tout" && <CategoryStrip onSelect={(slug) => { setActiveCategory(slug); setLocation(`/categories/${slug}`); }} />}
            <section className="wrap catalog-section" id="catalogue">
              <div className="section-heading catalog-heading">
                <div><span className="eyebrow">{search ? "RÉSULTATS DE RECHERCHE" : selectedCategory ? "CATÉGORIE" : isSpecialPage ? "TOUS LES PRODUITS" : "LA SÉLECTION DU MOMENT"}</span><h2>{search ? `On a trouvé ça pour « ${search} »` : selectedCategory ? selectedCategory.label : activeCategory !== "tout" ? categories.find((item) => item.slug === activeCategory)?.label : "De belles trouvailles, à petits prix."}</h2><p>{search ? `${listingProducts.length} article${listingProducts.length > 1 ? "s" : ""} dans notre sélection` : "Des idées utiles, des coups de cœur locaux et de petits prix."}</p></div>
                {!isSpecialPage && !search && <a className="text-link" href="#catalogue">Voir tout <ArrowRight size={16} /></a>}
              </div>
              <div className="catalog-toolbar">
                <div className="filter-chips"><button className={activeCategory === "tout" ? "chip active" : "chip"} onClick={() => { setActiveCategory("tout"); setLocation("/"); }}>Tout</button>{categories.map((category) => <button key={category.slug} className={activeCategory === category.slug ? "chip active" : "chip"} onClick={() => { setActiveCategory(category.slug); setLocation(`/categories/${category.slug}`); }}>{category.label}</button>)}</div>
                <label className="sort-control"><SlidersHorizontal size={15} /><span>Trier :</span><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Trier les produits"><option value="recommande">Pour toi</option><option value="prix-croissant">Prix croissant</option><option value="prix-decroissant">Prix décroissant</option><option value="notes">Mieux notés</option></select><ChevronDown size={13} /></label>
              </div>
              {listingProducts.length ? <div className="product-grid">{listingProducts.map((product) => <ProductCard key={product.id} product={product} favorite={favorites.includes(product.slug)} onFavorite={() => toggleFavorite(product.slug)} onAdd={addDemoBasket} />)}</div> : <div className="empty-state"><span className="empty-emoji">⌕</span><h3>Aucune trouvaille pour l’instant</h3><p>Essaie un autre mot ou explore nos catégories.</p><button className="button button-dark" onClick={() => { setSearch(""); setActiveCategory("tout"); setLocation("/"); }}>Tout parcourir <ArrowRight size={16} /></button></div>}
            </section>
            {!isSpecialPage && !search && activeCategory === "tout" && <LocalFeature />}
            {!isSpecialPage && !search && activeCategory === "tout" && <Newsletter />}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

function Hero() {
  const [, setLocation] = useLocation();
  return (
    <section className="wrap hero-wrap">
      <div className="hero">
        <div className="hero-copy">
          <span className="hero-kicker"><Sparkles size={14} /> LA BOUTIQUE QUI A DE TOUT</span>
          <h1>De belles trouvailles.<br /><span>Des prix tout doux.</span></h1>
          <p>Petits objets malins, jolies créations d’ici et essentiels du quotidien. Tout le monde y trouve son bonheur.</p>
          <div className="hero-buttons"><button className="button button-dark" onClick={() => document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" })}>Explorer la boutique <ArrowRight size={16} /></button><button className="button button-outline" onClick={() => setLocation("/categories/mode")}>Les créations locales <ArrowUpRight size={16} /></button></div>
          <div className="hero-proof"><span className="avatar-stack"><i>R</i><i>A</i><i>M</i></span><span>Des trouvailles sélectionnées<br /><b>avec attention, ici à Madagascar</b></span></div>
        </div>
        <div className="hero-art" aria-label="Sélection de créations et accessoires du quotidien"><img src="/manus-storage/public/async-images/RRVQQAdv4o3Q80OZu2npn6/image-1.webp" alt="Sélection Mada Shopping avec sac en raphia et accessoires colorés" /><div className="hero-sticker"><span>les coups<br />de cœur</span><b>✳</b></div><div className="hero-art-caption"><span className="caption-dot" /> DES TROUVAILLES D’ICI</div></div>
        <div className="hero-confetti confetti-one">✳</div><div className="hero-confetti confetti-two">✦</div>
      </div>
      <div className="trust-row"><div><span className="trust-icon orange"><ShoppingBag size={18} /></span><span><b>Tout au même endroit</b><small>Des essentiels et des idées cadeaux</small></span></div><div><span className="trust-icon green"><Sparkles size={18} /></span><span><b>Des créations locales</b><small>Un coup de projecteur sur nos talents</small></span></div><div><span className="trust-icon purple"><Truck size={18} /></span><span><b>Une marketplace qui grandit</b><small>La boutique officielle pour commencer</small></span></div></div>
    </section>
  );
}

function CategoryStrip({ onSelect }: { onSelect: (slug: string) => void }) {
  return (
    <section className="wrap category-section">
      <div className="section-heading"><div><span className="eyebrow">À CHACUN SA TROUVAILLE</span><h2>Qu’est-ce qui te ferait plaisir ?</h2></div><div className="slider-arrows"><button aria-label="Catégories précédentes" onClick={() => document.getElementById("category-list")?.scrollBy({ left: -260, behavior: "smooth" })}><ArrowLeft size={17} /></button><button aria-label="Catégories suivantes" onClick={() => document.getElementById("category-list")?.scrollBy({ left: 260, behavior: "smooth" })}><ArrowRight size={17} /></button></div></div>
      <div className="category-list" id="category-list">{categories.map((category, index) => <button key={category.slug} className={`category-tile tone-${category.color}`} onClick={() => onSelect(category.slug)}><span className="category-illustration">{category.icon}</span><span className="category-name">{category.label}</span><span className="category-count">{[34, 21, 18, 26, 14, 11][index]} produits <ChevronRight size={13} /></span></button>)}</div>
    </section>
  );
}

function LocalFeature() {
  const [, setLocation] = useLocation();
  return (
    <section className="wrap local-feature" id="local">
      <div className="local-feature-image"><img src="/images/colorful-bags.jpg" alt="Sacs tressés aux couleurs vibrantes confectionnés à Madagascar" loading="lazy" /><span className="image-label">FAIT AVEC LE CŒUR, ICI</span></div>
      <div className="local-feature-copy"><span className="eyebrow">L’ART DE FAIRE LOCAL</span><h2>Des mains d’ici,<br /><em>des pièces uniques.</em></h2><p>Le raphia tressé, les tissus pleins de vie, les détails faits main… On met en lumière les petites marques et les beaux savoir-faire de Madagascar.</p><button className="button button-dark" onClick={() => setLocation("/categories/mode")}>Voir les créations locales <ArrowRight size={16} /></button><div className="local-note"><span>✳</span> Derrière chaque pièce, il y a une histoire.</div></div>
      <div className="local-doodle">✳</div>
    </section>
  );
}

function Newsletter() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  return (
    <section className="wrap newsletter">
      <div className="newsletter-spark">✳</div><div><span className="eyebrow">ON GARDE LE CONTACT ?</span><h2>Les bons plans, sans chichi.</h2><p>Des idées et des nouveautés directement dans ta boîte mail.</p></div>
      <form className="newsletter-form" onSubmit={(event) => { event.preventDefault(); if (!email.includes("@")) { toast.error("Ajoute une adresse e-mail valide."); return; } setSubmitted(true); toast.success("Merci ! L’inscription à la newsletter sera bientôt disponible."); }}><input type="email" placeholder="Ton adresse e-mail" aria-label="Adresse e-mail" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={submitted} /><button type="submit" className="button button-dark">{submitted ? <><Check size={16} /> C’est noté</> : <>M’inscrire <ArrowRight size={15} /></>}</button></form>
    </section>
  );
}

function ProductDetails({ product, onBack, favorite, onFavorite, onAdd }: {
  product: Product; onBack: () => void; favorite: boolean; onFavorite: () => void; onAdd: () => void;
}) {
  const [, setLocation] = useLocation();
  const categoryLabel = categories.find((category) => category.slug === product.category)?.label;
  return (
    <section className="wrap detail-page">
      <button className="back-link" onClick={onBack}><ArrowLeft size={16} /> Retour à la boutique</button>
      <div className="breadcrumbs"><a href="/">Accueil</a><ChevronRight size={13} /><a href={`/categories/${product.category}`}>{categoryLabel}</a><ChevronRight size={13} /><span>{product.name}</span></div>
      <div className="product-detail">
        <div className="detail-image"><img src={product.image} alt={product.name} /><span className="product-badge badge-local">{product.origin}</span></div>
        <div className="detail-info"><span className="eyebrow">{categoryLabel?.toLocaleUpperCase("fr-FR")}</span><h1>{product.name}</h1><div className="detail-rating"><span className="star">★</span><b>{product.rating.toFixed(1)}</b><span>{product.reviews} avis de démonstration</span></div><div className="detail-price">{formatPrice(product.price)} {product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}</div><p className="detail-description">{product.description}</p><div className="detail-origin"><span className="origin-icon">✳</span><span><b>{product.origin}</b><small>Vendu par {product.seller}</small></span></div><div className="detail-demo-note"><Sparkles size={16} /><span>Page de démonstration : l’achat et le paiement ne sont pas activés.</span></div><div className="detail-actions"><button className="button button-dark add-to-bag" onClick={onAdd}><ShoppingBag size={18} /> Ajouter au panier démo</button><button className={`favorite-detail ${favorite ? "is-favorite" : ""}`} aria-label="Ajouter aux favoris" onClick={onFavorite}><Heart size={20} fill={favorite ? "currentColor" : "none"} /></button></div><div className="delivery-note"><Truck size={17} /><span>Informations de livraison communiquées lors du lancement.</span></div>
        </div>
      </div>
      <div className="related-heading"><div><span className="eyebrow">À DÉCOUVRIR AUSSI</span><h2>Des trouvailles qui pourraient te plaire</h2></div><button className="text-link" onClick={() => setLocation("/")}>Tout voir <ArrowRight size={16} /></button></div>
      <div className="product-grid related-grid">{products.filter((item) => item.slug !== product.slug).slice(0, 4).map((item) => <a key={item.id} className="related-card" href={`/produit/${item.slug}`}><img src={item.image} alt={item.name} loading="lazy" /><span>{item.name}</span><b>{formatPrice(item.price)}</b></a>)}</div>
    </section>
  );
}
