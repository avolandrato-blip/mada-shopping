import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import {
  ArrowRight, Check, ChevronDown, ChevronRight, Heart, Menu, Search, ShoppingBag,
  ShoppingBasket, SlidersHorizontal, Sparkles, Store, Truck, X,
} from "lucide-react";
import { productImageUrl, supabase } from "@/lib/supabase";
import { appPath } from "@/lib/paths";

const formatPrice = (amount: number) => `${new Intl.NumberFormat("fr-FR").format(amount)} Ar`;

type Category = { id: string; name: string; slug: string; parent_id: string | null; sort_order: number };
type Product = {
  id: string; slug: string; name: string; description: string; category_id: string | null;
  price_ar: number; compare_at_price_ar: number | null; stock: number; image_path: string;
  seller: string; origin: string;
};
type OrderReceipt = { order_id: string; order_code: string; subtotal_ar: number; discount_ar: number; deposit_due_ar: number; shipping_fee_ar: number; total_ar: number; shipping_quote_pending: boolean };

async function loadAllActiveProducts() {
  const pageSize = 500;
  const allProducts: Product[] = [];
  for (let from = 0; ; from += pageSize) {
    const result = await supabase
      .from("products")
      .select("id,slug,name,description,category_id,price_ar,compare_at_price_ar,stock,image_path,seller,origin")
      .eq("is_active", true)
      .gt("stock", 0)
      .order("sort_order")
      .order("id")
      .range(from, from + pageSize - 1);
    if (result.error) return { data: null, error: result.error };
    const page = (result.data ?? []) as Product[];
    allProducts.push(...page);
    if (page.length < pageSize) return { data: allProducts, error: null };
  }
}

function Brand() {
  return <a className="brand" href={appPath("/categories/tout")} aria-label="Mada Shopping, tous les produits"><span className="brand-mark" aria-hidden="true"><span>m</span><i /></span><span className="brand-name">mada<span>shopping</span></span></a>;
}

function ProductCard({
  product, category, compact = false, isFavorite = false, onAdd, onToggleFavorite, ariaHidden = false,
}: {
  product: Product; category: string; compact?: boolean; isFavorite?: boolean;
  onAdd: (product: Product) => void; onToggleFavorite?: (id: string) => void; ariaHidden?: boolean;
}) {
  const tabIndex = ariaHidden ? -1 : undefined;
  return <article className={`product-card ${compact ? "product-card-compact" : ""}`}>
    <a className="product-image" href={appPath(`/produit/${product.slug}`)} tabIndex={tabIndex}>
      <img src={productImageUrl(product.image_path)} alt={product.name} loading={compact ? "eager" : "lazy"} />
    </a>
    {onToggleFavorite && <button className={`favorite-button ${isFavorite ? "is-favorite" : ""}`} aria-label={isFavorite ? `Retirer ${product.name} des favoris` : `Ajouter ${product.name} aux favoris`} onClick={() => onToggleFavorite(product.id)} tabIndex={tabIndex}>
      <Heart size={18} fill={isFavorite ? "currentColor" : "none"} />
    </button>}
    <div className="product-info">
      <div className="product-category">{category}</div>
      <a href={appPath(`/produit/${product.slug}`)} className="product-title" tabIndex={tabIndex}>{product.name}</a>
      <div className="rating-line"><span className="seller-mini">{product.origin}</span><span>· {product.stock} en stock</span></div>
      <div className="product-price-row">
        <div><strong>{formatPrice(product.price_ar)}</strong>{product.compare_at_price_ar && <del>{formatPrice(product.compare_at_price_ar)}</del>}</div>
        <button className="add-button" onClick={() => onAdd(product)} aria-label={`Ajouter ${product.name} au panier`} tabIndex={tabIndex}><ShoppingBasket size={17} /></button>
      </div>
    </div>
  </article>;
}

