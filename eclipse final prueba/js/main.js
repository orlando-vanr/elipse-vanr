/* ============================================================
   ELIPSE_VANR — main.js
   Toda la lógica de la tienda: catálogo, filtros, carrito,
   favoritos, tallas, buscador, menú móvil y visor 3D.
   ============================================================ */

/* ---------- 1. CATÁLOGO ----------
   Sustituye "img" por tus propias fotos en assets/img/.
   Puedes añadir tantos productos como quieras copiando un bloque. */
const PRODUCTS = [
  { id: 'h1', name: 'Hoodie Nocturne', category: 'hoodies',   price: 68, img: 'assets/img/hoodie-1.jpg' },
  { id: 'h2', name: 'Hoodie Dune',     category: 'hoodies',   price: 68, img: 'assets/img/hoodie-2.jpg' },
  { id: 'h3', name: 'Hoodie Ecliptic', category: 'hoodies',   price: 72, img: 'assets/img/hoodie-3.jpg' },
  { id: 't1', name: 'Camiseta Base Navy',  category: 'camisetas', price: 32, img: 'assets/img/tee-1.jpg' },
  { id: 't2', name: 'Camiseta Base Beige', category: 'camisetas', price: 32, img: 'assets/img/tee-2.jpg' },
  { id: 't3', name: 'Camiseta Arco',       category: 'camisetas', price: 34, img: 'assets/img/tee-3.jpg' },
];
const SIZES = ['XS', 'S', 'M', 'L', 'XL'];

/* ---------- 2. ESTADO (persistido en localStorage) ---------- */
let cart = JSON.parse(localStorage.getItem('ev_cart') || '[]');
let wishlist = JSON.parse(localStorage.getItem('ev_wishlist') || '[]');
let activeFilter = 'todo';
let sizeModalProduct = null;

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

/* ---------- 3. RENDER DEL CATÁLOGO ---------- */
function renderProducts() {
  const grid = $('#productGrid');
  const list = activeFilter === 'todo'
    ? PRODUCTS
    : PRODUCTS.filter(p => p.category === activeFilter);

  grid.innerHTML = list.map(p => `
    <article class="product-card" data-id="${p.id}">
      <div class="card-media">
        <img src="${p.img}" alt="${p.name}" onerror="this.src='https://placehold.co/500x625/EFE8D8/14213D?text=${encodeURIComponent(p.name)}'">
        <button class="card-wish ${wishlist.includes(p.id) ? 'active' : ''}" data-id="${p.id}" aria-label="Añadir a favoritos">
          <svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-10-9.1C.5 8.4 2.3 5 6 5c2 0 3.4 1 4 2.2C10.6 6 12 5 14 5c3.7 0 5.5 3.4 4 6.9C19.5 16.4 12 21 12 21z"/></svg>
        </button>
        <button class="card-add" data-id="${p.id}">Añadir al carrito</button>
      </div>
      <div class="card-category">${p.category}</div>
      <h3 class="card-title">${p.name}</h3>
      <p class="card-price">$${p.price.toFixed(2)}</p>
    </article>
  `).join('');
}

/* ---------- 4. FILTROS (pills + links del menú) ---------- */
function setFilter(filter) {
  activeFilter = filter;
  $$('.filter-pill').forEach(btn => btn.classList.toggle('active', btn.dataset.filter === filter));
  renderProducts();
}
$$('.filter-pill').forEach(btn => btn.addEventListener('click', () => setFilter(btn.dataset.filter)));
$$('[data-filter]').forEach(link => {
  if (!link.classList.contains('filter-pill')) {
    link.addEventListener('click', () => setFilter(link.dataset.filter));
  }
});

/* ---------- 5. MENÚ MÓVIL ---------- */
const menuToggle = $('#menuToggle');
const navLinks = $('#navLinks');
menuToggle.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', isOpen);
});
$$('#navLinks a').forEach(a => a.addEventListener('click', () => {
  navLinks.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
}));

