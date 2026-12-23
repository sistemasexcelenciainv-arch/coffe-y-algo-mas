import { createClient } from '@supabase/supabase-js';
import './style.css';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const hasConfig = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
const supabase = hasConfig ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const money = value => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Number(value || 0));
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state = { products: [], cart: [], category: 'Todos', query: '', cashQuery: '', activeTab: 'consult', loading: false, message: null, editingId: null };

const app = document.querySelector('#app');
const categories = ['Todos', 'Bebidas', 'Bebidas calientes', 'Mecato', 'Dulces', 'Panadería', 'Otros'];

function setMessage(text, type = 'info') {
  state.message = { text, type };
  render();
  window.setTimeout(() => { if (state.message?.text === text) { state.message = null; render(); } }, 5000);
}

function shell() {
  const today = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  return `
    <div class="app-shell">
      <header class="topbar">
        <div class="brand"><div class="brand-mark">C</div><div><div class="brand-name">Coffee Algo Más</div><div class="brand-sub">Cafetería · Caja y precios</div></div></div>
        <div class="top-status"><span class="status-dot"></span><span>${hasConfig ? 'Conexión configurada' : 'Configuración pendiente'}</span></div>
      </header>
      <main class="main">
        <section class="welcome"><div><div class="eyebrow">Bienvenido a tu espacio de trabajo</div><h1>Tu cafetería, más sencilla.</h1><p>Consulta precios, administra productos y registra tus ventas.</p></div><div class="date-pill">◷ &nbsp;${escapeHTML(today)}</div></section>
        <nav class="tabs" aria-label="Secciones">
          <button class="tab ${state.activeTab === 'consult' ? 'active' : ''}" data-tab="consult">⌕ &nbsp;Consultar precios</button>
          <button class="tab ${state.activeTab === 'cash' ? 'active' : ''}" data-tab="cash">▣ &nbsp;Caja y ventas</button>
          <button class="tab ${state.activeTab === 'products' ? 'active' : ''}" data-tab="products">＋ &nbsp;Productos</button>
        </nav>
        ${state.message ? `<div class="notice ${state.message.type}">${escapeHTML(state.message.text)}</div>` : ''}
        ${!hasConfig ? '<div class="notice info">La interfaz ya está lista. Para cargar y guardar información, agrega VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en las variables de entorno de Vercel y configura las tablas de Supabase.</div>' : ''}
        <section class="panel ${state.activeTab === 'consult' ? 'active' : ''}" id="panel-consult">${consultPanel()}</section>
        <section class="panel ${state.activeTab === 'cash' ? 'active' : ''}" id="panel-cash">${cashPanel()}</section>
        <section class="panel ${state.activeTab === 'products' ? 'active' : ''}" id="panel-products">${productsPanel()}</section>
        <footer class="footer">COFFEE ALGO MÁS · SISTEMA DE CONSULTA Y CAJA</footer>
      </main>
    </div>`;
}

function consultPanel() {
  const filtered = filterProducts(state.query, state.category);
  return `
    <div class="search-layout">
      <section class="surface surface-pad">
        <h2 class="section-title">Consulta de precios</h2><p class="section-hint">Escribe el nombre completo o una parte para encontrar un producto.</p>
        <div class="search-wrap"><span class="search-icon">⌕</span><input id="price-search" class="search-input" placeholder="¿Qué producto estás buscando?" value="${escapeHTML(state.query)}" autocomplete="off"></div>
        <div class="category-row">${categories.map(c => `<button class="chip ${state.category === c ? 'active' : ''}" data-category="${escapeHTML(c)}">${escapeHTML(c)}</button>`).join('')}</div>
        <div class="product-grid" id="price-results">${productCards(filtered, false)}</div>
      </section>
      <aside class="quick-side">
        <div class="quick-card"><div class="eyebrow">Coffee Algo Más</div><h2>Un buen día<br>empieza aquí.</h2><p>Encuentra rápidamente el precio de tus productos y atiende con agilidad.</p></div>
        <div class="mini-stats">
          <div class="stat"><div><div class="stat-label">Productos activos</div><div class="stat-value">${state.products.length}</div></div><span>☕</span></div>
          <div class="stat"><div><div class="stat-label">En esta búsqueda</div><div class="stat-value">${filtered.length}</div></div><span>⌕</span></div>
        </div>
      </aside>
    </div>`;
}

function productCards(items, addToCart) {
  if (!items.length) return '<div class="empty-state"><div class="empty-icon">☕</div>No encontramos productos con esa búsqueda.</div>';
  return items.map(p => `<article class="product-card" ${addToCart ? `data-add-cart="${escapeHTML(p.id)}"` : ''}><div><div class="product-name">${escapeHTML(p.name)}</div><div class="product-category">${escapeHTML(p.category || 'Sin categoría')}</div></div><div class="product-price">${money(p.price)}</div></article>`).join('');
}