function FeaturedProductCarousel({ products, categories, onAdd, favorites, onToggleFavorite, title, description, productIds }: {
  products: Product[]; categories: Category[]; onAdd: (product: Product) => void;
  favorites: string[]; onToggleFavorite: (id: string) => void; title: string; description: string; productIds: string[];
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const configuredProducts = productIds.length
    ? productIds.map((id) => products.find((product) => product.id === id)).filter((product): product is Product => Boolean(product))
    : products.slice(0, 6);
  const featured = configuredProducts.slice(0, 12);
  const categoryLabel = (id: string | null) => categories.find((category) => category.id === id)?.name ?? "Sélection";
  const paused = hovered || focused;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener?.("change", update);
    return () => media.removeEventListener?.("change", update);
  }, []);

  const scrollByCard = (direction: 1 | -1) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const firstCard = viewport.querySelector<HTMLElement>("[data-featured-card]");
    const styles = window.getComputedStyle(viewport.querySelector<HTMLElement>(".featured-track") || viewport);
    const gap = Number.parseFloat(styles.columnGap || styles.gap || "16") || 16;
    const amount = (firstCard?.getBoundingClientRect().width || viewport.clientWidth * 0.78) + gap;
    const half = viewport.scrollWidth / 2;
    if (direction === -1 && viewport.scrollLeft <= 4 && half > 0) viewport.scrollLeft = half;
    viewport.scrollBy({ left: direction * amount, behavior: reducedMotion ? "auto" : "smooth" });
  };

  useEffect(() => {
    if (featured.length < 2 || paused || reducedMotion) return;
    const timer = window.setInterval(() => scrollByCard(1), 4500);
    return () => window.clearInterval(timer);
  }, [featured.length, paused, reducedMotion]);

  if (!featured.length) return null;
  const repeated = [...featured, ...featured];
  return <section className="wrap featured-section" aria-labelledby="featured-title">
    <div className="section-heading featured-heading">
      <div><span className="eyebrow">À FAIRE DÉFILER</span><h2 id="featured-title">{title || "Nos trouvailles du moment"}</h2><p>{description || "Une sélection de produits actifs, à découvrir au fil des envies."}</p></div>
      <div className="slider-arrows featured-controls">
        <button type="button" onClick={() => scrollByCard(-1)} aria-label="Afficher les trouvailles précédentes"><ChevronRight size={17} className="rotate-left" /></button>
        <button type="button" onClick={() => scrollByCard(1)} aria-label="Afficher les trouvailles suivantes"><ChevronRight size={17} /></button>
      </div>
    </div>
    <div className="featured-carousel" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} onFocusCapture={() => setFocused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); }}>
      <div ref={viewportRef} className="featured-viewport" onScroll={(event) => { const viewport = event.currentTarget; const half = viewport.scrollWidth / 2; if (half > 0 && viewport.scrollLeft >= half) viewport.scrollLeft -= half; }} aria-label="Carrousel des produits du moment">
        <div className="featured-track">
          {repeated.map((product, index) => <div className="featured-slide" data-featured-card key={`${product.id}-${index}`} aria-hidden={index >= featured.length ? true : undefined}>
            <ProductCard product={product} category={categoryLabel(product.category_id)} compact onAdd={onAdd} isFavorite={favorites.includes(product.id)} onToggleFavorite={onToggleFavorite} ariaHidden={index >= featured.length} />
          </div>)}
        </div>
      </div>
    </div>
  </section>;
}