/* ---------- 6. BUSCADOR ---------- */
const searchToggle = $('#searchToggle');
const searchPanel = $('#searchPanel');
const searchInput = $('#searchInput');
searchToggle.addEventListener('click', () => {
  searchPanel.classList.toggle('open');
  if (searchPanel.classList.contains('open')) searchInput.focus();
});
$('#searchClose').addEventListener('click', () => searchPanel.classList.remove('open'));
searchInput.addEventListener('input', () => {
  const q = searchInput.value.trim().toLowerCase();
  const grid = $('#productGrid');
  const matches = PRODUCTS.filter(p => p.name.toLowerCase().includes(q));
  if (!q) { renderProducts(); return; }
  grid.innerHTML = matches.length
    ? matches.map(p => `
        <article class="product-card" data-id="${p.id}">
          <div class="card-media">
            <img src="${p.img}" alt="${p.name}" onerror="this.src='https://placehold.co/500x625/EFE8D8/14213D?text=${encodeURIComponent(p.name)}'">
            <button class="card-add" data-id="${p.id}">Añadir al carrito</button>
          </div>
          <div class="card-category">${p.category}</div>
          <h3 class="card-title">${p.name}</h3>
          <p class="card-price">$${p.price.toFixed(2)}</p>
        </article>`).join('')
    : `<p style="grid-column:1/-1; color:var(--navy-2)">Sin resultados para "${q}".</p>`;
});

/* ---------- 7. FAVORITOS (delegación de eventos en el grid) ---------- */
$('#productGrid').addEventListener('click', (e) => {
  const wishBtn = e.target.closest('.card-wish');
  const addBtn = e.target.closest('.card-add');

  if (wishBtn) {
    const id = wishBtn.dataset.id;
    wishlist = wishlist.includes(id) ? wishlist.filter(x => x !== id) : [...wishlist, id];
    localStorage.setItem('ev_wishlist', JSON.stringify(wishlist));
    wishBtn.classList.toggle('active');
    updateWishCount();
    showToast(wishlist.includes(id) ? 'Añadido a favoritos' : 'Quitado de favoritos');
  }

  if (addBtn) openSizeModal(addBtn.dataset.id);
});

function updateWishCount() {
  $('#wishCount').textContent = wishlist.length;
}

/* ---------- 8. MODAL DE TALLA ---------- */
const sizeModal = $('#sizeModal');
function openSizeModal(productId) {
  sizeModalProduct = PRODUCTS.find(p => p.id === productId);
  $('#sizeModalTitle').textContent = sizeModalProduct.name;
  $('#sizeModalPrice').textContent = `$${sizeModalProduct.price.toFixed(2)}`;
  $('#sizeOptions').innerHTML = SIZES.map(s => `<button class="size-opt" data-size="${s}">${s}</button>`).join('');
  $('#sizeWarning').textContent = '';
  sizeModal.classList.add('open');
}
$('#sizeOptions').addEventListener('click', (e) => {
  const opt = e.target.closest('.size-opt');
  if (!opt) return;
  $$('.size-opt').forEach(o => o.classList.remove('selected'));
  opt.classList.add('selected');
  $('#sizeWarning').textContent = '';
});
$('#sizeConfirmAdd').addEventListener('click', () => {
  const selected = $('.size-opt.selected');
  if (!selected) { $('#sizeWarning').textContent = 'Elige una talla para continuar.'; return; }
  addToCart(sizeModalProduct, selected.dataset.size);
  sizeModal.classList.remove('open');
  showToast(`${sizeModalProduct.name} (${selected.dataset.size}) añadida al carrito`);
});
$('#sizeModalClose').addEventListener('click', () => sizeModal.classList.remove('open'));

/* ---------- 9. CARRITO ---------- */
function addToCart(product, size) {
  const existing = cart.find(i => i.id === product.id && i.size === size);
  if (existing) existing.qty += 1;
  else cart.push({ id: product.id, name: product.name, price: product.price, img: product.img, size, qty: 1 });
  persistCart();
  renderCart();
  openCart();
}
function changeQty(id, size, delta) {
  const item = cart.find(i => i.id === id && i.size === size);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(i => !(i.id === id && i.size === size));
  persistCart();
  renderCart();
}
function removeFromCart(id, size) {
  cart = cart.filter(i => !(i.id === id && i.size === size));
  persistCart();
  renderCart();
}
function persistCart() { localStorage.setItem('ev_cart', JSON.stringify(cart)); }

