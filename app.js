/* TAPSHIPP storefront v2
   ------------------------------------------------------------------
   Everything the website shows comes from your Google Sheet through
   the Apps Script web app below. To change products, use the Product
   Manager (<API_URL>?page=admin) or edit the Products sheet.
*/
const CONFIG = {
  API_URL: "https://script.google.com/macros/s/AKfycbw1oaSik-8vD_kEl2yNKWTU5HUbQT-3zQ-RImWyMGszb1IpcaTAVLHKpWANUIYNGNkz/exec",
  RAZORPAY_KEY_ID: "rzp_live_TgLVSTx6twXbmO",   // Key ID is public. NEVER put the Key Secret here.
  CURRENCY: "INR",
  STORE_NAME: "TAPSHIPP",
  // Defaults — the Settings sheet overrides these once the v2 backend is deployed.
  WHATSAPP: "918075425105",
  INSTAGRAM: "https://www.instagram.com/tap_shipp",
  EMAIL: "tapshippstoreonline@gmail.com",
  HELP_DESK: "https://docs.google.com/forms/d/e/1FAIpQLSd2cRMRgKp8Gcm7FqmXLo8nlB10rvt4RDgjiMleQ8uYyAydCQ/viewform?usp=dialog",
  CACHE_KEY: "tapshipp_catalog_v2",
  CART_KEY: "tapshipp_cart",
  SESSION_KEY: "tapshipp_session",
  ADDRESS_KEY: "tapshipp_address"
};

/* ================= Utilities ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = new Intl.NumberFormat("en-IN", {style: "currency", currency: CONFIG.CURRENCY, maximumFractionDigits: 0});
const fmt2 = new Intl.NumberFormat("en-IN", {style: "currency", currency: CONFIG.CURRENCY, minimumFractionDigits: 0, maximumFractionDigits: 2});
const money = n => (Number(n) % 1 ? fmt2 : fmt).format(Number(n) || 0);
const params = () => new URLSearchParams(location.search);
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} }
};
const PLACEHOLDER = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#eef2f8"/><g fill="none" stroke="#b7c3d8" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"><path d="M120 150h20l28 100h96l24-74H158"/><circle cx="180" cy="280" r="10"/><circle cx="250" cy="280" r="10"/></g></svg>');
const img = (src, alt, extra = "") => `<img src="${esc(src || PLACEHOLDER)}" alt="${esc(alt)}" ${extra} onerror="this.onerror=null;this.src='${PLACEHOLDER}'">`;
const slugParam = s => encodeURIComponent(s);
const catUrl = (cat, sub) => "index.html?" + (cat ? "cat=" + slugParam(cat) : "") + (sub ? "&sub=" + slugParam(sub) : "") + "#products";
const productUrl = p => "product.html?id=" + encodeURIComponent(p.id);
const discount = p => p.mrp > p.price ? Math.round((p.mrp - p.price) / p.mrp * 100) : 0;

const ICON = {
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2"/><circle cx="10" cy="20.5" r="1.3"/><circle cx="17" cy="20.5" r="1.3"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  chev: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2s.2-1.1.1-1.2-.2-.2-.5-.3z"/></svg>',
  ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>'
};

function toast(msg, opts = {}) {
  let t = $("#toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
  t.className = "toast" + (opts.error ? " err" : "");
  t.innerHTML = `<span>${esc(msg)}</span>` + (opts.action ? `<button type="button">${esc(opts.action)}</button>` : "");
  if (opts.action) t.querySelector("button").onclick = () => { t.classList.remove("on"); opts.onAction && opts.onAction(); };
  requestAnimationFrame(() => t.classList.add("on"));
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove("on"), opts.error ? 5000 : 3000);
}

/* ================= API ================= */
const api = {
  async get(action) {
    const r = await fetch(`${CONFIG.API_URL}?action=${action}`, {cache: "no-store"});
    if (!r.ok) throw new Error("Store service unavailable (" + r.status + ")");
    return r.json();
  },
  async post(payload) {
    const r = await fetch(CONFIG.API_URL, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(payload)});
    const data = await r.json().catch(() => ({success: false, message: "Unexpected response from the store. Please try again."}));
    if (!r.ok || !data.success) throw new Error(data.message || "Something went wrong. Please try again.");
    return data;
  }
};

/* ================= Catalogue ================= */
let CATALOG = {products: [], categories: [], settings: {}};
let catalogReady = false;

function normalizeProduct(p) {
  const images = (Array.isArray(p.images) ? p.images : [p.image]).filter(Boolean).slice(0, 5);
  return {
    id: String(p.id ?? ""), name: String(p.name ?? "Product"), brand: String(p.brand ?? ""),
    category: String(p.category || "General"), subcategory: String(p.subcategory || ""),
    price: Number(p.price) || 0, mrp: Number(p.mrp) || Number(p.price) || 0,
    description: String(p.description ?? ""),
    features: Array.isArray(p.features) ? p.features : String(p.features || "").split("|").map(x => x.trim()).filter(Boolean),
    specifications: String(p.specifications ?? ""), stock: Math.max(0, Number(p.stock) || 0), images,
    delivery: String(p.delivery || ""), returns: String(p.returns || ""), warranty: String(p.warranty || ""),
    featured: !!p.featured, tags: String(p.tags || ""), sortOrder: Number(p.sortOrder) || 9999
  };
}

/** Builds the category tree from products — used when the backend hasn't been upgraded yet. */
function deriveCategories(products) {
  const map = new Map();
  products.forEach(p => {
    if (!map.has(p.category)) map.set(p.category, {name: p.category, icon: "", count: 0, subs: new Map()});
    const c = map.get(p.category); c.count++;
    if (p.subcategory) c.subs.set(p.subcategory, (c.subs.get(p.subcategory) || 0) + 1);
  });
  return [...map.values()].map(c => ({name: c.name, icon: c.icon, count: c.count, subcategories: [...c.subs].map(([name, count]) => ({name, count, icon: ""}))}));
}

function applyCatalog(raw) {
  const products = (raw.products || []).map(normalizeProduct).filter(p => p.id);
  CATALOG = {
    products,
    categories: Array.isArray(raw.categories) && raw.categories.length ? raw.categories : deriveCategories(products),
    settings: raw.settings || {}
  };
  catalogReady = true;
}

async function fetchCatalog() {
  let data = await api.get("catalog");
  if (!data.success) data = await api.get("products"); // v1 backend fallback
  if (!data.success || !Array.isArray(data.products)) throw new Error(data.message || "Invalid catalogue response");
  return {products: data.products, categories: data.categories || [], settings: data.settings || {}};
}

/** Shows the saved catalogue instantly, then refreshes it in the background (stale-while-revalidate). */
async function loadCatalog(onUpdate) {
  const cached = store.get(CONFIG.CACHE_KEY, null);
  if (cached && cached.data) {
    applyCatalog(cached.data);
    fetchCatalog().then(fresh => {
      const changed = JSON.stringify(fresh) !== JSON.stringify(cached.data);
      store.set(CONFIG.CACHE_KEY, {savedAt: Date.now(), data: fresh});
      if (changed) { applyCatalog(fresh); onUpdate && onUpdate(); }
    }).catch(e => console.warn("Background refresh failed", e));
    return true;
  }
  try {
    const fresh = await fetchCatalog();
    store.set(CONFIG.CACHE_KEY, {savedAt: Date.now(), data: fresh});
    applyCatalog(fresh);
    return true;
  } catch (e) {
    console.error(e);
    return false;
  }
}