function Checkout({
  open, onClose, cart, products, settings, onComplete,
}: {
  open: boolean; onClose: () => void; cart: Record<string, number>; products: Product[];
  settings: { mobile_money_instructions: string } | null;
  onComplete: () => void;
}) {
  const [deliveryType, setDeliveryType] = useState<"tana" | "province" | "pickup">("tana");
  const [provider, setProvider] = useState("soatrans");
  const [paymentMethod, setPaymentMethod] = useState<"mobile_money" | "cash">("mobile_money");
  const [busy, setBusy] = useState(false);
  const proofRef = useRef<HTMLInputElement>(null);
  const selected = products.filter((product) => (cart[product.id] ?? 0) > 0);
  const subtotal = selected.reduce((sum, product) => sum + product.price_ar * (cart[product.id] ?? 0), 0);
  const itemCount = selected.reduce((sum, product) => sum + (cart[product.id] ?? 0), 0);
  const discountAmount = itemCount >= 3 && subtotal > 100000 ? Math.round(subtotal * 0.05) : 0;
  const discountedSubtotal = subtotal - discountAmount;
  const depositAmount = Math.round(discountedSubtotal * 0.3);
  if (!open) return null;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const file = proofRef.current?.files?.[0];
    if (!selected.length) return toast.error("Votre panier est vide ou les articles ne sont plus disponibles.");
    if (paymentMethod === "mobile_money" && !file) return toast.error("Ajoutez la preuve de paiement Mobile Money.");
    if (file && file.size > 5 * 1024 * 1024) return toast.error("Le fichier doit faire 5 Mo maximum.");
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc("place_order", {
        p_customer: { name: form.get("name"), phone: form.get("phone"), email: form.get("email") || null, payment_method: paymentMethod },
        p_delivery: { type: deliveryType, address: deliveryType === "pickup" ? "" : form.get("address"), city: deliveryType === "pickup" ? "" : form.get("city"), region: deliveryType === "pickup" ? "" : form.get("region") || "", provider: deliveryType === "province" ? provider : null },
        p_cart: selected.map((product) => ({ product_id: product.id, quantity: cart[product.id] })),
      });
      if (error) throw error;
      const receipt = (Array.isArray(data) ? data[0] : data) as OrderReceipt | null;
      if (!receipt?.order_id) throw new Error("La commande n’a pas retourné de référence.");
      if (paymentMethod === "mobile_money" && file) {
        const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
        const objectName = `${receipt.order_id}/${crypto.randomUUID()}.${extension}`;
        const upload = await supabase.storage.from("payment-proofs").upload(objectName, file, { contentType: file.type, upsert: false });
        if (upload.error) throw new Error(`Commande ${receipt.order_code} créée, mais l’envoi de la preuve a échoué : ${upload.error.message}`);
        const attach = await supabase.rpc("attach_payment_proof", { p_order_id: receipt.order_id, p_object_name: objectName });
        if (attach.error) throw new Error(`Commande ${receipt.order_code} créée, mais la preuve n’a pas pu être liée : ${attach.error.message}`);
        toast.success(`Commande ${receipt.order_code} enregistrée`, { description: `${Number(receipt.discount_ar) > 0 ? `Remise panier : ${formatPrice(Number(receipt.discount_ar))}. ` : ""}Acompte Mobile Money : ${formatPrice(Number(receipt.deposit_due_ar))}. Notre équipe vérifiera le paiement. Le solde sera réglé à la remise de la commande.`, duration: 9000 });
      } else {
        toast.success(`Commande ${receipt.order_code} enregistrée`, { description: `${Number(receipt.discount_ar) > 0 ? `Remise panier : ${formatPrice(Number(receipt.discount_ar))}. ` : ""}Acompte en espèces à convenir : ${formatPrice(Number(receipt.deposit_due_ar))}. Le solde sera réglé à la remise de la commande.`, duration: 9000 });
      }
      onComplete();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Impossible d’enregistrer la commande.");
    } finally {
      setBusy(false);
    }
  };

  return <div className="checkout-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="checkout-panel" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
      <div className="checkout-heading"><div><span className="eyebrow">DERNIÈRE ÉTAPE</span><h2 id="checkout-title">Confirmer la commande</h2></div><button className="icon-button" aria-label="Fermer" onClick={onClose}><X /></button></div>
      <div className="checkout-summary">
        {selected.map((product) => <div key={product.id}><span>{product.name} × {cart[product.id]}</span><b>{formatPrice(product.price_ar * cart[product.id])}</b></div>)}
        <div><span>Sous-total des articles</span><b>{formatPrice(subtotal)}</b></div>{discountAmount > 0 && <div className="discount-line"><span>Remise panier (5 %)</span><b>− {formatPrice(discountAmount)}</b></div>}<div className="deposit-line"><span>Acompte à verser (30 %)</span><b>{formatPrice(depositAmount)}</b></div><div><span>{deliveryType === "pickup" ? "Récupération" : "Livraison estimée"}</span><b>{deliveryType === "pickup" ? "Gratuite" : deliveryType === "tana" ? formatPrice(5000) : "À confirmer"}</b></div><div><span>Total estimé</span><b>{deliveryType === "pickup" ? formatPrice(discountedSubtotal) : deliveryType === "tana" ? formatPrice(discountedSubtotal + 5000) : `${formatPrice(discountedSubtotal)} + livraison`}</b></div>
        <small>Remise de 5 % dès 3 unités et plus de 100 000 Ar d’articles. Acompte de 30 % calculé après remise; le solde est à régler à la récupération ou à la livraison. En province, le transporteur confirmera le tarif.</small>
      </div>
      <form className="checkout-form" onSubmit={submit}>
        <div className="form-grid"><label>Nom complet<input name="name" autoComplete="name" required maxLength={120} /></label><label>Téléphone<input name="phone" type="tel" autoComplete="tel" required maxLength={40} /></label></div><label>E-mail (facultatif)<input name="email" type="email" autoComplete="email" maxLength={200} /></label>
        <fieldset><legend>Mode de réception</legend><div className="delivery-choice"><label><input type="radio" checked={deliveryType === "pickup"} onChange={() => setDeliveryType("pickup")} /> Récupération (gratuit)</label><label><input type="radio" checked={deliveryType === "tana"} onChange={() => setDeliveryType("tana")} /> Livraison Antananarivo (5 000 Ar)</label><label><input type="radio" checked={deliveryType === "province"} onChange={() => setDeliveryType("province")} /> Livraison province (tarif à confirmer)</label></div></fieldset>
        {deliveryType !== "pickup" && <><div className="form-grid"><label>Ville / commune<input name="city" required defaultValue={deliveryType === "tana" ? "Antananarivo" : ""} /></label><label>{deliveryType === "province" ? "Région" : "Quartier"}<input name="region" /></label></div><label>Adresse de livraison<input name="address" required maxLength={250} placeholder="Fokontany, rue, repère…" /></label></>}
        {deliveryType === "province" && <label>Transporteur<select value={provider} onChange={(event) => setProvider(event.target.value)}><option value="soatrans">Soatrans Colis</option><option value="cotisse">COTISSE</option><option value="autre">Autre prestataire</option></select></label>}
        <fieldset><legend>Mode de paiement de l’acompte</legend><div className="delivery-choice"><label><input type="radio" checked={paymentMethod === "mobile_money"} onChange={() => setPaymentMethod("mobile_money")} /> Mobile Money</label><label><input type="radio" checked={paymentMethod === "cash"} onChange={() => setPaymentMethod("cash")} /> Espèces</label></div></fieldset><div className="payment-instructions"><b>{paymentMethod === "mobile_money" ? "Acompte Mobile Money" : "Acompte en espèces"}<span> · {formatPrice(depositAmount)}</span></b>{paymentMethod === "mobile_money" ? <><p>{settings?.mobile_money_instructions || "Les coordonnées de paiement seront communiquées par l’administration."}</p><p>Joignez la preuve du versement de l’acompte. Le solde sera réglé à la remise de la commande.</p></> : <p>Le versement de l’acompte de 30 % en espèces sera convenu avec notre équipe. Le solde sera réglé à la récupération ou à la livraison.</p>}</div>
        {paymentMethod === "mobile_money" && <label>Preuve de paiement Mobile Money (image ou PDF, 5 Mo max)<input ref={proofRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required /></label>}<button className="button button-dark checkout-submit" type="submit" disabled={busy}>{busy ? "Enregistrement…" : <>Confirmer la commande <ArrowRight size={16} /></>}</button><p className="checkout-privacy">Aucun compte client n’est nécessaire. Vos informations servent uniquement au traitement de la commande.</p>
      </form>
    </section>
  </div>;
}

