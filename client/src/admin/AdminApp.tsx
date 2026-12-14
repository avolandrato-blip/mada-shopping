import { FormEvent, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, ImagePlus, LogOut, Package, Plus, RefreshCw, Save, Trash2, X } from "lucide-react";
import { productImageUrl, supabase } from "@/lib/supabase";
import { appPath } from "@/lib/paths";

type Category = { id: string; name: string; slug: string; parent_id: string | null; description: string | null; sort_order: number };
type Product = { id: string; slug: string; name: string; description: string; category_id: string | null; price_ar: number; compare_at_price_ar: number | null; stock: number; image_path: string; is_active: boolean };
type Order = { id: string; order_code: string; customer_name: string; customer_phone: string; customer_email: string | null; delivery_address: string; city: string; region: string | null; delivery_type: string; delivery_provider: string | null; payment_method: string; shipping_fee_ar: number; subtotal_ar: number; deposit_due_ar: number; total_ar: number; status: string; payment_proof_path: string | null; created_at: string };
type OrderItem = { order_id: string; product_name: string; quantity: number; unit_price_ar: number };
type Settings = { home_hero_image: string; mobile_money_instructions: string; featured_title: string; featured_description: string; featured_product_ids: string[] };
const money = (n: number) => `${new Intl.NumberFormat("fr-FR").format(Number(n || 0))} Ar`;
const slugify = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const defaultSettings: Settings = { home_hero_image: "", mobile_money_instructions: "", featured_title: "Nos trouvailles du moment", featured_description: "Une sélection de produits actifs, à découvrir au fil des envies.", featured_product_ids: [] };