const setting = (k, d) => (CATALOG.settings && CATALOG.settings[k] !== undefined && CATALOG.settings[k] !== "") ? CATALOG.settings[k] : d;
const whatsapp = () => String(setting("whatsapp", CONFIG.WHATSAPP)).replace(/\D/g, "");
const waLink = text => `https://wa.me/${whatsapp()}?text=${encodeURIComponent(text)}`;
function deliveryFor(subtotal) {
  const charge = Number(setting("deliveryCharge", 0)) || 0, freeAbove = Number(setting("freeDeliveryAbove", 0)) || 0;
  if (charge <= 0 || (freeAbove > 0 && subtotal >= freeAbove)) return 0;
  return charge;
}
function deliveryHeadline() {
  const charge = Number(setting("deliveryCharge", 0)) || 0, freeAbove = Number(setting("freeDeliveryAbove", 0)) || 0;
  if (charge <= 0) return "Free delivery on every order";
  if (freeAbove > 0) return `Free delivery above ${money(freeAbove)}`;
  return `Delivery ${money(charge)} per order`;
}

/* ================= Cart ================= */
const cart = {
  items() { const c = store.get(CONFIG.CART_KEY, []); return Array.isArray(c) ? c.filter(x => x && x.id && x.qty > 0) : []; },
  save(c) { store.set(CONFIG.CART_KEY, c); updateCartBadges(); renderCartDrawer(); },
  count() { return this.items().reduce((s, x) => s + Number(x.qty || 0), 0); },
  lines() { return this.items().map(c => ({...c, p: CATALOG.products.find(p => p.id === c.id)})); },
  add(id, qty = 1) {
    const p = CATALOG.products.find(x => x.id === id); if (!p) return false;
    if (p.stock <= 0) { toast("Sorry, this item is sold out.", {error: true}); return false; }
    const c = this.items(), item = c.find(x => x.id === id);
    const have = item ? item.qty : 0;
    if (have >= p.stock) { toast(`Only ${p.stock} available — already in your cart.`, {error: true}); return false; }
    const next = Math.min(have + qty, p.stock, 20);
    if (item) item.qty = next; else c.push({id, qty: next});
    this.save(c);
    $$(".badge[data-cart]").forEach(b => { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); });
    return true;
  },
  setQty(id, qty) {
    const p = CATALOG.products.find(x => x.id === id);
    let c = this.items();
    if (qty <= 0) c = c.filter(x => x.id !== id);
    else { const it = c.find(x => x.id === id); if (it) it.qty = Math.min(qty, p ? p.stock : qty, 20); }
    this.save(c);
  },
  clear() { this.save([]); }
};

function updateCartBadges() {
  const n = cart.count();
  $$(".badge[data-cart]").forEach(b => { b.textContent = n; b.classList.toggle("hidden", n === 0); });
}

function addAndNotify(id, qty = 1) {
  if (cart.add(id, qty)) toast("Added to your cart", {action: "View cart", onAction: () => openDrawer("cart")});
}

/* ================= Session (customer account) ================= */
const session = {
  get() { const s = store.get(CONFIG.SESSION_KEY, null); return s && s.token ? s : null; },
  set(s) { store.set(CONFIG.SESSION_KEY, s); },
  clear() { store.del(CONFIG.SESSION_KEY); }
};

/* ================= Shell: header, drawers, footer ================= */
function renderShell() {
  const page = document.body.dataset.page;
  const announce = setting("announcement", "Free delivery on every order · Secure payments with Razorpay");
  const header = $("#site-header");
  if (header) header.outerHTML = `
    ${announce ? `<div class="announce" id="announce">${esc(announce)}</div>` : `<div id="announce"></div>`}
    <header class="site-header" id="siteHeader">
      <div class="wrap header-main">
        <button class="icon-btn menu-btn" type="button" aria-label="Open categories menu" data-open="menu">${ICON.menu}</button>
        <a class="brand" href="index.html" aria-label="TAPSHIPP home"><img src="tapshipp-logo.png" alt="" width="44" height="44"><span class="brand-name">TAPSHIPP<small>SHOP SMART. LIVE BETTER.</small></span></a>
        <div class="search" role="search">
          <form id="searchForm" autocomplete="off">
            ${ICON.search}
            <input id="searchInput" type="search" placeholder="Search for products, brands and more" aria-label="Search products" enterkeyhint="search">
            <button type="submit">Search</button>
          </form>
          <div class="suggest hidden" id="suggest" role="listbox"></div>
        </div>
        <nav class="header-actions" aria-label="Account and cart">
          <a class="account-link" href="account.html" aria-label="My account">${ICON.user}<span class="lbl" id="acctLabel">${session.get() ? "My orders" : "Sign in"}</span></a>
          <button class="icon-btn" type="button" aria-label="Open cart" data-open="cart">${ICON.cart}<span class="badge hidden" data-cart>0</span></button>
        </nav>
      </div>
      <nav class="cat-nav" aria-label="Categories"><div class="wrap"><ul id="catNav"></ul></div><div class="mega" id="mega"><div class="wrap mega-inner" id="megaInner"></div></div></nav>
    </header>
    <div class="scrim" id="scrim"></div>
    <aside class="drawer left" id="drawer-menu" aria-label="Categories" aria-hidden="true">
      <div class="drawer-head"><h3>Shop by category</h3><button class="icon-btn" data-close aria-label="Close">${ICON.close}</button></div>
      <div class="drawer-body"><div id="menuCats"></div>
        <div class="drawer-links" style="margin-top:14px">
          <a href="account.html">${ICON.user.replace("<svg", '<svg width="20" height="20"')} My account & orders</a>
          <a href="account.html#track">📦 Track an order</a>
          <a href="store-information.html">ℹ️ Store information</a>
          <a href="policies.html#returns">↩️ Returns & refunds</a>
          <a href="${esc(waLink("Hello TAPSHIPP, I need help."))}" target="_blank" rel="noopener">💬 Chat on WhatsApp</a>
        </div>
      </div>
    </aside>
    <aside class="drawer right" id="drawer-cart" aria-label="Your cart" aria-hidden="true">
      <div class="drawer-head"><h3>Your cart <span class="muted" id="cartHeadCount"></span></h3><button class="icon-btn" data-close aria-label="Close">${ICON.close}</button></div>
      <div class="drawer-body" id="cartBody"></div>
      <div class="drawer-foot" id="cartFoot"></div>
    </aside>`;

  const footer = $("#site-footer");
  if (footer) footer.outerHTML = `
    <footer class="site-footer">
      <div class="wrap foot-grid">
        <div>
          <div class="foot-brand"><img src="tapshipp-logo.png" alt="" width="46" height="46"><b>TAPSHIPP</b></div>
          <p style="margin:0;max-width:340px">Useful finds at honest prices, delivered to your door. Shop smart. Live better.</p>
          <div class="socials">
            <a href="https://wa.me/${whatsapp()}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICON.wa}</a>
            <a href="${esc(setting("instagram", CONFIG.INSTAGRAM))}" target="_blank" rel="noopener" aria-label="Instagram">${ICON.ig}</a>
            <a href="mailto:${esc(setting("supportEmail", CONFIG.EMAIL))}" aria-label="Email">${ICON.mail}</a>
          </div>
        </div>
        <div><h4>Shop</h4><ul id="footCats"><li><a href="index.html#products">All products</a></li></ul></div>
        <div><h4>Help</h4><ul>
          <li><a href="account.html">My orders</a></li>
          <li><a href="account.html#track">Track an order</a></li>
          <li><a href="${esc(CONFIG.HELP_DESK)}" target="_blank" rel="noopener">Help Desk (returns)</a></li>
          <li><a href="store-information.html#contact">Contact us</a></li>
        </ul></div>
        <div><h4>Policies</h4><ul>
          <li><a href="policies.html#shipping">Shipping & delivery</a></li>
          <li><a href="policies.html#returns">Returns & refunds</a></li>
          <li><a href="policies.html#terms">Terms & conditions</a></li>
          <li><a href="policies.html#privacy">Privacy policy</a></li>
        </ul></div>
      </div>
      <div class="wrap foot-bottom">
        <span>© ${new Date().getFullYear()} TAPSHIPP. All rights reserved.</span>
        <div class="pay-icons"><span>UPI</span><span>Cards</span><span>Netbanking</span><span>Secured by Razorpay</span></div>
      </div>
    </footer>
    <nav class="bottom-nav" aria-label="Quick navigation">
      <a href="index.html" class="${page === "home" ? "on" : ""}">${ICON.home}Home</a>
      <button type="button" data-open="menu">${ICON.grid}Categories</button>
      <button type="button" data-open="cart">${ICON.cart}<span class="badge hidden" data-cart>0</span>Cart</button>
      <a href="account.html" class="${page === "account" ? "on" : ""}">${ICON.user}Account</a>
    </nav>`;

  // Drawer wiring
  $$("[data-open]").forEach(b => b.addEventListener("click", () => openDrawer(b.dataset.open)));
  $$("[data-close]").forEach(b => b.addEventListener("click", closeDrawers));
  $("#scrim")?.addEventListener("click", closeDrawers);
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeDrawers(); hideSuggest(); closeMega(); } });

  setupSearch();
  renderShellCategories();
  updateCartBadges();
  renderCartDrawer();
}