export default function Home({ productSlug, categorySlug }: { productSlug?: string; categorySlug?: string }) {
  const [, setLocation] = useLocation();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState(categorySlug ?? "tout");
  const [sort, setSort] = useState("recommande");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [cart, setCart] = useState<Record<string, number>>(() => {
    try { if (typeof window === "undefined") return {}; return JSON.parse(window.localStorage.getItem("mada-shopping-cart") || "{}") as Record<string, number>; } catch { return {}; }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [settings, setSettings] = useState<{ home_hero_image: string; mobile_money_instructions: string; featured_title: string; featured_description: string; featured_product_ids: string[] } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => { try { window.localStorage.setItem("mada-shopping-cart", JSON.stringify(cart)); } catch { /* storage may be unavailable */ } }, [cart]);
  useEffect(() => { setActiveCategory(categorySlug ?? "tout"); }, [categorySlug]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const [categoryResult, productResult, settingsResult] = await Promise.all([
        supabase.from("categories").select("id,name,slug,parent_id,sort_order").eq("is_active", true).order("sort_order"),
        loadAllActiveProducts(),
        supabase.from("store_settings").select("home_hero_image,mobile_money_instructions,featured_title,featured_description,featured_product_ids").eq("id", true).maybeSingle(),
      ]);
      if (!active) return;
      if (categoryResult.error || productResult.error) setLoadError("Le catalogue ne peut pas être chargé pour le moment.");
      else { setCategories((categoryResult.data ?? []) as Category[]); setProducts((productResult.data ?? []) as Product[]); setLoadError(""); }
      if (settingsResult.data) setSettings(settingsResult.data);
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, []);

  const selectedProduct = products.find((product) => product.slug === productSlug);
  const isHomePage = !productSlug && !categorySlug;
  const selectedCategory = categories.find((category) => category.slug === categorySlug);
  const selectedCategoryName = selectedCategory?.name ?? (categorySlug === "livres" ? "Livres" : undefined);
  const parentCategories = categories.filter((category) => !category.parent_id);
  const preferredMenuSlugs = ["mode", "maison", "beaute", "livres"];
  const featuredMenuCategories = preferredMenuSlugs
    .map((slug) => parentCategories.find((category) => category.slug === slug))
    .filter((category): category is Category => Boolean(category));
  const categoryCards = parentCategories.map((category) => {
    const childIds = categories.filter((item) => item.parent_id === category.id).map((item) => item.id);
    const product = products.find((item) => item.category_id === category.id || childIds.includes(item.category_id || ""));
    return { category, product };
  });
  const listingProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr-FR");
    const matching = products.filter((product) => {
      const category = categories.find((item) => item.id === product.category_id);
      const categoryNames: string[] = [];
      let currentCategory = category;
      let matchesCategory = activeCategory === "tout";
      while (currentCategory) {
        categoryNames.push(currentCategory.name);
        if (currentCategory.slug === activeCategory) matchesCategory = true;
        currentCategory = categories.find((item) => item.id === currentCategory?.parent_id);
      }
      const matchesSearch = !query || `${product.name} ${product.description} ${categoryNames.join(" ")}`.toLocaleLowerCase("fr-FR").includes(query);
      return matchesCategory && matchesSearch;
    });
    if (sort === "prix-croissant") return [...matching].sort((a, b) => a.price_ar - b.price_ar);
    if (sort === "prix-decroissant") return [...matching].sort((a, b) => b.price_ar - a.price_ar);
    return matching;
  }, [activeCategory, categories, products, search, sort]);

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActiveCategory("tout");
    setLocation("/categories/tout");
    window.requestAnimationFrame(() => {
      const catalog = document.getElementById("catalogue");
      if (!catalog) return;
      const top = catalog.getBoundingClientRect().top + window.scrollY - 120;
      window.scrollTo({ top, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
  };

  const addToCart = (product: Product) => {
    setCart((current) => ({ ...current, [product.id]: Math.min((current[product.id] ?? 0) + 1, product.stock) }));
    toast.success("Ajouté au panier");
  };
  const cartCount = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  const cartSubtotal = products.reduce((sum, product) => sum + product.price_ar * (cart[product.id] ?? 0), 0);
  const toggleFavorite = (id: string) => setFavorites((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id]);
  const categoryLabel = (id: string | null) => categories.find((category) => category.id === id)?.name ?? "Sélection";
  const goToCategory = (slug: string) => { setActiveCategory(slug); setSearch(""); setLocation(`/categories/${slug}`); setMenuOpen(false); };

  return <div className="app-shell">
    <div className="announcement"><span>LES BONNES TROUVAILLES SONT ICI</span><span className="announce-dot">✳</span><span>Découvre le meilleur du quotidien</span><ArrowRight size={14} /></div>
    <header className="site-header"><div className="header-main wrap"><button className="icon-button mobile-menu" aria-label="Ouvrir le menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><Menu size={21} /></button><Brand /><form className="searchbar" role="search" aria-label="Rechercher un produit dans le catalogue" onSubmit={submitSearch}><Search size={18} aria-hidden="true" /><input type="search" aria-label="Rechercher un produit" placeholder="Tu cherches quoi aujourd’hui ?" value={search} onChange={(event) => { const value = event.target.value; setSearch(value); if (value.trim()) { setActiveCategory("tout"); if (categorySlug && categorySlug !== "tout") setLocation("/categories/tout"); } }} /><button type="submit" className="search-submit" aria-label="Rechercher dans tous les produits" title="Rechercher"><ArrowRight size={16} /></button>{search && <button type="button" aria-label="Effacer la recherche" className="search-clear" onClick={() => setSearch("")}><X size={15} /></button>}</form><div className="header-actions"><a className="header-action" href={appPath("/admin.html")}><span className="action-icon"><Store size={19} /></span><span>Espace admin</span></a><button className="header-action cart-action" onClick={() => cartCount ? setCartOpen(true) : toast.error("Votre panier est vide.")}><span className="action-icon"><ShoppingBag size={19} />{cartCount > 0 && <b className="counter">{cartCount}</b>}</span><span>Panier · {formatPrice(cartSubtotal)}</span></button></div></div>
      <nav className={`category-nav ${menuOpen ? "nav-open" : ""}`} aria-label="Navigation principale"><div className="wrap nav-inner"><a className="nav-link nav-all" href={appPath("/")} onClick={(event) => { event.preventDefault(); setActiveCategory("tout"); setSearch(""); setLocation("/"); setMenuOpen(false); }}>Accueil</a>{featuredMenuCategories.map((parent) => { const children = categories.filter((category) => category.parent_id === parent.id); const label = parent.slug === "mode" ? "Habillement" : parent.slug === "beaute" ? "Beauté & accessoires" : parent.name; return <details className="nav-menu" key={parent.id}><summary><a className="nav-menu-label" href={appPath(`/categories/${parent.slug}`)} onClick={(event) => { event.preventDefault(); event.stopPropagation(); goToCategory(parent.slug); }}>{label}</a>{children.length > 0 && <ChevronDown size={13} />}</summary>{children.length > 0 && <div className="nav-dropdown"><a href={appPath(`/categories/${parent.slug}`)} onClick={(event) => { event.preventDefault(); goToCategory(parent.slug); }}>Tout {label}</a>{children.map((child) => <a key={child.id} href={appPath(`/categories/${child.slug}`)} onClick={(event) => { event.preventDefault(); goToCategory(child.slug); }}>{child.name}</a>)}</div>}</details>; })}{!featuredMenuCategories.some((category) => category.slug === "livres") && <a className="nav-link nav-books" href={appPath("/categories/livres")} onClick={(event) => { event.preventDefault(); goToCategory("livres"); }}>Livres</a>}<span className="nav-spacer" /><span className="nav-seller"><Truck size={15} /> Livraison Tana 5 000 Ar</span></div></nav>
    </header>
    <main>
      {productSlug && selectedProduct ? <section className="wrap detail-page"><button className="back-link" onClick={() => setLocation("/categories/tout")}><ChevronRight className="back-chevron" size={16} /> Retour aux produits</button><div className="product-detail"><div className="detail-image"><img src={productImageUrl(selectedProduct.image_path)} alt={selectedProduct.name} /></div><div className="detail-info"><span className="eyebrow">{categoryLabel(selectedProduct.category_id).toLocaleUpperCase("fr-FR")}</span><h1>{selectedProduct.name}</h1><div className="detail-price">{formatPrice(selectedProduct.price_ar)} {selectedProduct.compare_at_price_ar && <del>{formatPrice(selectedProduct.compare_at_price_ar)}</del>}</div><p className="detail-description">{selectedProduct.description}</p><p>{selectedProduct.stock} disponible(s)</p><button className="button button-dark add-to-bag" onClick={() => addToCart(selectedProduct)} disabled={selectedProduct.stock < 1}><ShoppingBag size={18} /> Ajouter au panier</button></div></div></section> : <>
        {isHomePage && <>
        <section className="wrap hero-wrap"><div className="hero"><div className="hero-copy"><span className="hero-kicker"><Sparkles size={14} /> LA SÉLECTION MADA SHOPPING</span><h1>Le style et les belles trouvailles <span>au quotidien.</span></h1><p>Mode, maison et créations choisies avec soin. Découvrez des pièces qui donnent envie de se faire plaisir.</p><div className="hero-buttons"><button className="button button-dark" onClick={() => document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" })}>Découvrir la boutique <ArrowRight size={16} /></button></div><div className="hero-proof"><span>Une sélection pensée pour Madagascar</span></div></div><div className="hero-art"><img src={productImageUrl(settings?.home_hero_image || "/images/colorful-bags.jpg")} alt="Sélection de produits Mada Shopping" /><div className="hero-sticker"><span>sélection<br />du moment</span><b>✳</b></div><div className="hero-art-caption">DES TROUVAILLES D’ICI</div></div></div><div className="trust-row"><div><span className="trust-icon orange"><ShoppingBag size={18} /></span><span><b>Commande sans compte</b><small>Simple et rapide</small></span></div><div><span className="trust-icon green"><Check size={18} /></span><span><b>Paiement accompagné</b><small>Mobile Money ou espèces</small></span></div><div><span className="trust-icon purple"><Truck size={18} /></span><span><b>Livraison à Madagascar</b><small>Tana et province</small></span></div></div></section>
        <section className="wrap category-showcase" aria-labelledby="category-showcase-title"><div className="showcase-heading"><div><span className="eyebrow">NOS CATÉGORIES</span><h2 id="category-showcase-title">Explorez nos univers</h2></div><button className="text-link" onClick={() => goToCategory("tout")}>Voir toutes les catégories <ArrowRight size={14} /></button></div><div className="showcase-grid">{categoryCards.map(({ category, product }) => <button className="showcase-category" key={category.id} onClick={() => goToCategory(category.slug)}><span className="showcase-image">{product ? <img src={productImageUrl(product.image_path)} alt="" loading="lazy" /> : <span className="showcase-placeholder" aria-hidden="true">{category.name.slice(0, 1)}</span>}</span><b>{category.name}</b></button>)}</div></section>
        <FeaturedProductCarousel products={products} categories={categories} onAdd={addToCart} favorites={favorites} onToggleFavorite={toggleFavorite} title={settings?.featured_title || "Nos trouvailles du moment"} description={settings?.featured_description || "Une sélection de produits actifs, à découvrir au fil des envies."} productIds={settings?.featured_product_ids || []} />
        </>}
        <section className="wrap catalog-section" id="catalogue"><div className="section-heading catalog-heading"><div><span className="eyebrow">{search ? "RÉSULTATS DE RECHERCHE" : selectedCategoryName ? "CATÉGORIE" : activeCategory === "tout" ? "TOUT LE CATALOGUE" : "LA SÉLECTION DU MOMENT"}</span><h2>{search ? `Résultats pour « ${search} »` : selectedCategoryName ?? "Tous les produits"}</h2><p>{search ? `${listingProducts.length} article(s)` : selectedCategoryName ? `${listingProducts.length} article(s) dans cette catégorie` : `${listingProducts.length} article(s) dans le catalogue`}</p></div></div><div className="catalog-toolbar"><div className="filter-chips"><button className={activeCategory === "tout" ? "chip active" : "chip"} onClick={() => goToCategory("tout")}>Tout</button>{categories.map((category) => <button key={category.id} className={activeCategory === category.slug ? "chip active" : "chip"} onClick={() => goToCategory(category.slug)}>{category.name}</button>)}{!categories.some((category) => category.slug === "livres") && <button className={activeCategory === "livres" ? "chip active" : "chip"} onClick={() => goToCategory("livres")}>Livres</button>}</div><label className="sort-control"><SlidersHorizontal size={15} /><span>Trier :</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="recommande">Nouveautés</option><option value="prix-croissant">Prix croissant</option><option value="prix-decroissant">Prix décroissant</option></select></label></div>{loading ? <div className="empty-state"><p>Chargement du catalogue…</p></div> : loadError ? <div className="empty-state"><h3>La boutique est momentanément indisponible</h3><p>{loadError}</p></div> : listingProducts.length ? <div className="product-grid">{listingProducts.map((product) => <ProductCard key={product.id} product={product} category={categoryLabel(product.category_id)} onAdd={addToCart} isFavorite={favorites.includes(product.id)} onToggleFavorite={toggleFavorite} />)}</div> : <div className="empty-state"><span className="empty-emoji">⌕</span><h3>{products.length ? "Aucun article trouvé" : "Le catalogue ouvre bientôt"}</h3><p>{products.length ? "Essaie un autre mot ou une autre catégorie." : "De nouveaux produits seront ajoutés par l’administration."}</p><a className="button button-outline" href={appPath("/admin.html")}>Accéder à l’espace admin <ArrowRight size={16} /></a></div>}</section>
      </>}
    </main>
    <footer className="site-footer"><div className="wrap footer-top"><div><Brand /><p>Les trouvailles du quotidien, réunies au même endroit. Pensé avec le cœur à Madagascar.</p></div><div className="footer-col"><b>Explorer</b><a href={appPath("/categories/tout")}>Tous les produits</a><a href={appPath("/categories/mode")}>Habillement</a><a href={appPath("/categories/maison")}>Maison</a><a href={appPath("/admin.html")}>Administration</a></div><div className="footer-note"><span>Commande manuelle</span><p>Un acompte de 30 % est demandé, en Mobile Money ou en espèces. Une preuve est requise uniquement pour Mobile Money.</p></div></div><div className="wrap footer-bottom"><span>© 2026 Mada Shopping</span><span>Une marketplace pensée pour Madagascar</span></div></footer>
    <Checkout open={cartOpen} onClose={() => setCartOpen(false)} cart={cart} products={products} settings={settings} onComplete={() => setCart({})} />
  </div>;
}