function productsPanel() {
  const editing = state.products.find(p => String(p.id) === String(state.editingId));
  const rows = state.products.slice().sort((a,b) => a.name.localeCompare(b.name, 'es')).map(p => `
    <tr><td><strong>${escapeHTML(p.name)}</strong><br><span style="color:#9a8d82;font-size:10px">${escapeHTML(p.category || 'Sin categoría')}</span></td><td class="table-price">${money(p.price)}</td><td><div class="action-cell"><button class="icon-btn" title="Editar" data-edit="${escapeHTML(p.id)}">✎</button><button class="icon-btn" title="Eliminar" data-delete="${escapeHTML(p.id)}">×</button></div></td></tr>`).join('');
  return `
    <div class="admin-layout">
      <section class="surface surface-pad">
        <h2 class="section-title">${editing ? 'Editar producto' : 'Crear producto'}</h2><p class="section-hint">Registra un producto y define el precio de venta.</p>
        <form id="product-form">
          <div class="form-grid">
            <div class="field-group full"><label class="field-label" for="product-name">Nombre del producto</label><input class="field" id="product-name" name="name" required maxlength="100" placeholder="Ej. Café con leche" value="${escapeHTML(editing?.name || '')}"></div>
            <div class="field-group"><label class="field-label" for="product-price">Precio (COP)</label><input class="field" id="product-price" name="price" type="number" min="0" step="50" required placeholder="Ej. 2500" value="${editing ? Number(editing.price) : ''}"></div>
            <div class="field-group"><label class="field-label" for="product-category">Categoría</label><select class="field" id="product-category" name="category">${categories.filter(c => c !== 'Todos').map(c => `<option ${editing?.category === c ? 'selected' : ''}>${escapeHTML(c)}</option>`).join('')}</select></div>
          </div>
          <div class="form-actions">${editing ? '<button type="button" class="btn btn-secondary" id="cancel-edit">Cancelar</button>' : ''}<button class="btn btn-primary" type="submit">${editing ? 'Guardar cambios' : '＋ Guardar producto'}</button></div>
        </form>
      </section>
      <section class="surface surface-pad">
        <h2 class="section-title">Productos registrados</h2><p class="section-hint">${state.products.length} productos en el catálogo.</p>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Producto</th><th>Precio</th><th style="text-align:right">Acciones</th></tr></thead><tbody>${rows || '<tr><td colspan="3" class="empty-state">Todavía no hay productos registrados.</td></tr>'}</tbody></table></div>
      </section>
    </div>`;
}

function cashPanel() {
  const results = filterProducts(state.cashQuery, 'Todos');
  const total = state.cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
  return `
    <div class="cash-layout">
      <section class="surface surface-pad">
        <h2 class="section-title">Agregar a la venta</h2><p class="section-hint">Busca un producto y selecciónalo para añadirlo a la cuenta.</p>
        <div class="search-wrap"><span class="search-icon">⌕</span><input id="cash-search" class="search-input" placeholder="Buscar producto para vender..." value="${escapeHTML(state.cashQuery)}"></div>
        <div class="product-grid" id="cash-results">${productCards(results, true)}</div>
      </section>
      <section class="surface surface-pad">
        <h2 class="section-title">Cuenta actual</h2><p class="section-hint">Revisa los productos y cantidades antes de cobrar.</p>
        <div class="cart-list">${state.cart.length ? state.cart.map(item => `<div class="cart-row"><div><div class="cart-item-name">${escapeHTML(item.name)}</div><div class="cart-item-price">${money(item.price)} c/u</div></div><div class="qty-control"><button data-qty="-1" data-id="${escapeHTML(item.id)}">−</button><span>${item.quantity}</span><button data-qty="1" data-id="${escapeHTML(item.id)}">+</button></div><div class="cart-subtotal">${money(item.price * item.quantity)}</div></div>`).join('') : '<div class="empty-state">Aún no has agregado productos a esta venta.</div>'}</div>
        <div class="total-row"><span class="total-label">Total a cobrar</span><strong class="total-value">${money(total)}</strong></div>
        <div class="payment-select field-group"><label class="field-label" for="payment-method">Medio de pago</label><select id="payment-method" class="field"><option value="Efectivo">Efectivo</option><option value="Transferencia">Transferencia</option><option value="Tarjeta">Tarjeta</option><option value="Otro">Otro</option></select></div>
        <button class="btn btn-primary checkout-btn" id="checkout" ${!state.cart.length ? 'disabled' : ''}>Registrar venta · ${money(total)}</button>
        <p class="helper-note">El registro de la venta se habilitará al conectar las tablas de Supabase. El precio aplicado quedará guardado en el detalle de cada venta.</p>
      </section>
    </div>`;
}

function filterProducts(query, category) {
  const q = query.trim().toLocaleLowerCase('es');
  return state.products.filter(p => p.active !== false && (!q || p.name.toLocaleLowerCase('es').includes(q)) && (category === 'Todos' || p.category === category));
}

function render() {
  app.innerHTML = shell();
  bindEvents();
}