function openDrawer(name) {
  closeDrawers();
  const d = $("#drawer-" + name); if (!d) return;
  if (name === "cart") renderCartDrawer();
  d.classList.add("on"); d.setAttribute("aria-hidden", "false");
  $("#scrim").classList.add("on"); document.body.style.overflow = "hidden";
}
function closeDrawers() {
  $$(".drawer.on").forEach(d => { d.classList.remove("on"); d.setAttribute("aria-hidden", "true"); });
  $("#scrim")?.classList.remove("on"); document.body.style.overflow = "";
}

function renderShellCategories() {
  const cats = CATALOG.categories || [];
  const p = params(), curCat = p.get("cat");
  const nav = $("#catNav");
  if (nav) {
    nav.innerHTML = `<li><button class="cn-link cn-all" type="button" id="megaBtn" aria-expanded="false">${ICON.grid.replace("<svg", '<svg width="16" height="16"')} All categories</button></li>` +
      cats.map(c => `<li><a class="cn-link ${curCat === c.name ? "on" : ""}" href="${catUrl(c.name)}" data-mega="${esc(c.name)}">${c.icon ? esc(c.icon) + " " : ""}${esc(c.name)}</a></li>`).join("");
    $("#megaInner").innerHTML = cats.map(c => `<div><h4><a href="${catUrl(c.name)}">${c.icon ? esc(c.icon) + " " : ""}${esc(c.name)}</a></h4><ul>` +
      (c.subcategories || []).map(s => `<li><a href="${catUrl(c.name, s.name)}">${esc(s.name)}</a></li>`).join("") +
      `<li><a href="${catUrl(c.name)}" style="color:var(--blue);font-weight:600">View all →</a></li></ul></div>`).join("") || '<p class="muted">Categories will appear here.</p>';
    const mega = $("#mega"), btn = $("#megaBtn");
    btn.onclick = () => { const open = !mega.classList.contains("open"); mega.classList.toggle("open", open); btn.setAttribute("aria-expanded", open); };
    const navWrap = $(".cat-nav"); let t;
    navWrap.onmouseleave = () => { t = setTimeout(closeMega, 200); };
    navWrap.onmouseenter = () => clearTimeout(t);
    btn.onmouseenter = () => { mega.classList.add("open"); btn.setAttribute("aria-expanded", "true"); };
  }
  const menu = $("#menuCats");
  if (menu) {
    menu.innerHTML = `<div class="acc"><a class="acc-btn" href="index.html#products">🛍️ All products</a></div>` + cats.map(c => `
      <div class="acc ${curCat === c.name ? "open" : ""}">
        <button class="acc-btn" type="button"><span>${esc(c.icon || "▪️")}</span>${esc(c.name)} <small class="muted">(${c.count || 0})</small><span class="chev">${ICON.chev}</span></button>
        <div class="acc-panel"><a href="${catUrl(c.name)}"><b>All ${esc(c.name)}</b></a>${(c.subcategories || []).map(s => `<a href="${catUrl(c.name, s.name)}">${esc(s.name)} <small>(${s.count || 0})</small></a>`).join("")}</div>
      </div>`).join("");
    $$(".acc-btn[type=button]", menu).forEach(b => b.onclick = () => b.parentElement.classList.toggle("open"));
    $$("a", menu).forEach(a => a.addEventListener("click", closeDrawers));
  }
  const fc = $("#footCats");
  if (fc) fc.innerHTML = `<li><a href="index.html#products">All products</a></li>` + cats.slice(0, 6).map(c => `<li><a href="${catUrl(c.name)}">${esc(c.name)}</a></li>`).join("");
  const ann = $("#announce"), text = setting("announcement", "");
  if (ann && text) { ann.className = "announce"; ann.textContent = text; }
}
function closeMega() { $("#mega")?.classList.remove("open"); $("#megaBtn")?.setAttribute("aria-expanded", "false"); }

/* Search with instant suggestions */
function matches(p, q) {
  if (!q) return true;
  const hay = `${p.name} ${p.brand} ${p.category} ${p.subcategory} ${p.tags} ${p.description}`.toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every(t => hay.includes(t));
}
function hideSuggest() { $("#suggest")?.classList.add("hidden"); }
function setupSearch() {
  const form = $("#searchForm"), input = $("#searchInput"), box = $("#suggest");
  if (!form) return;
  input.value = params().get("q") || "";
  let active = -1;
  const show = debounce(() => {
    const q = input.value.trim();
    if (q.length < 2) { hideSuggest(); return; }
    const hits = CATALOG.products.filter(p => matches(p, q)).slice(0, 6);
    active = -1;
    box.innerHTML = hits.map(p => `<a href="${productUrl(p)}" role="option">${img(p.images[0], "", 'loading="lazy"')}<span><span class="s-name">${esc(p.name)}</span><br><span class="s-meta">${esc(p.subcategory || p.category)} · ${money(p.price)}</span></span></a>`).join("") +
      `<a class="s-all" href="index.html?q=${encodeURIComponent(q)}#products">${hits.length ? "See all results" : "No quick matches — search anyway"} for “${esc(q)}”</a>`;
    box.classList.remove("hidden");
  }, 120);
  input.addEventListener("input", show);
  input.addEventListener("focus", show);
  input.addEventListener("keydown", e => {
    const links = $$("a", box); if (box.classList.contains("hidden") || !links.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); active = (active + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
      links.forEach((l, i) => l.classList.toggle("on", i === active));
    } else if (e.key === "Enter" && active > -1) { e.preventDefault(); location.href = links[active].href; }
  });
  document.addEventListener("click", e => { if (!e.target.closest(".search")) hideSuggest(); });
  form.addEventListener("submit", e => {
    e.preventDefault(); hideSuggest();
    const q = input.value.trim();
    if (document.body.dataset.page === "home") { setHomeState({q, cat: "", sub: ""}, true); input.blur(); $("#products")?.scrollIntoView({behavior: "smooth"}); }
    else location.href = "index.html?q=" + encodeURIComponent(q) + "#products";
  });
}