function renderCart() {
  const itemsEl = $('#cartItems');
  const emptyEl = $('#cartEmpty');
  const count = cart.reduce((sum, i) => sum + i.qty, 0);
  $('#cartCount').textContent = count;

  if (cart.length === 0) {
    itemsEl.style.display = 'none';
    emptyEl.style.display = 'flex';
  } else {
    itemsEl.style.display = 'block';
    emptyEl.style.display = 'none';
    itemsEl.innerHTML = cart.map(i => `
      <div class="cart-item">
        <img src="${i.img}" alt="${i.name}" onerror="this.src='https://placehold.co/140x168/EFE8D8/14213D?text=${encodeURIComponent(i.name)}'">
        <div class="cart-item-info">
          <h4>${i.name}</h4>
          <span>Talla ${i.size} · $${i.price.toFixed(2)}</span>
          <div class="cart-item-actions">
            <button class="qty-btn" data-action="dec" data-id="${i.id}" data-size="${i.size}">−</button>
            <span>${i.qty}</span>
            <button class="qty-btn" data-action="inc" data-id="${i.id}" data-size="${i.size}">+</button>
            <button class="cart-item-remove" data-action="remove" data-id="${i.id}" data-size="${i.size}">Eliminar</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  $('#cartSubtotal').textContent = `$${subtotal.toFixed(2)}`;
}
$('#cartItems').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const { action, id, size } = btn.dataset;
  if (action === 'inc') changeQty(id, size, 1);
  if (action === 'dec') changeQty(id, size, -1);
  if (action === 'remove') removeFromCart(id, size);
});

const cartDrawer = $('#cartDrawer');
const cartOverlay = $('#cartOverlay');
function openCart() { cartDrawer.classList.add('open'); cartOverlay.classList.add('open'); }
function closeCart() { cartDrawer.classList.remove('open'); cartOverlay.classList.remove('open'); }
$('#cartToggle').addEventListener('click', openCart);
$('#cartClose').addEventListener('click', closeCart);
cartOverlay.addEventListener('click', closeCart);

$('#checkoutBtn').addEventListener('click', () => {
  if (cart.length === 0) { showToast('Tu carrito está vacío'); return; }
  showToast('Pedido simulado: conecta aquí tu pasarela de pago');
});

/* ---------- 10. MODALES DE INFORMACIÓN (footer) ---------- */
const infoContent = {
  envios: {
    title: 'Envíos',
    body: `<ul>
      <li>Envío estándar (3–5 días): $6</li>
      <li>Gratis en pedidos superiores a $80</li>
      <li>Envío express (24–48h): $14</li>
    </ul>`
  },
  devoluciones: {
    title: 'Devoluciones',
    body: `<ul>
      <li>30 días para devolver o cambiar tu talla</li>
      <li>La prenda debe conservar su etiqueta</li>
      <li>Reembolso en 5 días hábiles tras recibirla</li>
    </ul>`
  },
  tallas: {
    title: 'Guía de tallas',
    body: `<ul>
      <li>XS — Pecho 86–91 cm</li>
      <li>S — Pecho 92–97 cm</li>
      <li>M — Pecho 98–103 cm</li>
      <li>L — Pecho 104–110 cm</li>
      <li>XL — Pecho 111–117 cm</li>
    </ul>`
  }
};
const infoModal = $('#infoModal');
$$('[data-modal]').forEach(link => link.addEventListener('click', (e) => {
  e.preventDefault();
  const data = infoContent[link.dataset.modal];
  $('#infoModalTitle').textContent = data.title;
  $('#infoModalBody').innerHTML = data.body;
  infoModal.classList.add('open');
}));
$('#infoModalClose').addEventListener('click', () => infoModal.classList.remove('open'));

/* Cerrar modales al hacer click fuera / con Escape */
[infoModal, sizeModal].forEach(modal => {
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    infoModal.classList.remove('open');
    sizeModal.classList.remove('open');
    closeCart();
  }
});

/* ---------- 11. NEWSLETTER ---------- */
$('#newsletterForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const email = $('#newsletterEmail').value.trim();
  const msg = $('#newsletterMsg');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    msg.textContent = 'Introduce un email válido.';
    msg.style.color = '#a33';
    return;
  }
  msg.textContent = `Gracias, revisa ${email} para tu código de descuento.`;
  msg.style.color = 'var(--navy)';
  e.target.reset();
});

/* ---------- 12. VISOR 3D — giro automático ---------- */
const hoodieViewer = $('#hoodieViewer');
const rotateToggle = $('#rotateToggle');
let autoRotateOn = false;
rotateToggle.addEventListener('click', () => {
  autoRotateOn = !autoRotateOn;
  if (autoRotateOn) {
    hoodieViewer.setAttribute('auto-rotate', '');
    hoodieViewer.setAttribute('rotation-per-second', '18deg');
    rotateToggle.textContent = 'Detener giro';
    rotateToggle.classList.add('active');
  } else {
    hoodieViewer.removeAttribute('auto-rotate');
    rotateToggle.textContent = 'Activar giro automático';
    rotateToggle.classList.remove('active');
  }
});

/* ---------- 13. TOAST ---------- */
let toastTimer;
function showToast(text) {
  const toast = $('#toast');
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}

/* ---------- 14. INICIALIZACIÓN ---------- */
renderProducts();
renderCart();
updateWishCount();