export default function AdminApp() {
  const [status, setStatus] = useState<"loading" | "signed-out" | "checking" | "blocked" | "ready">("loading");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("products");
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [categoryName, setCategoryName] = useState("");
  const [parentId, setParentId] = useState("");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const verifyUser = useCallback(async (userEmail: string | undefined) => {
    if (!userEmail) { setStatus("signed-out"); return; }
    setStatus("checking");
    const { data, error } = await supabase.rpc("is_current_user_admin");
    if (error || data !== true) { await supabase.auth.signOut(); setStatus("blocked"); return; }
    setStatus("ready");
  }, []);

  const loadData = useCallback(async () => {
    const [cat, prod, order, store] = await Promise.all([
      supabase.from("categories").select("id,name,slug,parent_id,description,sort_order").order("sort_order").limit(200),
      supabase.from("products").select("id,slug,name,description,category_id,price_ar,compare_at_price_ar,stock,image_path,is_active").order("created_at", { ascending: false }).limit(200),
      supabase.from("orders").select("id,order_code,customer_name,customer_phone,customer_email,delivery_address,city,region,delivery_type,delivery_provider,payment_method,shipping_fee_ar,subtotal_ar,deposit_due_ar,total_ar,status,payment_proof_path,created_at").order("created_at", { ascending: false }).limit(100),
      supabase.from("store_settings").select("home_hero_image,mobile_money_instructions,featured_title,featured_description,featured_product_ids").eq("id", true).maybeSingle(),
    ]);
    const firstError = cat.error || prod.error || order.error || store.error;
    if (firstError) { toast.error(firstError.message); return; }
    setCategories((cat.data ?? []) as Category[]);
    setProducts((prod.data ?? []) as Product[]);
    const nextOrders = (order.data ?? []) as Order[];
    setOrders(nextOrders);
    if (store.data) setSettings({ ...defaultSettings, ...store.data });
    if (nextOrders.length) {
      const { data: orderItems, error: itemError } = await supabase.from("order_items").select("order_id,product_name,quantity,unit_price_ar").in("order_id", nextOrders.map((o) => o.id)).limit(500);
      if (itemError) toast.error(itemError.message); else setItems((orderItems ?? []) as OrderItem[]);
    } else setItems([]);
  }, []);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => { if (alive) void verifyUser(data.session?.user.email); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => { if (alive) void verifyUser(session?.user.email); });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, [verifyUser]);
  useEffect(() => { if (status === "ready") void loadData(); }, [status, loadData]);

  const signIn = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) toast.error(error.message); else setStatus("checking");
  };
  const logout = async () => { await supabase.auth.signOut(); setStatus("signed-out"); };
  const uploadImage = async (file: File, prefix: string) => {
    if (file.size > 5 * 1024 * 1024) throw new Error("Fichier trop volumineux (5 Mo maximum).");
    const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${prefix}/${Date.now()}-${crypto.randomUUID()}.${extension}`;
    const { error } = await supabase.storage.from("product-images").upload(path, file, { upsert: false, contentType: file.type });
    if (error) throw error;
    return path;
  };

  const saveCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!categoryName.trim()) return;
    setBusy(true);
    const { error } = await supabase.from("categories").insert({ name: categoryName.trim(), slug: slugify(categoryName), description: "", parent_id: parentId || null, is_active: true });
    setBusy(false);
    if (error) toast.error(error.message); else { toast.success("Catégorie ajoutée"); setCategoryName(""); setParentId(""); await loadData(); }
  };
  const deleteCategory = async (id: string) => {
    if (!window.confirm("Supprimer cette catégorie ? Les produits resteront dans la boutique sans catégorie.")) return;
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Catégorie supprimée"); await loadData(); }
  };

  const saveProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    const slug = editingProduct?.slug || slugify(name);
    setBusy(true);
    try {
      const file = (form.get("image") as File | null);
      let imagePath = editingProduct?.image_path || "";
      if (file?.size) imagePath = await uploadImage(file, `products/${slug}`);
      const payload = {
        name, slug, description: String(form.get("description") || ""),
        category_id: String(form.get("category_id") || "") || null,
        price_ar: Number(form.get("price_ar")),
        compare_at_price_ar: form.get("compare_at_price_ar") ? Number(form.get("compare_at_price_ar")) : null,
        stock: Number(form.get("stock")), image_path: imagePath,
        is_active: form.get("is_active") === "on",
      };
      const { error } = editingProduct
        ? await supabase.from("products").update(payload).eq("id", editingProduct.id)
        : await supabase.from("products").insert(payload);
      if (error) throw error;
      toast.success(editingProduct ? "Article modifié" : "Article ajouté");
      setEditingProduct(null);
      await loadData();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Enregistrement impossible."); }
    finally { setBusy(false); }
  };
  const deleteProduct = async (id: string) => {
    if (!window.confirm("Supprimer cet article ? Cette action est irréversible.")) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Article supprimé"); await loadData(); }
  };

  const updateOrder = async (orderId: string, nextStatus: string) => {
    const { error } = await supabase.rpc("admin_set_order_status", { p_order_id: orderId, p_status: nextStatus });
    if (error) toast.error(error.message); else { toast.success("Statut de commande mis à jour"); await loadData(); }
  };
  const openProof = async (order: Order) => {
    if (!order.payment_proof_path) return toast.error("Aucune preuve jointe à cette commande.");
    const { data, error } = await supabase.storage.from("payment-proofs").createSignedUrl(order.payment_proof_path, 300);
    if (error) return toast.error(error.message);
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };
  const saveSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true);
    try {
      const form = new FormData(event.currentTarget);
      let hero = settings.home_hero_image;
      const file = form.get("hero_image") as File | null;
      if (file?.size) hero = await uploadImage(file, "settings");
      const payload: Settings & { id: boolean } = { id: true, home_hero_image: hero, mobile_money_instructions: String(form.get("mobile_money_instructions") || ""), featured_title: String(form.get("featured_title") || "").trim() || defaultSettings.featured_title, featured_description: String(form.get("featured_description") || "").trim() || defaultSettings.featured_description, featured_product_ids: settings.featured_product_ids };
      const { error } = await supabase.from("store_settings").upsert(payload, { onConflict: "id" });
      if (error) throw error;
      setSettings(payload); toast.success("Paramètres enregistrés");
    } catch (err) { toast.error(err instanceof Error ? err.message : "Enregistrement impossible."); }
    finally { setBusy(false); }
  };

  if (status === "loading" || status === "checking") return <main className="admin-screen"><div className="admin-auth-card"><div className="admin-logo">mada<span>shopping</span></div><p>Vérification de l’accès sécurisé…</p></div></main>;
  if (status === "blocked") return <main className="admin-screen"><div className="admin-auth-card"><div className="admin-logo">mada<span>shopping</span></div><h1>Accès non autorisé</h1><p>Ce compte n’est pas autorisé à administrer la boutique. L’email doit être ajouté à la liste privée des administrateurs Supabase.</p><button className="button button-outline" onClick={() => setStatus("signed-out")}>Retour à la connexion</button><a href={appPath("/")}>Retour à la boutique</a></div></main>;
  if (status === "signed-out") return <main className="admin-screen"><form className="admin-auth-card" onSubmit={signIn}><div className="admin-logo">mada<span>shopping</span></div><span className="eyebrow">ESPACE PRIVÉ</span><h1>Connexion admin</h1><p>Connectez-vous avec le compte d’administration qui vous a été attribué.</p><label>E-mail<input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label><label>Mot de passe<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label><button className="button button-dark" type="submit" disabled={busy}>{busy ? "Connexion…" : "Se connecter"}</button><p className="admin-auth-note">La création de compte public est désactivée. En cas de premier accès, demandez à l’administrateur du projet de configurer votre adresse e-mail.</p><a href={appPath("/")}>← Retour à la boutique</a></form></main>;

  return <div className="admin-layout"><aside className="admin-sidebar"><a className="admin-logo" href={appPath("/")}>mada<span>shopping</span></a><small>GESTION DE LA BOUTIQUE</small><nav>{[["products", "Articles"], ["categories", "Menus & catégories"], ["orders", "Commandes"], ["settings", "Page d’accueil & paiements"]].map(([key, label]) => <button key={key} className={tab === key ? "selected" : ""} onClick={() => setTab(key)}>{label}</button>)}</nav><div className="admin-sidebar-bottom"><a href={appPath("/")} target="_blank" rel="noreferrer">Voir la boutique ↗</a><button onClick={logout}><LogOut size={16} /> Déconnexion</button></div></aside><main className="admin-content"><header className="admin-topbar"><div><span className="eyebrow">MADA SHOPPING</span><h1>{tab === "products" ? "Articles" : tab === "categories" ? "Menus et catégories" : tab === "orders" ? "Commandes" : "Accueil & paiements"}</h1></div><button className="icon-button" aria-label="Actualiser" onClick={() => void loadData()}><RefreshCw size={18} /></button></header>
    {tab === "products" && <section className="admin-section"><div className="admin-section-head"><div><h2>Catalogue</h2><p>Ajoutez des articles, mettez à jour les stocks et les descriptions.</p></div><button className="button button-dark" onClick={() => setEditingProduct({ id: "", name: "", slug: "", description: "", category_id: null, price_ar: 0, compare_at_price_ar: null, stock: 0, image_path: "", is_active: true })}><Plus size={16} /> Ajouter un article</button></div>{editingProduct && <form className="admin-form-card" onSubmit={saveProduct}><div className="form-card-head"><h3>{editingProduct.id ? "Modifier l’article" : "Nouvel article"}</h3><button type="button" className="icon-button" onClick={() => setEditingProduct(null)} aria-label="Fermer"><X size={18} /></button></div><div className="form-grid"><label>Nom de l’article<input name="name" required defaultValue={editingProduct.name} /></label><label>Catégorie<select name="category_id" defaultValue={editingProduct.category_id || ""}><option value="">Sans catégorie</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label>Prix (Ar)<input name="price_ar" type="number" min="0" step="1" required defaultValue={editingProduct.price_ar} /></label><label>Prix barré facultatif (Ar)<input name="compare_at_price_ar" type="number" min="0" step="1" defaultValue={editingProduct.compare_at_price_ar || ""} /></label><label>Stock disponible<input name="stock" type="number" min="0" step="1" required defaultValue={editingProduct.stock} /></label><label>Image (5 Mo max)<input name="image" type="file" accept="image/jpeg,image/png,image/webp" /></label></div><label>Description<textarea name="description" rows={4} defaultValue={editingProduct.description} /></label><label className="inline-check"><input name="is_active" type="checkbox" defaultChecked={editingProduct.is_active} /> Article visible dans la boutique</label><button className="button button-dark" type="submit" disabled={busy}><Save size={16} /> {busy ? "Enregistrement…" : "Enregistrer l’article"}</button></form>}{products.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Article</th><th>Catégorie</th><th>Prix</th><th>Stock</th><th>État</th><th>Actions</th></tr></thead><tbody>{products.map((p) => <tr key={p.id}><td><div className="admin-product-cell"><img src={productImageUrl(p.image_path)} alt="" /><span><b>{p.name}</b><small>/{p.slug}</small></span></div></td><td>{categories.find((c) => c.id === p.category_id)?.name || "—"}</td><td>{money(p.price_ar)}</td><td>{p.stock}</td><td><span className={p.is_active ? "status-pill active" : "status-pill"}>{p.is_active ? "En ligne" : "Masqué"}</span></td><td><button className="text-action" onClick={() => setEditingProduct(p)}>Modifier</button><button className="danger-action" onClick={() => void deleteProduct(p.id)} aria-label="Supprimer"><Trash2 size={16} /></button></td></tr>)}</tbody></table></div> : <div className="admin-empty"><Package size={28} /><p>Aucun article pour le moment. Ajoutez votre premier produit.</p></div>}</section>}
    {tab === "categories" && <section className="admin-section"><div className="admin-section-head"><div><h2>Menus et sous-menus</h2><p>Une catégorie sans parent est un menu principal ; choisissez un parent pour créer un sous-menu.</p></div></div><form className="admin-form-card compact-form" onSubmit={saveCategory}><div className="form-grid"><label>Nom du menu<input value={categoryName} onChange={(e) => setCategoryName(e.target.value)} required /></label><label>Menu parent (facultatif)<select value={parentId} onChange={(e) => setParentId(e.target.value)}><option value="">Menu principal</option>{categories.filter((c) => !c.parent_id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div><button className="button button-dark" type="submit" disabled={busy}><Plus size={16} /> Ajouter le menu</button></form><div className="category-admin-list">{categories.map((category) => <div className={`category-admin-row ${category.parent_id ? "nested" : ""}`} key={category.id}><span>{category.parent_id ? "↳" : "▸"}</span><b>{category.name}</b><small>{category.parent_id ? `Sous-menu de ${categories.find((c) => c.id === category.parent_id)?.name || "—"}` : "Menu principal"}</small><button className="danger-action" onClick={() => void deleteCategory(category.id)} aria-label="Supprimer"><Trash2 size={16} /></button></div>)}</div></section>}
    {tab === "orders" && <section className="admin-section"><div className="admin-section-head"><div><h2>Suivi des commandes</h2><p>Vérifiez l’acompte et mettez à jour l’état de chaque commande.</p></div></div>{orders.length ? <div className="admin-order-list">{orders.map((order) => <article className="admin-order-card" key={order.id}><div className="order-card-head"><div><b>{order.order_code}</b><small>{new Date(order.created_at).toLocaleString("fr-FR")}</small></div><select aria-label="Statut de commande" value={order.status} onChange={(e) => void updateOrder(order.id, e.target.value)}><option value="awaiting_deposit">En attente d’acompte</option><option value="proof_submitted">Preuve reçue</option><option value="deposit_verified">Acompte confirmé</option><option value="preparing">En préparation</option><option value="shipped">Expédiée</option><option value="delivered">Terminée</option><option value="cancelled">Annulée</option></select></div><div className="order-columns"><div><h4>Client</h4><p>{order.customer_name}<br />{order.customer_phone}<br />{order.customer_email || ""}</p><h4>Livraison</h4><p>{order.delivery_type === "pickup" ? "Récupération gratuite" : <>{order.delivery_address}, {order.city}{order.region ? `, ${order.region}` : ""}<br />{order.delivery_type === "tana" ? "Antananarivo · 5 000 Ar" : `Province · ${order.delivery_provider || "transporteur à confirmer"}`}</>}</p></div><div><h4>Articles</h4>{items.filter((i) => i.order_id === order.id).map((item, index) => <p key={index}>{item.product_name} × {item.quantity} — {money(item.unit_price_ar * item.quantity)}</p>)}<h4>Paiement : {order.payment_method === "cash" ? "Espèces" : order.payment_method === "bank_transfer" ? "Virement bancaire (ancienne commande)" : "Mobile Money"}</h4><h4>Acompte : {money(order.deposit_due_ar)}</h4><p>Sous-total {money(order.subtotal_ar)} · {order.delivery_type === "pickup" ? "Récupération gratuite" : `Livraison ${order.shipping_fee_ar ? money(order.shipping_fee_ar) : "à confirmer"}`}</p></div></div><div className="order-card-footer">{order.payment_method === "mobile_money" ? <button className="button button-outline" onClick={() => void openProof(order)}><ImagePlus size={16} /> {order.payment_proof_path ? "Voir la preuve" : "Aucune preuve"}</button> : <span>{order.status === "awaiting_deposit" ? "Acompte en espèces à confirmer" : "Paiement en espèces"}</span>}<span>{order.payment_method === "mobile_money" ? order.payment_proof_path ? <><Check size={14} /> Preuve jointe</> : "Preuve non jointe" : "Solde à régler à la remise"}</span></div></article>)}</div> : <div className="admin-empty"><Package size={28} /><p>Aucune commande pour le moment.</p></div>}</section>}
    {tab === "settings" && <section className="admin-section"><div className="admin-section-head"><div><h2>Personnaliser la boutique</h2><p>Gérez l’image d’accueil, les produits mis en avant et les coordonnées de paiement.</p></div></div><form className="admin-form-card" onSubmit={saveSettings}><label>Image de la page d’accueil (JPEG, PNG ou WebP, 5 Mo max)<input name="hero_image" type="file" accept="image/jpeg,image/png,image/webp" /></label>{settings.home_hero_image && <div className="settings-image-preview"><img src={productImageUrl(settings.home_hero_image)} alt="Image d’accueil actuelle" /><span>Image actuelle</span></div>}<fieldset className="featured-settings"><legend>Rubrique « Trouvailles du moment »</legend><label>Titre de la rubrique<input name="featured_title" maxLength={100} defaultValue={settings.featured_title} /></label><label>Texte sous le titre<textarea name="featured_description" rows={2} maxLength={240} defaultValue={settings.featured_description} /></label><div className="featured-choice-heading"><b>Produits à mettre en avant</b><span>{settings.featured_product_ids.length} sélectionné(s)</span></div><p className="featured-choice-help">Sélectionnez jusqu’à 12 produits actifs. Si aucun produit n’est sélectionné, les six premiers articles actifs seront affichés automatiquement.</p><div className="featured-product-options">{products.filter((product) => product.is_active && product.stock > 0).map((product) => { const checked = settings.featured_product_ids.includes(product.id); const atLimit = settings.featured_product_ids.length >= 12 && !checked; return <label className="featured-product-option" key={product.id}><input type="checkbox" checked={checked} disabled={atLimit} onChange={(event) => setSettings((current) => ({ ...current, featured_product_ids: event.target.checked ? [...current.featured_product_ids, product.id] : current.featured_product_ids.filter((id) => id !== product.id) }))} /><img src={productImageUrl(product.image_path)} alt="" /><span>{product.name}<small>{money(product.price_ar)}</small></span></label>; })}{products.every((product) => !product.is_active || product.stock < 1) && <p className="featured-choice-help">Aucun article actif et en stock à sélectionner.</p>}</div></fieldset><label>Instructions Mobile Money<textarea name="mobile_money_instructions" rows={3} defaultValue={settings.mobile_money_instructions} placeholder="Opérateur, numéro, nom du bénéficiaire…" /></label><p className="featured-choice-help">Les clients peuvent payer l’acompte par Mobile Money ou en espèces. Le solde est réglé à la récupération ou à la livraison.</p><button className="button button-dark" type="submit" disabled={busy}><Save size={16} /> {busy ? "Enregistrement…" : "Enregistrer les paramètres"}</button></form></section>}
    </main></div>;
}