/* Cart drawer */
function renderCartDrawer() {
  const body = $("#cartBody"), foot = $("#cartFoot"); if (!body) return;
  const lines = cart.lines().filter(l => l.p);
  $("#cartHeadCount").textContent = lines.length ? `(${cart.count()})` : "";
  if (!lines.length) {
    body.innerHTML = `<div class="cart-empty"><div class="big">🛒</div><p><b style="color:var(--ink)">Your cart is empty</b><br>Find something you'll love.</p><a class="btn btn-primary" href="index.html#products">Start shopping</a></div>`;
    foot.innerHTML = ""; return;
  }
  const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0), del = deliveryFor(subtotal);
  body.innerHTML = lines.map(l => `
    <div class="cart-line">
      <a href="${productUrl(l.p)}">${img(l.p.images[0], l.p.name)}</a>
      <div><h4><a href="${productUrl(l.p)}">${esc(l.p.name)}</a></h4>
        <div class="qty sm"><button data-q="${esc(l.id)}" data-d="-1" aria-label="Decrease">−</button><span>${l.qty}</span><button data-q="${esc(l.id)}" data-d="1" aria-label="Increase">+</button></div>
        ${l.qty >= l.p.stock ? `<div class="muted" style="font-size:11.5px;margin-top:4px">Max available</div>` : ""}
      </div>
      <div style="text-align:right"><div class="price-sm">${money(l.p.price * l.qty)}</div><button class="link-btn" data-rm="${esc(l.id)}">Remove</button></div>
    </div>`).join("");
  foot.innerHTML = `
    <div class="sum-line" style="border:0;padding:4px 0"><span>Subtotal</span><b>${money(subtotal)}</b></div>
    <div class="sum-line" style="border:0;padding:4px 0 12px"><span>Delivery</span>${del ? `<b>${money(del)}</b>` : `<span class="free">FREE</span>`}</div>
    <a class="btn btn-gold btn-block btn-lg" href="checkout.html">Checkout · ${money(subtotal + del)}</a>`;
  $$("[data-q]", body).forEach(b => b.onclick = () => {
    const l = cart.items().find(x => x.id === b.dataset.q); if (!l) return;
    if (Number(b.dataset.d) > 0) cart.add(b.dataset.q, 1); else cart.setQty(b.dataset.q, l.qty - 1);
    refreshPage();
  });
  $$("[data-rm]", body).forEach(b => b.onclick = () => { cart.setQty(b.dataset.rm, 0); refreshPage(); });
}

/* ================= Product card ================= */
function cardHTML(p) {
  const off = discount(p), out = p.stock <= 0, low = !out && p.stock <= 5;
  return `<article class="card">
    <a class="card-media" href="${productUrl(p)}" aria-label="${esc(p.name)}">${img(p.images[0], p.name, 'loading="lazy" decoding="async"')}
      ${out ? `<span class="tag soldout">Sold out</span>` : off ? `<span class="tag">${off}% OFF</span>` : ""}
      ${low ? `<span class="tag low">Only ${p.stock} left</span>` : ""}
    </a>
    <div class="card-body">
      <div class="card-cat">${esc(p.subcategory || p.category)}${p.brand ? " · " + esc(p.brand) : ""}</div>
      <h3><a href="${productUrl(p)}">${esc(p.name)}</a></h3>
      <div class="price-row"><span class="price">${money(p.price)}</span>${off ? `<span class="mrp">${money(p.mrp)}</span>` : ""}</div>
      <button class="btn btn-primary add" type="button" data-add="${esc(p.id)}" ${out ? "disabled" : ""}>${out ? "Sold out" : "Add to cart"}</button>
    </div>
  </article>`;
}
function bindAdd(root = document) {
  $$("[data-add]", root).forEach(b => b.onclick = () => {
    addAndNotify(b.dataset.add, 1);
    b.classList.add("in"); b.textContent = "✓ Added"; setTimeout(() => { b.classList.remove("in"); b.textContent = "Add to cart"; }, 1400);
  });
}
const skeletons = n => Array.from({length: n}, () => `<div class="card sk"><div class="card-media"><div class="skel"></div></div><div class="card-body"><div class="skel" style="height:10px;width:50%"></div><div class="skel" style="height:14px"></div><div class="skel" style="height:14px;width:70%"></div><div class="skel" style="height:36px;border-radius:999px;margin-top:8px"></div></div></div>`).join("");
function errorState(retry) {
  return `<div class="state" style="grid-column:1/-1"><div class="big">📡</div><h3>We couldn't load the store</h3><p>Please check your internet connection and try again.</p><button class="btn btn-primary" type="button" id="${retry}">Try again</button></div>`;
}

/* ================= HOME ================= */
let homeState = {cat: "", sub: "", q: "", sort: "featured", inStock: false};

function readHomeState() {
  const p = params();
  homeState = {cat: p.get("cat") || "", sub: p.get("sub") || "", q: p.get("q") || "", sort: p.get("sort") || "featured", inStock: p.get("stock") === "1"};
}
function setHomeState(patch, push) {
  homeState = {...homeState, ...patch};
  const u = new URLSearchParams();
  if (homeState.cat) u.set("cat", homeState.cat);
  if (homeState.sub) u.set("sub", homeState.sub);
  if (homeState.q) u.set("q", homeState.q);
  if (homeState.sort !== "featured") u.set("sort", homeState.sort);
  if (homeState.inStock) u.set("stock", "1");
  const url = "index.html" + (u.toString() ? "?" + u : "") + "#products";
  history[push ? "pushState" : "replaceState"](null, "", url);
  renderHome();
  renderShellCategories();
}

function renderHome() {
  const {cat, sub, q, sort, inStock} = homeState;
  const filtering = !!(cat || q);
  const s = CATALOG.settings || {};

  // Hero
  const hero = $("#hero");
  if (hero) {
    hero.classList.toggle("hidden", filtering);
    const desk = s.heroImage || "hero-banner.jpg", mob = s.heroImageMobile || desk;
    const link = s.heroLink || "#products";
    hero.innerHTML = `<a href="${esc(link)}" aria-label="${esc(s.heroAlt || "Shop the TAPSHIPP sale")}"><picture><source media="(max-width:760px)" srcset="${esc(mob)}"><img src="${esc(desk)}" alt="${esc(s.heroAlt || "TAPSHIPP sale — big deals, better finds. Shop now.")}" fetchpriority="high" width="2158" height="729"></picture><span class="live"><i></i>LIVE SALE</span><span class="sweep"></span></a>`;
  }

  // Category tiles
  const tilesSec = $("#catSection");
  if (tilesSec) {
    tilesSec.classList.toggle("hidden", filtering || !CATALOG.categories.length);
    $("#catTiles").innerHTML = CATALOG.categories.map(c => `<a class="cat-tile" href="${catUrl(c.name)}" data-cat="${esc(c.name)}"><div class="ic">${esc(c.icon || "🛍️")}</div><b>${esc(c.name)}</b><small>${c.count} item${c.count === 1 ? "" : "s"}</small></a>`).join("");
    $$("#catTiles [data-cat]").forEach(a => a.onclick = e => { e.preventDefault(); setHomeState({cat: a.dataset.cat, sub: "", q: ""}, true); $("#products").scrollIntoView({behavior: "smooth"}); });
  }

  // Featured
  const featSec = $("#featuredSection"), featured = CATALOG.products.filter(p => p.featured && p.stock > 0).slice(0, 8);
  if (featSec) {
    featSec.classList.toggle("hidden", filtering || !featured.length);
    $("#featuredGrid").innerHTML = featured.map(cardHTML).join(""); bindAdd($("#featuredGrid"));
  }

  // Listing
  let list = CATALOG.products.filter(p => (!cat || p.category === cat) && (!sub || p.subcategory === sub) && matches(p, q) && (!inStock || p.stock > 0));
  const sorters = {
    featured: (a, b) => (b.stock > 0) - (a.stock > 0) || (b.featured - a.featured) || (a.sortOrder - b.sortOrder),
    "price-low": (a, b) => a.price - b.price, "price-high": (a, b) => b.price - a.price,
    discount: (a, b) => discount(b) - discount(a), name: (a, b) => a.name.localeCompare(b.name)
  };
  list = list.slice().sort(sorters[sort] || sorters.featured);

  const catObj = CATALOG.categories.find(c => c.name === cat);
  $("#listCrumbs").innerHTML = filtering ? `<a href="index.html">Home</a>` +
    (cat ? `<span class="sep">/</span>${sub ? `<a href="${catUrl(cat)}" data-crumb-cat>${esc(cat)}</a><span class="sep">/</span><span>${esc(sub)}</span>` : `<span>${esc(cat)}</span>`}` : "") +
    (q ? `<span class="sep">/</span><span>Search</span>` : "") : "";
  $("#listCrumbs").classList.toggle("hidden", !filtering);
  $("[data-crumb-cat]")?.addEventListener("click", e => { e.preventDefault(); setHomeState({sub: ""}, true); });

  $("#listEyebrow").textContent = q ? "Search results" : cat ? (sub ? cat : "Category") : "Handpicked for you";
  $("#listTitle").textContent = q ? `Results for “${q}”` : (sub || cat || "Explore our products");

  // Subcategory chips
  const chips = $("#subChips");
  if (catObj && (catObj.subcategories || []).length) {
    chips.classList.remove("hidden");
    chips.innerHTML = `<button class="chip ${!sub ? "on" : ""}" data-sub="">All ${esc(cat)} <small>${catObj.count}</small></button>` +
      catObj.subcategories.map(s2 => `<button class="chip ${sub === s2.name ? "on" : ""}" data-sub="${esc(s2.name)}">${s2.icon ? esc(s2.icon) + " " : ""}${esc(s2.name)} <small>${s2.count}</small></button>`).join("");
    $$("[data-sub]", chips).forEach(b => b.onclick = () => setHomeState({sub: b.dataset.sub}, true));
  } else if (!cat && !q && CATALOG.categories.length) {
    chips.classList.remove("hidden");
    chips.innerHTML = `<button class="chip on" data-c="">All products <small>${CATALOG.products.length}</small></button>` +
      CATALOG.categories.map(c => `<button class="chip" data-c="${esc(c.name)}">${c.icon ? esc(c.icon) + " " : ""}${esc(c.name)} <small>${c.count}</small></button>`).join("");
    $$("[data-c]", chips).forEach(b => b.onclick = () => setHomeState({cat: b.dataset.c, sub: ""}, true));
  } else chips.classList.add("hidden");

  $("#resultCount").textContent = `${list.length} product${list.length === 1 ? "" : "s"}`;
  $("#sortSelect").value = sort; $("#inStock").checked = inStock;
  const grid = $("#productGrid");
  grid.innerHTML = list.map(cardHTML).join("");
  bindAdd(grid);
  const empty = $("#emptyState");
  empty.classList.toggle("hidden", list.length > 0);
  if (!list.length) {
    $("#emptyText").textContent = q ? `Nothing matched “${q}”. Try a shorter word or browse categories.` : "No products here yet — check back soon.";
  }
  document.title = (sub || cat || (q ? `Search: ${q}` : "")) ? `${sub || cat || "Search: " + q} | TAPSHIPP` : "TAPSHIPP | Shop smart. Live better.";
}