function bindEvents() {
  document.querySelectorAll('[data-tab]').forEach(el => el.addEventListener('click', () => { state.activeTab = el.dataset.tab; render(); }));
  document.querySelectorAll('[data-category]').forEach(el => el.addEventListener('click', () => { state.category = el.dataset.category; render(); }));
  const search = document.querySelector('#price-search');
  search?.addEventListener('input', e => {
    state.query = e.target.value;
    const results = document.querySelector('#price-results');
    if (results) results.innerHTML = productCards(filterProducts(state.query, state.category), false);
    const stat = document.querySelector('.stat-value:nth-child(1)');
    if (stat) stat.textContent = filterProducts(state.query, state.category).length;
  });
  const cashSearch = document.querySelector('#cash-search');
  cashSearch?.addEventListener('input', e => {
    state.cashQuery = e.target.value;
    const results = document.querySelector('#cash-results');
    if (results) results.innerHTML = productCards(filterProducts(state.cashQuery, 'Todos'), true);
    bindAddCart();
  });
  bindAddCart();
  document.querySelector('#product-form')?.addEventListener('submit', saveProduct);
  document.querySelector('#cancel-edit')?.addEventListener('click', () => { state.editingId = null; render(); });
  document.querySelectorAll('[data-edit]').forEach(el => el.addEventListener('click', () => { state.editingId = el.dataset.edit; render(); }));
  document.querySelectorAll('[data-delete]').forEach(el => el.addEventListener('click', () => deleteProduct(el.dataset.delete)));
  document.querySelectorAll('[data-qty]').forEach(el => el.addEventListener('click', () => changeQuantity(el.dataset.id, Number(el.dataset.qty))));
  document.querySelector('#checkout')?.addEventListener('click', checkout);
}

function bindAddCart() {
  document.querySelectorAll('[data-add-cart]').forEach(el => el.addEventListener('click', () => {
    const product = state.products.find(p => String(p.id) === String(el.dataset.addCart));
    if (!product) return;
    const existing = state.cart.find(p => String(p.id) === String(product.id));
    if (existing) existing.quantity += 1;
    else state.cart.push({ id: product.id, name: product.name, price: Number(product.price), quantity: 1 });
    render();
    state.activeTab = 'cash';
  }));
}

async function saveProduct(event) {
  event.preventDefault();
  if (!supabase) return setMessage('Falta configurar la conexión con Supabase en las variables de Vercel.', 'error');
  const form = new FormData(event.currentTarget);
  const payload = { name: String(form.get('name')).trim(), price: Number(form.get('price')), category: String(form.get('category')), active: true };
  if (!payload.name || !Number.isFinite(payload.price) || payload.price < 0) return setMessage('Revisa el nombre y el precio del producto.', 'error');
  const result = state.editingId
    ? await supabase.from('productos').update(payload).eq('id', state.editingId)
    : await supabase.from('productos').insert(payload);
  if (result.error) return setMessage('No se pudo guardar el producto: ' + result.error.message, 'error');
  state.editingId = null;
  await loadProducts();
  setMessage('Producto guardado correctamente.', 'success');
}

async function deleteProduct(id) {
  if (!confirm('¿Deseas eliminar este producto del catálogo?')) return;
  if (!supabase) return setMessage('Supabase todavía no está configurado.', 'error');
  const { error } = await supabase.from('productos').update({ active: false }).eq('id', id);
  if (error) return setMessage('No se pudo desactivar el producto: ' + error.message, 'error');
  await loadProducts();
  setMessage('Producto retirado del catálogo.', 'success');
}

function changeQuantity(id, delta) {
  const item = state.cart.find(p => String(p.id) === String(id));
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) state.cart = state.cart.filter(p => String(p.id) !== String(id));
  render();
}

async function checkout() {
  if (!supabase) return setMessage('Configura Supabase antes de registrar ventas.', 'error');
  if (!state.cart.length) return;
  const total = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const payment = document.querySelector('#payment-method')?.value || 'Efectivo';
  const { data: sale, error: saleError } = await supabase.from('ventas').insert({ total, medio_pago: payment }).select('id').single();
  if (saleError) return setMessage('No se pudo registrar la venta: ' + saleError.message, 'error');
  const details = state.cart.map(item => ({ venta_id: sale.id, producto_id: item.id, nombre_producto: item.name, cantidad: item.quantity, precio_unitario: item.price, subtotal: item.price * item.quantity }));
  const { error: detailError } = await supabase.from('detalle_ventas').insert(details);
  if (detailError) return setMessage('La venta se creó, pero hubo un problema guardando el detalle. Conserva este número de venta: ' + sale.id + '. Error: ' + detailError.message, 'error');
  state.cart = [];
  state.cashQuery = '';
  render();
  setMessage('Venta registrada correctamente. Total: ' + money(total), 'success');
}

async function loadProducts() {
  if (!supabase) { state.products = []; render(); return; }
  state.loading = true;
  const { data, error } = await supabase.from('productos').select('id,name,price,category,active').eq('active', true).order('name');
  state.loading = false;
  if (error) {
    render();
    setMessage('No se pudieron cargar los productos. Verifica que exista la tabla productos y sus políticas RLS. ' + error.message, 'error');
    return;
  }
  state.products = data || [];
  render();
}

render();
if (hasConfig) loadProducts();