function setupHome() {
  readHomeState();
  $("#sortSelect").onchange = e => setHomeState({sort: e.target.value});
  $("#inStock").onchange = e => setHomeState({inStock: e.target.checked});
  $("#clearFilters").onclick = () => { $("#searchInput").value = ""; setHomeState({cat: "", sub: "", q: "", inStock: false}, true); };
  window.addEventListener("popstate", () => { readHomeState(); renderHome(); renderShellCategories(); });
  $$(".trust-delivery").forEach(el => el.textContent = deliveryHeadline());
}

/* ================= PRODUCT ================= */
let pdQty = 1;
function parseSpecs(text) {
  const parts = String(text || "").split(/\||\n/).map(x => x.trim()).filter(Boolean);
  const rows = parts.map(x => { const i = x.indexOf(":"); return i > 0 ? [x.slice(0, i).trim(), x.slice(i + 1).trim()] : null; });
  if (rows.length && rows.every(Boolean)) return `<table class="specs">${rows.map(r => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join("")}</table>`;
  return parts.length ? `<p>${parts.map(esc).join("<br>")}</p>` : "";
}

function renderProduct() {
  const root = $("#productRoot"), id = params().get("id");
  const p = CATALOG.products.find(x => x.id === id);
  if (!p) {
    root.innerHTML = `<div class="state" style="margin-top:24px"><div class="big">🔎</div><h3>Product not found</h3><p>It may have been removed or the link is incorrect.</p><a class="btn btn-primary" href="index.html#products">Browse products</a></div>`;
    $("#relatedSec").classList.add("hidden"); $("#stickyBuy")?.remove(); return;
  }
  const off = discount(p), out = p.stock <= 0, low = !out && p.stock <= 5;
  const imgs = p.images.length ? p.images : [PLACEHOLDER];
  pdQty = Math.min(pdQty, Math.max(1, p.stock));
  document.title = `${p.name} | TAPSHIPP`;
  $('meta[name="description"]')?.setAttribute("content", (p.description || p.name).slice(0, 155));
  const deliveryText = p.delivery || `${deliveryHeadline()}. Orders are dispatched after payment is verified; delivery time depends on your location.`;
  const returnsText = p.returns || "Replacement or return within 5 days of delivery for damaged, defective or wrong items. Record a clear unboxing video and raise a request through our Help Desk with your Order ID.";

  root.innerHTML = `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span class="sep">/</span><a href="${catUrl(p.category)}">${esc(p.category)}</a>${p.subcategory ? `<span class="sep">/</span><a href="${catUrl(p.category, p.subcategory)}">${esc(p.subcategory)}</a>` : ""}</nav>
    <div class="pd">
      <div class="gallery">
        <div class="g-main"><div class="g-track" id="gTrack">${imgs.map((u, i) => img(u, `${p.name} — photo ${i + 1}`, i ? 'loading="lazy"' : 'fetchpriority="high"')).join("")}</div>
          ${imgs.length > 1 ? `<div class="g-dots" id="gDots">${imgs.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("")}</div>` : ""}
          ${off && !out ? `<span class="tag" style="font-size:12px">${off}% OFF</span>` : ""}
        </div>
        ${imgs.length > 1 ? `<div class="g-thumbs" id="gThumbs">${imgs.map((u, i) => `<button type="button" class="${i ? "" : "on"}" data-i="${i}" aria-label="Show photo ${i + 1}">${img(u, "", 'loading="lazy"')}</button>`).join("")}</div>` : ""}
      </div>
      <div class="pd-info">
        <span class="eyebrow">${esc(p.subcategory || p.category)}</span>
        <h1>${esc(p.name)}</h1>
        ${p.brand ? `<div class="pd-brand">Brand: <b>${esc(p.brand)}</b></div>` : ""}
        <div class="pd-price"><span class="price">${money(p.price)}</span>${off ? `<span class="mrp">MRP ${money(p.mrp)}</span><span class="save-pill">Save ${money(p.mrp - p.price)} (${off}%)</span>` : ""}</div>
        <div class="tax-note">Inclusive of all taxes · ${esc(deliveryHeadline())}</div>
        <div class="stock-line ${out ? "out" : low ? "low" : "in"}"><i></i>${out ? "Currently out of stock" : low ? `Hurry — only ${p.stock} left` : "In stock, ready to ship"}</div>
        ${p.description ? `<p style="margin:0 0 6px">${esc(p.description)}</p>` : ""}
        <div class="buy-row">
          <div class="qty" aria-label="Quantity"><button type="button" id="qMinus" aria-label="Decrease">−</button><span id="qVal">${pdQty}</span><button type="button" id="qPlus" aria-label="Increase">+</button></div>
          <button class="btn btn-outline btn-lg" id="pdAdd" ${out ? "disabled" : ""}>Add to cart</button>
          <button class="btn btn-gold btn-lg" id="pdBuy" ${out ? "disabled" : ""}>Buy now</button>
        </div>
        ${out ? `<a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="${esc(waLink(`Hi TAPSHIPP, please tell me when "${p.name}" (${p.id}) is back in stock.`))}">${ICON.wa.replace("<svg", '<svg width="18" height="18"')} Notify me on WhatsApp</a>` : ""}
        <div class="pd-perks"><div><b>🔒</b>Secure Razorpay payment</div><div><b>🚚</b>${esc(deliveryHeadline())}</div><div><b>↩️</b>5-day replacement on damage</div></div>
        ${p.features.length ? `<div class="pd-block"><h3>Key features</h3><ul class="features">${p.features.map(f => `<li>${esc(f)}</li>`).join("")}</ul></div>` : ""}
        ${p.specifications ? `<div class="pd-block"><h3>Specifications</h3>${parseSpecs(p.specifications)}</div>` : ""}
        <details class="pd-acc" open><summary>Delivery</summary><p>${esc(deliveryText)}</p></details>
        <details class="pd-acc"><summary>Returns & replacement</summary><p>${esc(returnsText)} <a href="policies.html#returns" style="color:var(--blue);font-weight:600">Full policy</a></p></details>
        ${p.warranty ? `<details class="pd-acc"><summary>Warranty</summary><p>${esc(p.warranty)}</p></details>` : ""}
        <div class="share-row">
          <a class="btn btn-outline" target="_blank" rel="noopener" href="${esc(waLink(`Hi TAPSHIPP, I have a question about "${p.name}" (${p.id}).`))}">💬 Ask on WhatsApp</a>
          <button class="btn btn-outline" type="button" id="shareBtn">↗ Share</button>
        </div>
      </div>
    </div>`;

  // Sticky buy bar (phones)
  let sticky = $("#stickyBuy");
  if (!sticky) { sticky = document.createElement("div"); sticky.id = "stickyBuy"; sticky.className = "sticky-buy"; document.body.appendChild(sticky); }
  sticky.innerHTML = `<button class="btn btn-outline" ${out ? "disabled" : ""} data-sb="add">Add to cart</button><button class="btn btn-gold" ${out ? "disabled" : ""} data-sb="buy">Buy now · ${money(p.price)}</button>`;

  // Gallery behaviour
  const track = $("#gTrack");
  const go = i => track.scrollTo({left: track.clientWidth * i, behavior: "smooth"});
  $$("#gThumbs button").forEach(b => b.onclick = () => go(Number(b.dataset.i)));
  track.addEventListener("scroll", debounce(() => {
    const i = Math.round(track.scrollLeft / track.clientWidth);
    $$("#gDots i").forEach((d, j) => d.classList.toggle("on", i === j));
    $$("#gThumbs button").forEach((d, j) => d.classList.toggle("on", i === j));
  }, 60));

  const max = Math.max(1, Math.min(p.stock, 20));
  $("#qMinus").onclick = () => { pdQty = Math.max(1, pdQty - 1); $("#qVal").textContent = pdQty; };
  $("#qPlus").onclick = () => { if (pdQty >= max) toast(`Maximum ${max} for this item`); pdQty = Math.min(max, pdQty + 1); $("#qVal").textContent = pdQty; };
  const add = () => addAndNotify(p.id, pdQty);
  const buy = () => { const inCart = cart.items().find(x => x.id === p.id); if (inCart || cart.add(p.id, pdQty)) location.href = "checkout.html"; };
  $("#pdAdd").onclick = add; $("#pdBuy").onclick = buy;
  $$("[data-sb]", sticky).forEach(b => b.onclick = b.dataset.sb === "add" ? add : buy);
  $("#shareBtn").onclick = async () => {
    const data = {title: p.name, text: `${p.name} — ${money(p.price)} on TAPSHIPP`, url: location.href};
    if (navigator.share) { try { await navigator.share(data); } catch {} }
    else { try { await navigator.clipboard.writeText(location.href); toast("Link copied"); } catch { prompt("Copy this link", location.href); } }
  };

  // Structured data for Google
  $("#ldjson")?.remove();
  const ld = document.createElement("script"); ld.type = "application/ld+json"; ld.id = "ldjson";
  ld.textContent = JSON.stringify({"@context": "https://schema.org", "@type": "Product", name: p.name, image: p.images, description: p.description, sku: p.id,
    brand: p.brand ? {"@type": "Brand", name: p.brand} : undefined,
    offers: {"@type": "Offer", priceCurrency: "INR", price: p.price, availability: out ? "https://schema.org/OutOfStock" : "https://schema.org/InStock", url: location.href}});
  document.head.appendChild(ld);

  // Related: same subcategory first, then same category
  const rel = CATALOG.products.filter(x => x.id !== p.id && x.stock > 0)
    .map(x => ({x, score: (x.subcategory && x.subcategory === p.subcategory ? 2 : 0) + (x.category === p.category ? 1 : 0)}))
    .filter(r => r.score > 0).sort((a, b) => b.score - a.score).slice(0, 8).map(r => r.x);
  const relFill = rel.length >= 4 ? rel : rel.concat(CATALOG.products.filter(x => x.id !== p.id && x.stock > 0 && !rel.includes(x)).slice(0, 4 - rel.length));
  $("#relatedSec").classList.toggle("hidden", !relFill.length);
  $("#relatedGrid").innerHTML = relFill.map(cardHTML).join(""); bindAdd($("#relatedGrid"));
  $("#relatedMore").href = catUrl(p.category, p.subcategory);
}

/* ================= CHECKOUT ================= */
function renderCheckoutItems() {
  const lines = cart.lines(), valid = lines.filter(l => l.p && l.p.stock > 0), invalid = lines.filter(l => !l.p || l.p.stock <= 0);
  const empty = !valid.length;
  $("#checkoutEmpty").classList.toggle("hidden", !empty);
  $("#checkoutLayout").classList.toggle("hidden", empty);
  if (empty) return;
  // Clamp quantities to current stock
  let changed = false;
  const c = cart.items().map(it => { const p = CATALOG.products.find(x => x.id === it.id); if (p && it.qty > p.stock && p.stock > 0) { changed = true; return {...it, qty: p.stock}; } return it; });
  if (changed) { store.set(CONFIG.CART_KEY, c); toast("Some quantities were reduced to match available stock."); return renderCheckoutItems(); }

  $("#coItems").innerHTML = valid.map(l => `
    <div class="cart-line">
      <a href="${productUrl(l.p)}">${img(l.p.images[0], l.p.name)}</a>
      <div><h4>${esc(l.p.name)}</h4><div class="muted" style="font-size:12.5px;margin-bottom:6px">${money(l.p.price)} each</div>
        <div class="qty sm"><button type="button" data-q="${esc(l.id)}" data-d="-1" aria-label="Decrease">−</button><span>${l.qty}</span><button type="button" data-q="${esc(l.id)}" data-d="1" aria-label="Increase">+</button></div></div>
      <div style="text-align:right"><div class="price-sm">${money(l.p.price * l.qty)}</div><button type="button" class="link-btn" data-rm="${esc(l.id)}">Remove</button></div>
    </div>`).join("") +
    (invalid.length ? `<div class="note-box" style="background:var(--bad-soft)"><span>⚠️</span><span>${invalid.length} item(s) in your cart are no longer available and were left out. <button type="button" class="link-btn" id="dropInvalid">Remove them</button></span></div>` : "");
  $$("[data-q]", $("#coItems")).forEach(b => b.onclick = () => {
    const it = cart.items().find(x => x.id === b.dataset.q); if (!it) return;
    if (Number(b.dataset.d) > 0) cart.add(b.dataset.q, 1); else cart.setQty(b.dataset.q, it.qty - 1);
    renderCheckoutItems();
  });
  $$("[data-rm]", $("#coItems")).forEach(b => b.onclick = () => { cart.setQty(b.dataset.rm, 0); renderCheckoutItems(); });
  $("#dropInvalid")?.addEventListener("click", () => { cart.save(cart.items().filter(it => valid.some(v => v.id === it.id))); renderCheckoutItems(); });

  const subtotal = valid.reduce((s, l) => s + l.p.price * l.qty, 0), del = deliveryFor(subtotal);
  const count = valid.reduce((s, l) => s + l.qty, 0);
  $("#sumItems").innerHTML = valid.map(l => `<div class="cart-line"><span style="position:relative">${img(l.p.images[0], "")}</span><div><h4 style="margin:0">${esc(l.p.name)}</h4><span class="muted" style="font-size:12px">Qty ${l.qty}</span></div><div class="price-sm">${money(l.p.price * l.qty)}</div></div>`).join("");
  $("#sumSubLabel").textContent = `Items (${count})`;
  $("#sumSubtotal").textContent = money(subtotal);
  $("#sumDelivery").innerHTML = del ? money(del) : `<span class="free">FREE</span>`;
  $("#sumTotal").textContent = money(subtotal + del);
  $("#payAmount").textContent = money(subtotal + del);
}

function prefillCheckout() {
  const form = $("#checkoutForm"), s = session.get();
  const saved = store.get(CONFIG.ADDRESS_KEY, {}) || {};
  const prof = (s && s.profile) || {};
  const data = {...saved, ...Object.fromEntries(Object.entries(prof).filter(([, v]) => v))};
  if (s) data.email = s.email;
  Object.entries(data).forEach(([k, v]) => { const el = form.elements[k]; if (el && !el.value && v) el.value = v; });
  if (s) { $("#acctNote").innerHTML = `Signed in as <b>${esc(s.email)}</b>. This order will appear in <a href="account.html" style="color:var(--blue);font-weight:700">My orders</a>.`; }
}

function setupCheckout() {
  const form = $("#checkoutForm"), btn = $("#placeOrderBtn"), msg = $("#checkoutMessage");
  prefillCheckout();
  renderCheckoutItems();
  const resetBtn = () => { btn.disabled = false; btn.innerHTML = `Pay <span id="payAmount">${$("#sumTotal").textContent}</span> securely →`; };

  form.addEventListener("submit", async e => {
    e.preventDefault(); msg.textContent = ""; msg.className = "msg";
    if (!form.reportValidity()) return;
    const valid = cart.lines().filter(l => l.p && l.p.stock > 0);
    if (!valid.length) { msg.textContent = "Your cart is empty."; return; }
    if (typeof Razorpay === "undefined") { msg.textContent = "The payment window could not load. Check your internet connection and refresh the page."; return; }
    const customer = Object.fromEntries(new FormData(form).entries());
    delete customer.confirm;
    customer.email = String(customer.email || "").trim().toLowerCase();
    store.set(CONFIG.ADDRESS_KEY, {customerName: customer.customerName, phone: customer.phone, email: customer.email, address: customer.address, city: customer.city, district: customer.district, state: customer.state, pincode: customer.pincode});

    btn.disabled = true; btn.textContent = "Preparing secure payment…";
    try {
      const result = await api.post({action: "createRazorpayOrder", customer, items: valid.map(l => ({productId: l.id, quantity: Number(l.qty)}))});
      sessionStorage.setItem("tapshipp_pending_order", result.orderId);
      const rzp = new Razorpay({
        key: CONFIG.RAZORPAY_KEY_ID, amount: result.amount, currency: result.currency,
        name: "TAPSHIPP", description: "Order " + result.orderId, image: new URL("tapshipp-logo.png", location.href).href,
        order_id: result.razorpayOrderId,
        prefill: {name: result.customerName, email: result.email, contact: result.phone},
        notes: {tapshipp_order_id: result.orderId}, theme: {color: "#0b2a5b"}, retry: {enabled: true},
        handler: async resp => {
          btn.disabled = true; btn.textContent = "Confirming your payment…";
          msg.className = "msg ok"; msg.textContent = "Payment received. Confirming with TAPSHIPP — please don't close this page.";
          try {
            await api.post({action: "verifyRazorpayPayment", orderId: result.orderId, razorpay_payment_id: resp.razorpay_payment_id, razorpay_order_id: resp.razorpay_order_id, razorpay_signature: resp.razorpay_signature});
            sessionStorage.setItem("tapshipp_last_order", result.orderId);
            cart.clear();
            location.href = `order-success.html?id=${encodeURIComponent(result.orderId)}`;
          } catch (err) {
            // Payment went through at Razorpay; the 15-minute check on the server will confirm it automatically.
            sessionStorage.setItem("tapshipp_last_order", result.orderId);
            cart.clear();
            location.href = `order-success.html?id=${encodeURIComponent(result.orderId)}&pending=1&pid=${encodeURIComponent(resp.razorpay_payment_id)}`;
          }
        },
        modal: {ondismiss: () => { resetBtn(); msg.className = "msg"; msg.textContent = "Payment window closed. Your order is not placed until payment is completed."; }}
      });
      rzp.on("payment.failed", r => { msg.className = "msg"; msg.textContent = (r.error && r.error.description) || "Payment failed. Please try another method."; resetBtn(); });
      rzp.open();
    } catch (err) {
      msg.textContent = err.message; resetBtn();
      if (/sold out|Only \d+ left|no longer available/i.test(err.message)) { store.del(CONFIG.CACHE_KEY); loadCatalog(renderCheckoutItems); }
    }
  });
}

/* ================= ORDER SUCCESS ================= */
function setupSuccess() {
  const p = params(), id = p.get("id") || sessionStorage.getItem("tapshipp_last_order") || "";
  $("#orderReference").textContent = id || "Not available";
  if (p.get("pending")) {
    $("#successTitle").textContent = "Payment received — confirming your order";
    $("#successText").innerHTML = `Your payment went through. Our system is confirming it and will email you within about 15 minutes. You don't need to pay again.<br><span class="muted" style="font-size:13px">Payment ID: ${esc(p.get("pid") || "")}</span>`;
    $("#successTick").textContent = "⏳"; $("#successTick").style.background = "#fff6dc";
  }
  $("#successWa").href = waLink(`Hi TAPSHIPP, I placed order ${id}.`);
}

/* ================= ACCOUNT ================= */
const STATUS_STEPS = ["Paid", "Packed", "Shipped", "Delivered"];
function statusClass(o) {
  const s = (o.status || "").toLowerCase();
  if (/cancel|refund|not completed/.test(s)) return "bad";
  if (/delivered/.test(s)) return "ok";
  if (/awaiting|review|return/.test(s)) return "wait";
  return "";
}
function stepIndex(status) {
  const s = (status || "").toLowerCase();
  if (s.includes("delivered")) return 3;
  if (s.includes("shipped") || s.includes("out for delivery")) return 2;
  if (s.includes("packed")) return 1;
  if (s.includes("paid")) return 0;
  return -1;
}
function orderCard(o) {
  const d = new Date(o.createdAt), date = isNaN(d) ? o.createdAt : d.toLocaleDateString("en-IN", {day: "numeric", month: "short", year: "numeric"});
  const si = stepIndex(o.status), unpaid = /created|expired/.test((o.paymentStatus || "").toLowerCase());
  const label = unpaid ? (o.paymentStatus === "expired" ? "Payment not completed" : "Awaiting payment") : (o.status || "Processing");
  return `<article class="order">
    <div class="order-top"><div><b>${esc(o.orderId)}</b><div class="muted" style="font-size:13px">Placed ${esc(date)}</div></div><span class="status ${unpaid ? "bad" : statusClass(o)}">${esc(label)}</span></div>
    ${si >= 0 && !unpaid ? `<div class="steps">${STATUS_STEPS.map((s, i) => `<div class="${i <= si ? "done" : ""}">${s}</div>`).join("")}</div>` : ""}
    <div class="order-items">${o.items.map(it => `<div class="oi">${img(it.image, "")}<span>${esc(it.name)} <span class="muted">× ${it.quantity}</span></span><b>${money(it.total)}</b></div>`).join("")}</div>
    ${o.trackingId || o.trackingUrl ? `<div class="note-box"><span>🚚</span><span>${esc(o.courier || "Courier")} ${o.trackingId ? `· Tracking ID <b>${esc(o.trackingId)}</b>` : ""} ${o.trackingUrl ? `· <a href="${esc(o.trackingUrl)}" target="_blank" rel="noopener" style="color:var(--blue);font-weight:700">Track shipment →</a>` : ""}</span></div>` : ""}
    <div class="order-foot"><span class="muted">${esc(o.address)}</span><span>Total <b style="color:var(--ink);font-size:16px">${money(o.total)}</b></span></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">
      <a class="btn btn-outline" style="padding:9px 14px;font-size:13px" target="_blank" rel="noopener" href="${esc(waLink(`Hi TAPSHIPP, I need help with order ${o.orderId}.`))}">💬 Help with this order</a>
      ${/delivered/i.test(o.status) ? `<a class="btn btn-outline" style="padding:9px 14px;font-size:13px" target="_blank" rel="noopener" href="${esc(CONFIG.HELP_DESK)}">↩️ Request return / replacement</a>` : ""}
    </div>
  </article>`;
}

async function renderAccount() {
  const s = session.get();
  $("#acctSignedOut").classList.toggle("hidden", !!s);
  $("#acctSignedIn").classList.toggle("hidden", !s);
  if (!s) return;
  const name = (s.profile && s.profile.customerName) || s.email.split("@")[0];
  $("#acctName").textContent = name;
  $("#acctEmail").textContent = s.email;
  $("#acctAvatar").textContent = name.charAt(0).toUpperCase();
  $("#ordersList").innerHTML = `<div class="order"><div class="skel" style="height:18px;width:40%"></div><div class="skel" style="height:50px;margin-top:14px"></div></div>`;
  try {
    const r = await api.post({action: "myOrders", token: s.token});
    session.set({...s, profile: r.profile || s.profile});
    const paidFirst = r.orders.filter(o => !/^created$/i.test(o.paymentStatus)).concat(r.orders.filter(o => /^created$/i.test(o.paymentStatus)));
    $("#ordersCount").textContent = r.orders.length ? `${r.orders.length} order${r.orders.length === 1 ? "" : "s"}` : "";
    $("#ordersList").innerHTML = paidFirst.length ? paidFirst.map(orderCard).join("") :
      `<div class="state" style="margin-top:16px"><div class="big">📦</div><h3>No orders yet</h3><p>Orders placed with ${esc(s.email)} will show up here.</p><a class="btn btn-primary" href="index.html#products">Start shopping</a></div>`;
    const prof = r.profile || {};
    $("#acctAddress").innerHTML = prof.address ? `<b style="color:var(--ink)">${esc(prof.customerName)}</b><br>${esc([prof.address, prof.city, prof.district, prof.state, prof.pincode].filter(Boolean).join(", "))}<br>📞 ${esc(prof.phone)}` : `<span class="muted">Your delivery address will be saved after your first order.</span>`;
  } catch (e) {
    if (/SESSION_EXPIRED/.test(e.message)) { session.clear(); toast("Please sign in again."); renderAccount(); return; }
    $("#ordersList").innerHTML = `<div class="state" style="margin-top:16px"><div class="big">📡</div><h3>Couldn't load your orders</h3><p>${esc(e.message)}</p><button class="btn btn-primary" id="ordRetry">Try again</button></div>`;
    $("#ordRetry").onclick = renderAccount;
  }
}

function setupAccount() {
  const emailForm = $("#emailForm"), codeForm = $("#codeForm"), msg = $("#loginMsg");
  let email = "";
  emailForm.addEventListener("submit", async e => {
    e.preventDefault(); msg.textContent = ""; msg.className = "msg";
    email = emailForm.elements.email.value.trim().toLowerCase();
    const b = $("button", emailForm); b.disabled = true; b.textContent = "Sending code…";
    try {
      const r = await api.post({action: "requestLoginCode", email});
      emailForm.classList.add("hidden"); codeForm.classList.remove("hidden");
      $("#codeSentTo").textContent = email; codeForm.elements.code.focus();
      msg.className = "msg ok"; msg.textContent = r.message + " Check your inbox (and spam folder).";
    } catch (err) { msg.textContent = err.message; }
    b.disabled = false; b.textContent = "Email me a code";
  });
  codeForm.addEventListener("submit", async e => {
    e.preventDefault(); msg.textContent = ""; msg.className = "msg";
    const b = $("button[type=submit]", codeForm); b.disabled = true; b.textContent = "Checking…";
    try {
      const r = await api.post({action: "verifyLoginCode", email, code: codeForm.elements.code.value});
      session.set({token: r.token, email: r.email, profile: r.profile});
      msg.textContent = ""; $("#acctLabel") && ($("#acctLabel").textContent = "My orders");
      renderAccount(); window.scrollTo({top: 0, behavior: "smooth"});
    } catch (err) { msg.textContent = err.message; }
    b.disabled = false; b.textContent = "Sign in";
  });
  $("#changeEmail").onclick = () => { codeForm.classList.add("hidden"); emailForm.classList.remove("hidden"); msg.textContent = ""; };
  $("#signOut").onclick = () => { session.clear(); $("#acctLabel") && ($("#acctLabel").textContent = "Sign in"); emailForm.classList.remove("hidden"); codeForm.classList.add("hidden"); renderAccount(); };

  const tf = $("#trackForm");
  const last = sessionStorage.getItem("tapshipp_last_order"); if (last) tf.elements.orderId.value = last;
  const saved = store.get(CONFIG.ADDRESS_KEY, {}); if (saved && saved.phone) tf.elements.phone.value = saved.phone;
  tf.addEventListener("submit", async e => {
    e.preventDefault();
    const b = $("button", tf), out = $("#trackResult"); b.disabled = true; b.textContent = "Looking up…"; out.innerHTML = "";
    try {
      const r = await api.post({action: "trackOrder", orderId: tf.elements.orderId.value, phone: tf.elements.phone.value});
      out.innerHTML = r.orders.map(orderCard).join("");
    } catch (err) { out.innerHTML = `<p class="msg">${esc(err.message)}</p>`; }
    b.disabled = false; b.textContent = "Track order";
  });
  renderAccount();
}

/* ================= Boot ================= */
function refreshPage() {
  const page = document.body.dataset.page;
  if (page === "home") renderHome();
  if (page === "product") renderProduct();
  if (page === "checkout") renderCheckoutItems();
}

async function boot() {
  const page = document.body.dataset.page;
  // Restore last known settings for the shell before network
  const cached = store.get(CONFIG.CACHE_KEY, null);
  if (cached && cached.data) applyCatalog(cached.data);
  renderShell();
  if (page === "account") setupAccount();
  if (page === "success") setupSuccess();
  if (page === "home") { setupHome(); $("#productGrid").innerHTML = skeletons(8); if (catalogReady) renderHome(); }
  if (page === "product") $("#productRoot").innerHTML = `<div class="pd"><div class="skel" style="aspect-ratio:1/1;border-radius:20px"></div><div><div class="skel" style="height:14px;width:30%"></div><div class="skel" style="height:34px;margin:14px 0"></div><div class="skel" style="height:34px;width:40%"></div></div></div>`;

  const onUpdate = () => { renderShellCategories(); renderCartDrawer(); updateCartBadges(); refreshPage(); };
  const ok = catalogReady ? (loadCatalog(onUpdate), true) : await loadCatalog(onUpdate);

  if (!ok) {
    const retry = () => { store.del(CONFIG.CACHE_KEY); location.reload(); };
    if (page === "home") { $("#productGrid").innerHTML = errorState("retryLoad"); $("#retryLoad").onclick = retry; }
    if (page === "product") { $("#productRoot").innerHTML = errorState("retryLoad"); $("#retryLoad").onclick = retry; }
    if (page === "checkout") { $("#checkoutEmpty").innerHTML = errorState("retryLoad"); $("#checkoutEmpty").classList.remove("hidden"); $("#checkoutLayout").classList.add("hidden"); $("#retryLoad").onclick = retry; }
    return;
  }
  renderShellCategories(); renderCartDrawer(); updateCartBadges();
  if (page === "home") renderHome();
  if (page === "product") renderProduct();
  if (page === "checkout") setupCheckout();
}
document.addEventListener("DOMContentLoaded", boot);
