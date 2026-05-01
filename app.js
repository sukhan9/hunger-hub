/* =====================================================
   Hunger Hub POS — Standalone (HTML/CSS/JS only)
   Persistence: localStorage. No build step, no server.
   ===================================================== */

/* ---------- Helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v === false || v == null) continue;
    else if (v === true) n.setAttribute(k, '');
    else n.setAttribute(k, v);
  }
  for (const k of kids.flat()) {
    if (k == null || k === false) continue;
    n.appendChild(typeof k === 'string' || typeof k === 'number' ? document.createTextNode(k) : k);
  }
  return n;
};
const escapeHtml = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const inr = (n) => '\u20B9 ' + Number(n || 0).toFixed(2);
const todayStr = () => new Date().toISOString().slice(0, 10);
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const flash = (msg) => {
  const t = $('#toast'); t.textContent = msg; t.style.display = 'block';
  clearTimeout(flash._t); flash._t = setTimeout(() => { t.style.display = 'none'; }, 2200);
};

/* ---------- localStorage DB ---------- */
const DB_KEY = 'hungerhub_db_v1';
const defaultDb = () => ({
  users: [
    { id: 1, username: 'admin', password: 'admin123', role: 'admin' },
    { id: 2, username: 'staff', password: 'staff123', role: 'staff' }
  ],
  categories: [
    { id: 1, name: 'Burgers', sort_order: 0 },
    { id: 2, name: 'Fries', sort_order: 1 },
    { id: 3, name: 'Momos', sort_order: 2 },
    { id: 4, name: 'Sandwiches', sort_order: 3 },
    { id: 5, name: 'Spring Rolls', sort_order: 4 },
    { id: 6, name: 'Drinks', sort_order: 5 },
    { id: 7, name: 'Add-ons', sort_order: 6 }
  ],
  menu_items: [
    { id: 1,  category_id: 1, name: 'Classic Veg Burger',      price: 90,  available: 1 },
    { id: 2,  category_id: 1, name: 'Cheese Burger',            price: 120, available: 1 },
    { id: 3,  category_id: 1, name: 'Paneer Tikka Burger',      price: 140, available: 1 },
    { id: 4,  category_id: 1, name: 'Chicken Burger',           price: 150, available: 1 },
    { id: 5,  category_id: 1, name: 'Double Patty Burger',      price: 180, available: 1 },
    { id: 6,  category_id: 2, name: 'Salted Fries',             price: 80,  available: 1 },
    { id: 7,  category_id: 2, name: 'Peri Peri Fries',          price: 100, available: 1 },
    { id: 8,  category_id: 2, name: 'Cheese Fries',             price: 130, available: 1 },
    { id: 9,  category_id: 3, name: 'Veg Steam Momos (6)',      price: 80,  available: 1 },
    { id: 10, category_id: 3, name: 'Veg Fried Momos (6)',      price: 100, available: 1 },
    { id: 11, category_id: 3, name: 'Paneer Momos (6)',         price: 120, available: 1 },
    { id: 12, category_id: 3, name: 'Chicken Steam Momos (6)',  price: 130, available: 1 },
    { id: 13, category_id: 4, name: 'Veg Sandwich',             price: 70,  available: 1 },
    { id: 14, category_id: 4, name: 'Cheese Sandwich',          price: 90,  available: 1 },
    { id: 15, category_id: 4, name: 'Grilled Sandwich',         price: 110, available: 1 },
    { id: 16, category_id: 5, name: 'Veg Spring Roll',          price: 90,  available: 1 },
    { id: 17, category_id: 5, name: 'Paneer Spring Roll',       price: 120, available: 1 },
    { id: 18, category_id: 6, name: 'Coke 250ml',               price: 40,  available: 1 },
    { id: 19, category_id: 6, name: 'Cold Coffee',              price: 90,  available: 1 },
    { id: 20, category_id: 6, name: 'Mojito',                   price: 100, available: 1 },
    { id: 21, category_id: 6, name: 'Mineral Water',            price: 20,  available: 1 },
    { id: 22, category_id: 7, name: 'Extra Cheese',             price: 30,  available: 1 },
    { id: 23, category_id: 7, name: 'Extra Patty',              price: 50,  available: 1 },
    { id: 24, category_id: 7, name: 'Mayo Dip',                 price: 20,  available: 1 }
  ],
  orders: [],
  order_items: [],
  settings: {
    cafe_name: '7 Heaven',
    tagline: 'EAT \u2022 REPEAT \u2022 HEAVEN\u2019S \u2022 TREAT',
    address: '123 Main Street, Your City',
    phone: '+91 90000 00000',
    gst_number: '',
    tax_pct: '5',
    printer_size: '80mm',
    footer_message: 'Thank you! Visit again.',
    logo: ''
  },
  seq: { categories: 8, menu_items: 25, orders: 1, order_items: 1 }
});

let DB = loadDb();
function loadDb() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) { const d = defaultDb(); saveDb(d); return d; }
    return JSON.parse(raw);
  } catch { const d = defaultDb(); saveDb(d); return d; }
}
function saveDb(d = DB) { localStorage.setItem(DB_KEY, JSON.stringify(d)); }
const nextId = (table) => { DB.seq[table] = (DB.seq[table] || 1); const id = DB.seq[table]++; return id; };

/* ---------- API (mimics original, all sync with localStorage) ---------- */
const api = {
  login({ username, password }) {
    const u = DB.users.find(x => x.username === username && x.password === password);
    return u ? { id: u.id, username: u.username, role: u.role } : null;
  },
  getCategories() {
    return [...DB.categories].sort((a, b) => (a.sort_order - b.sort_order) || a.name.localeCompare(b.name));
  },
  addCategory(name) {
    if (DB.categories.some(c => c.name.toLowerCase() === name.toLowerCase())) throw new Error('Category exists');
    const id = nextId('categories');
    const sort_order = DB.categories.length;
    DB.categories.push({ id, name, sort_order }); saveDb(); return id;
  },
  deleteCategory(id) {
    DB.menu_items = DB.menu_items.filter(m => m.category_id !== id);
    DB.categories = DB.categories.filter(c => c.id !== id);
    saveDb(); return true;
  },
  getMenu() {
    const byCat = Object.fromEntries(DB.categories.map(c => [c.id, c]));
    return DB.menu_items.map(m => ({
      ...m, category_name: byCat[m.category_id]?.name || ''
    })).sort((a, b) => {
      const ca = byCat[a.category_id]?.sort_order ?? 999;
      const cb = byCat[b.category_id]?.sort_order ?? 999;
      return ca - cb || a.name.localeCompare(b.name);
    });
  },
  addMenuItem({ category_id, name, price, available = 1 }) {
    const id = nextId('menu_items');
    DB.menu_items.push({ id, category_id: +category_id, name, price: +price, available: available ? 1 : 0 });
    saveDb(); return id;
  },
  updateMenuItem({ id, category_id, name, price, available }) {
    const it = DB.menu_items.find(m => m.id === id);
    if (!it) throw new Error('Not found');
    it.category_id = +category_id; it.name = name; it.price = +price; it.available = available ? 1 : 0;
    saveDb(); return true;
  },
  deleteMenuItem(id) {
    DB.menu_items = DB.menu_items.filter(m => m.id !== id); saveDb(); return true;
  },
  getSettings() { return { ...DB.settings }; },
  saveSettings(obj) {
    DB.settings = { ...DB.settings, ...obj };
    Object.keys(DB.settings).forEach(k => { if (DB.settings[k] == null) DB.settings[k] = ''; });
    saveDb(); return true;
  },
  nextBillNo() {
    const t = new Date();
    const prefix = `${t.getFullYear()}${String(t.getMonth() + 1).padStart(2, '0')}${String(t.getDate()).padStart(2, '0')}`;
    const ofToday = DB.orders.filter(o => o.bill_no.startsWith(prefix + '-'));
    let n = 1;
    if (ofToday.length) {
      n = Math.max(...ofToday.map(o => parseInt(o.bill_no.split('-')[1], 10) || 0)) + 1;
    }
    return `${prefix}-${String(n).padStart(4, '0')}`;
  },
  createOrder(order) {
    const id = nextId('orders');
    const bill_no = api.nextBillNo();
    const created_at = new Date().toISOString();
    DB.orders.push({
      id, bill_no, created_at,
      order_type: order.order_type, payment_method: order.payment_method,
      payment_split: order.payment_split || null,
      customer_name: order.customer_name || null, customer_phone: order.customer_phone || null,
      subtotal: +order.subtotal, discount: +order.discount,
      tax_pct: +order.tax_pct, tax_amount: +order.tax_amount, total: +order.total,
      status: 'completed', cancel_reason: null
    });
    order.items.forEach(it => {
      DB.order_items.push({
        id: nextId('order_items'),
        order_id: id, item_id: it.item_id || null,
        name: it.name, price: +it.price, qty: +it.qty, total: +(it.price * it.qty)
      });
    });
    saveDb();
    return api.getOrder(id);
  },
  getOrder(id) {
    const o = DB.orders.find(x => x.id === id);
    if (!o) return null;
    return { ...o, items: DB.order_items.filter(i => i.order_id === id) };
  },
  searchOrders({ q, from, to, payment } = {}) {
    const ql = (q || '').toLowerCase();
    const rows = DB.orders.filter(o => {
      if (ql) {
        const hay = `${o.bill_no} ${o.customer_name || ''} ${o.customer_phone || ''}`.toLowerCase();
        if (!hay.includes(ql)) return false;
      }
      if (from && o.created_at.slice(0, 10) < from) return false;
      if (to && o.created_at.slice(0, 10) > to) return false;
      if (payment && o.payment_method !== payment) return false;
      return true;
    }).sort((a, b) => b.id - a.id).slice(0, 500);
    return rows;
  },
  cancelOrder({ id, reason }) {
    const o = DB.orders.find(x => x.id === id);
    if (!o) throw new Error('Not found');
    o.status = 'cancelled'; o.cancel_reason = reason || '';
    saveDb(); return true;
  },
  statsForRange(from, to) {
    const rows = DB.orders.filter(o =>
      o.status === 'completed' &&
      o.created_at.slice(0, 10) >= from &&
      o.created_at.slice(0, 10) <= to
    ).sort((a, b) => b.id - a.id);
    const stats = {
      total_sales: 0, total_orders: rows.length,
      cash: 0, upi: 0, card: 0, split: 0,
      dinein: 0, takeaway: 0, delivery: 0, avg_order_value: 0
    };
    rows.forEach(o => {
      stats.total_sales += o.total;
      const pm = (o.payment_method || '').toLowerCase();
      if (pm === 'cash') stats.cash += o.total;
      else if (pm === 'upi') stats.upi += o.total;
      else if (pm === 'card') stats.card += o.total;
      else if (pm === 'split') stats.split += o.total;
      const ot = (o.order_type || '').toLowerCase();
      if (ot === 'dine-in' || ot === 'dinein') stats.dinein++;
      else if (ot === 'takeaway') stats.takeaway++;
      else if (ot === 'delivery') stats.delivery++;
    });
    stats.avg_order_value = stats.total_orders ? stats.total_sales / stats.total_orders : 0;
    return { stats, orders: rows };
  },
  todayStats() { const t = todayStr(); return api.statsForRange(t, t); }
};

/* ---------- Auth ---------- */
let currentUser = null;
try { currentUser = JSON.parse(sessionStorage.getItem('hh_user') || 'null'); } catch {}

function setUser(u) {
  currentUser = u;
  if (u) sessionStorage.setItem('hh_user', JSON.stringify(u));
  else sessionStorage.removeItem('hh_user');
  renderApp();
}

/* ---------- Router ---------- */
const ROUTES = {
  '#/dashboard': { title: 'Dashboard', render: renderDashboard, admin: false },
  '#/new-order': { title: 'New Order', render: renderNewOrder, admin: false },
  '#/orders':    { title: 'Orders',    render: renderOrders,   admin: false },
  '#/reports':   { title: 'Reports',   render: renderReports,  admin: false },
  '#/menu':      { title: 'Menu',      render: renderMenu,     admin: true },
  '#/settings':  { title: 'Settings',  render: renderSettings, admin: true }
};
const NAV = [
  { hash: '#/dashboard', label: 'Dashboard', icon: '📊' },
  { hash: '#/new-order', label: 'New Order', icon: '🧾' },
  { hash: '#/orders',    label: 'Orders',    icon: '📜' },
  { hash: '#/reports',   label: 'Reports',   icon: '📈' },
  { hash: '#/menu',      label: 'Menu',      icon: '🍔', admin: true },
  { hash: '#/settings',  label: 'Settings',  icon: '⚙️', admin: true }
];

window.addEventListener('hashchange', () => { if (currentUser) renderPage(); });

function renderApp() {
  if (!currentUser) {
    $('#login-screen').style.display = 'flex';
    $('#app-shell').style.display = 'none';
    return;
  }
  $('#login-screen').style.display = 'none';
  $('#app-shell').style.display = 'flex';
  $('#user-name').textContent = currentUser.username;
  $('#user-role').textContent = currentUser.role;

  const nav = $('#nav'); nav.innerHTML = '';
  NAV.filter(i => !i.admin || currentUser.role === 'admin').forEach(it => {
    const a = el('a', { href: it.hash },
      el('span', { class: 'icon' }, it.icon), it.label);
    nav.appendChild(a);
  });

  if (!location.hash || !ROUTES[location.hash]) location.hash = '#/dashboard';
  else renderPage();
}

function renderPage() {
  let hash = location.hash;
  const route = ROUTES[hash];
  if (!route) { location.hash = '#/dashboard'; return; }
  if (route.admin && currentUser.role !== 'admin') { location.hash = '#/dashboard'; return; }
  $$('#nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === hash));
  const main = $('#main'); main.innerHTML = '';
  route.render(main);
}

/* ---------- Login ---------- */
$('#login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const u = api.login({
    username: $('#login-username').value.trim(),
    password: $('#login-password').value
  });
  const errBox = $('#login-error');
  if (!u) { errBox.textContent = 'Invalid credentials'; errBox.style.display = 'block'; return; }
  errBox.style.display = 'none';
  setUser(u);
  location.hash = '#/dashboard';
});
$('#logout-btn').addEventListener('click', () => { setUser(null); location.hash = ''; });

/* ---------- Pages ---------- */

function renderDashboard(root) {
  const { stats: s, orders } = api.todayStats();
  const stat = (lbl, val, brand) =>
    el('div', { class: 'card stat' },
      el('div', { class: 'lbl' }, lbl),
      el('div', { class: 'val' + (brand ? ' brand' : '') }, val));

  root.appendChild(el('div', { class: 'page' },
    el('div', { class: 'page-head' },
      el('div', {},
        el('h1', {}, 'Dashboard'),
        el('p', { class: 'page-sub' }, `Today's performance · ${new Date().toDateString()}`)
      ),
      el('a', { class: 'btn btn-primary', href: '#/new-order' }, '+ New Order')
    ),
    el('div', { class: 'grid grid-4' },
      stat("Today's Sales", inr(s.total_sales), true),
      stat('Total Orders', s.total_orders),
      stat('Avg Order Value', inr(s.avg_order_value)),
      stat('Cash Sales', inr(s.cash)),
      stat('UPI Sales', inr(s.upi)),
      stat('Card Sales', inr(s.card)),
      stat('Split Sales', inr(s.split)),
      stat('Dine-in', s.dinein)
    ),
    el('div', { class: 'grid grid-3', style: 'margin-top:16px;' },
      stat('Takeaway', s.takeaway),
      stat('Delivery', s.delivery),
      stat('Cash + UPI + Card', inr(s.cash + s.upi + s.card))
    ),
    el('div', { class: 'card', style: 'padding:20px; margin-top:24px;' },
      el('div', { class: 'flex items-center justify-between', style: 'margin-bottom:12px;' },
        el('h2', { style: 'font-weight:700; margin:0;' }, 'Recent Orders'),
        el('a', { class: 'link-btn', href: '#/orders' }, 'View all →')
      ),
      recentOrdersTable(orders.slice(0, 8))
    )
  ));
}

function recentOrdersTable(orders) {
  const t = el('table', { class: 'data' },
    el('thead', {}, el('tr', {},
      el('th', {}, 'Bill'), el('th', {}, 'Time'),
      el('th', {}, 'Type'), el('th', {}, 'Payment'),
      el('th', { class: 'text-right' }, 'Total')
    ))
  );
  const tb = el('tbody');
  if (!orders.length) {
    tb.appendChild(el('tr', {}, el('td', { colspan: 5, class: 'empty' }, 'No orders yet today')));
  }
  orders.forEach(o => {
    tb.appendChild(el('tr', {},
      el('td', { class: 'mono' }, o.bill_no),
      el('td', {}, new Date(o.created_at).toLocaleTimeString()),
      el('td', {}, o.order_type),
      el('td', {}, o.payment_method),
      el('td', { class: 'text-right', style: 'font-weight:600;' }, inr(o.total))
    ));
  });
  t.appendChild(tb);
  return t;
}

/* --- New Order --- */
function renderNewOrder(root) {
  const state = {
    categories: api.getCategories(),
    menu: api.getMenu(),
    activeCat: null, search: '', cart: [],
    orderType: 'Dine-in', payment: 'Cash',
    splitCash: 0, splitUpi: 0, splitCard: 0,
    discount: 0, customerName: '', customerPhone: '',
    settings: api.getSettings(), busy: false
  };
  state.taxPct = parseFloat(state.settings.tax_pct || '0') || 0;
  if (state.categories[0]) state.activeCat = state.categories[0].id;

  const wrap = el('div', { class: 'pos-wrap' });
  root.appendChild(wrap);
  const leftCol = el('div', { class: 'pos-menu' });
  const rightCol = el('div', { class: 'pos-cart' });
  wrap.appendChild(leftCol); wrap.appendChild(rightCol);

  function filteredMenu() {
    const q = state.search.trim().toLowerCase();
    return state.menu.filter(m => {
      if (!m.available) return false;
      if (q) return m.name.toLowerCase().includes(q);
      return m.category_id === state.activeCat;
    });
  }
  const totals = () => {
    const subtotal = state.cart.reduce((s, c) => s + c.price * c.qty, 0);
    const discountAmt = Math.min(+state.discount || 0, subtotal);
    const taxable = Math.max(subtotal - discountAmt, 0);
    const taxAmt = +(taxable * (+state.taxPct || 0) / 100).toFixed(2);
    const total = +(taxable + taxAmt).toFixed(2);
    return { subtotal, discountAmt, taxAmt, total };
  };

  function addItem(m) {
    const found = state.cart.find(x => x.item_id === m.id);
    if (found) found.qty += 1;
    else state.cart.push({ item_id: m.id, name: m.name, price: m.price, qty: 1 });
    renderAll();
  }
  function setQty(id, qty) {
    state.cart = state.cart.flatMap(x => x.item_id === id ? (qty <= 0 ? [] : [{ ...x, qty }]) : [x]);
    renderAll();
  }
  function removeItem(id) { state.cart = state.cart.filter(x => x.item_id !== id); renderAll(); }
  function clearAll() {
    state.cart = []; state.discount = 0; state.customerName = ''; state.customerPhone = '';
    state.splitCash = 0; state.splitUpi = 0; state.splitCard = 0;
    renderAll();
  }

  async function submit(action) {
    if (state.cart.length === 0) { flash('Cart is empty'); return; }
    const { subtotal, discountAmt, taxAmt, total } = totals();
    const payload = {
      order_type: state.orderType, payment_method: state.payment,
      payment_split: state.payment === 'Split'
        ? { Cash: +state.splitCash || 0, UPI: +state.splitUpi || 0, Card: +state.splitCard || 0 } : null,
      customer_name: state.customerName || null, customer_phone: state.customerPhone || null,
      subtotal: +subtotal.toFixed(2), discount: +discountAmt.toFixed(2),
      tax_pct: +state.taxPct || 0, tax_amount: taxAmt, total,
      items: state.cart.map(c => ({ item_id: c.item_id, name: c.name, price: c.price, qty: c.qty }))
    };
    if (state.payment === 'Split') {
      const sum = payload.payment_split.Cash + payload.payment_split.UPI + payload.payment_split.Card;
      if (Math.abs(sum - total) > 0.5) { flash(`Split total ${sum.toFixed(2)} ≠ ${total.toFixed(2)}`); return; }
    }
    try {
      const order = api.createOrder(payload);
      flash(`Bill ${order.bill_no} saved`);
      if (action === 'print') printBill(order.id);
      else if (action === 'pdf') printBill(order.id); // same thing: use browser "Save as PDF"
      clearAll();
    } catch (e) { flash(e.message); }
  }

  function renderAll() {
    leftCol.innerHTML = ''; rightCol.innerHTML = '';
    // Left head
    const head = el('div', { class: 'pos-menu-head' },
      el('h1', {}, 'New Order'),
      el('input', {
        class: 'input', placeholder: '🔍 Search menu…',
        value: state.search,
        oninput: (e) => { state.search = e.target.value; renderAll(); }
      })
    );
    leftCol.appendChild(head);
    // Cat bar
    const catBar = el('div', { class: 'cat-bar' });
    state.categories.forEach(c => {
      catBar.appendChild(el('button', {
        class: 'cat-pill' + (state.activeCat === c.id && !state.search ? ' active' : ''),
        onclick: () => { state.activeCat = c.id; state.search = ''; renderAll(); }
      }, c.name));
    });
    leftCol.appendChild(catBar);
    // Items grid
    const scroll = el('div', { class: 'menu-scroll' });
    const grid = el('div', { class: 'menu-grid' });
    const items = filteredMenu();
    if (!items.length) grid.appendChild(el('div', { class: 'empty', style: 'grid-column:1/-1;' }, 'No items'));
    items.forEach(m => {
      grid.appendChild(el('button', { class: 'menu-card', onclick: () => addItem(m) },
        el('div', { class: 'n' }, m.name),
        el('div', { class: 'p' }, inr(m.price))
      ));
    });
    scroll.appendChild(grid);
    leftCol.appendChild(scroll);

    // Right (cart)
    const cartHead = el('div', { class: 'pos-cart-head' },
      el('div', { class: 't' }, 'CURRENT ORDER'),
      el('div', { class: 'order-type-bar' },
        ...['Dine-in', 'Takeaway', 'Delivery'].map(t =>
          el('button', {
            class: state.orderType === t ? 'active' : '',
            onclick: () => { state.orderType = t; renderAll(); }
          }, t))
      )
    );
    rightCol.appendChild(cartHead);

    const cartList = el('div', { class: 'cart-list' });
    if (!state.cart.length) cartList.appendChild(el('div', { class: 'empty' }, 'Add items to cart'));
    state.cart.forEach(c => {
      cartList.appendChild(el('div', { class: 'cart-row' },
        el('div', { class: 'info' },
          el('div', { class: 'name' }, c.name),
          el('div', { class: 'meta' },
            `${inr(c.price)} × ${c.qty} = `,
            el('b', {}, inr(c.price * c.qty))
          )
        ),
        el('div', { class: 'qty-ctrls' },
          el('button', { onclick: () => setQty(c.item_id, c.qty - 1) }, '−'),
          el('span', { class: 'q' }, c.qty),
          el('button', { onclick: () => setQty(c.item_id, c.qty + 1) }, '+'),
          el('button', { class: 'rm', onclick: () => removeItem(c.item_id) }, '✕')
        )
      ));
    });
    rightCol.appendChild(cartList);

    const { subtotal, discountAmt, taxAmt, total } = totals();
    const footer = el('div', { class: 'pos-footer' });
    footer.appendChild(el('div', { class: 'grid grid-2' },
      el('input', { class: 'input', placeholder: 'Customer name (opt)', value: state.customerName,
        oninput: (e) => { state.customerName = e.target.value; } }),
      el('input', { class: 'input', placeholder: 'Phone (opt)', value: state.customerPhone,
        oninput: (e) => { state.customerPhone = e.target.value; } })
    ));
    footer.appendChild(el('div', { class: 'grid grid-2' },
      el('div', {},
        el('label', { class: 'label' }, 'Discount (₹)'),
        el('input', { type: 'number', min: 0, class: 'input', value: state.discount,
          oninput: (e) => { state.discount = e.target.value; renderAll(); } })),
      el('div', {},
        el('label', { class: 'label' }, 'GST %'),
        el('input', { type: 'number', min: 0, class: 'input', value: state.taxPct,
          oninput: (e) => { state.taxPct = e.target.value; renderAll(); } }))
    ));
    const payBar = el('div', {},
      el('label', { class: 'label' }, 'Payment'),
      el('div', { class: 'pay-grid' },
        ...['Cash', 'UPI', 'Card', 'Split'].map(p =>
          el('button', {
            class: state.payment === p ? 'active' : '',
            onclick: () => { state.payment = p; renderAll(); }
          }, p))
      )
    );
    footer.appendChild(payBar);
    if (state.payment === 'Split') {
      footer.appendChild(el('div', { class: 'grid grid-3' },
        el('input', { type: 'number', class: 'input', placeholder: 'Cash', value: state.splitCash,
          oninput: (e) => { state.splitCash = e.target.value; } }),
        el('input', { type: 'number', class: 'input', placeholder: 'UPI', value: state.splitUpi,
          oninput: (e) => { state.splitUpi = e.target.value; } }),
        el('input', { type: 'number', class: 'input', placeholder: 'Card', value: state.splitCard,
          oninput: (e) => { state.splitCard = e.target.value; } })
      ));
    }
    footer.appendChild(el('div', { class: 'totals-box' },
      el('div', {}, el('span', {}, 'Subtotal'), el('span', {}, inr(subtotal))),
      el('div', { class: 'disc' }, el('span', {}, 'Discount'), el('span', {}, '− ' + inr(discountAmt))),
      el('div', {}, el('span', {}, `GST (${state.taxPct}%)`), el('span', {}, inr(taxAmt))),
      el('div', { class: 'grand' }, el('span', {}, 'TOTAL'), el('span', { class: 'amt' }, inr(total)))
    ));
    footer.appendChild(el('div', { class: 'grid grid-3' },
      el('button', { class: 'btn btn-outline', onclick: () => submit('save') }, 'Save'),
      el('button', { class: 'btn btn-primary', style: 'grid-column: span 2;', onclick: () => submit('print') }, 'Save & Print 🖨')
    ));
    footer.appendChild(el('div', { class: 'grid grid-2' },
      el('button', { class: 'btn btn-ghost', onclick: () => submit('pdf') }, 'Save & PDF'),
      el('button', { class: 'btn btn-ghost', style: 'color:var(--red-600);', onclick: clearAll }, 'Clear')
    ));
    rightCol.appendChild(footer);
  }

  renderAll();
}

/* --- Orders --- */
function renderOrders(root) {
  let selected = null;
  const state = { q: '', from: '', to: '', payment: '' };
  const page = el('div', { class: 'page' });
  page.appendChild(el('h1', {}, 'Orders'));
  page.appendChild(el('p', { class: 'page-sub' }, 'Search, reprint, and manage all orders'));
  const filterBar = el('div', { class: 'card orders-filter' });
  page.appendChild(filterBar);
  const layout = el('div', { class: 'orders-layout' });
  page.appendChild(layout);
  const tableCard = el('div', { class: 'card', style: 'overflow:hidden;' });
  const detailCol = el('div');
  layout.appendChild(tableCard); layout.appendChild(detailCol);
  root.appendChild(page);

  function drawFilter() {
    filterBar.innerHTML = '';
    filterBar.append(
      el('input', { class: 'input', placeholder: 'Bill no, name or phone', value: state.q,
        oninput: e => state.q = e.target.value }),
      el('input', { type: 'date', class: 'input', value: state.from, oninput: e => state.from = e.target.value }),
      el('input', { type: 'date', class: 'input', value: state.to, oninput: e => state.to = e.target.value }),
      (() => {
        const s = el('select', { class: 'input', onchange: e => state.payment = e.target.value });
        ['', 'Cash', 'UPI', 'Card', 'Split'].forEach(v => {
          const o = el('option', { value: v }, v || 'All payments');
          if (v === state.payment) o.selected = true;
          s.appendChild(o);
        });
        return s;
      })(),
      el('button', { class: 'btn btn-primary', onclick: drawTable }, 'Search')
    );
  }
  function drawTable() {
    const rows = api.searchOrders(state);
    tableCard.innerHTML = '';
    const t = el('table', { class: 'data' },
      el('thead', {}, el('tr', {},
        el('th', {}, 'Bill'), el('th', {}, 'Date'), el('th', {}, 'Type'),
        el('th', {}, 'Pay'), el('th', { class: 'text-right' }, 'Total'),
        el('th', {}, 'Status')
      ))
    );
    const tb = el('tbody');
    if (!rows.length) tb.appendChild(el('tr', {}, el('td', { colspan: 6, class: 'empty' }, 'No orders found')));
    rows.forEach(o => {
      const tr = el('tr', {
        class: 'clickable' + (selected && selected.id === o.id ? ' selected' : ''),
        onclick: () => { selected = api.getOrder(o.id); drawTable(); drawDetail(); }
      },
        el('td', { class: 'mono' }, o.bill_no),
        el('td', {}, new Date(o.created_at).toLocaleString()),
        el('td', {}, o.order_type),
        el('td', {}, o.payment_method),
        el('td', { class: 'text-right', style: 'font-weight:600;' }, inr(o.total)),
        el('td', {}, el('span', { class: 'badge ' + (o.status === 'cancelled' ? 'badge-cancel' : 'badge-ok') }, o.status))
      );
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    tableCard.appendChild(t);
  }
  function drawDetail() {
    detailCol.innerHTML = '';
    if (!selected) {
      detailCol.appendChild(el('div', { class: 'card', style: 'padding:24px; text-align:center; color:var(--slate-400);' }, 'Select an order to view'));
      return;
    }
    const o = selected;
    const card = el('div', { class: 'card', style: 'padding:20px;' });
    card.append(
      el('div', { class: 'flex justify-between', style: 'align-items: flex-start;' },
        el('div', {},
          el('div', { style: 'font-size:11px; color:var(--slate-500);' }, 'Bill'),
          el('div', { class: 'mono', style: 'font-weight:700; font-size:18px;' }, o.bill_no),
          el('div', { style: 'font-size:11px; color:var(--slate-500); margin-top:4px;' }, new Date(o.created_at).toLocaleString())
        ),
        el('span', { class: 'badge ' + (o.status === 'cancelled' ? 'badge-cancel' : 'badge-ok') }, o.status)
      ),
      el('div', { class: 'grid grid-2', style: 'margin-top:12px; font-size:13px;' },
        el('div', {}, el('span', { style: 'color:var(--slate-500);' }, 'Type: '), o.order_type),
        el('div', {}, el('span', { style: 'color:var(--slate-500);' }, 'Pay: '), o.payment_method),
        el('div', {}, el('span', { style: 'color:var(--slate-500);' }, 'Name: '), o.customer_name || '—'),
        el('div', {}, el('span', { style: 'color:var(--slate-500);' }, 'Phone: '), o.customer_phone || '—')
      ),
      el('hr', { style: 'margin:12px 0; border:none; border-top:1px solid var(--slate-200);' })
    );
    const tbl = el('table', { class: 'data' },
      el('thead', {}, el('tr', {},
        el('th', {}, 'Item'), el('th', {}, 'Qty'),
        el('th', { class: 'text-right' }, 'Total')
      ))
    );
    const tb = el('tbody');
    o.items.forEach(it => {
      tb.appendChild(el('tr', {},
        el('td', {}, it.name),
        el('td', {}, it.qty),
        el('td', { class: 'text-right' }, inr(it.total))
      ));
    });
    tbl.appendChild(tb);
    card.appendChild(tbl);
    card.appendChild(el('div', { style: 'margin-top:12px; font-size:14px;' },
      el('div', { class: 'flex justify-between' }, el('span', {}, 'Subtotal'), el('span', {}, inr(o.subtotal))),
      el('div', { class: 'flex justify-between', style: 'color:var(--rose-600);' },
        el('span', {}, 'Discount'), el('span', {}, '− ' + inr(o.discount))),
      el('div', { class: 'flex justify-between' }, el('span', {}, `GST (${o.tax_pct}%)`), el('span', {}, inr(o.tax_amount))),
      el('div', { class: 'flex justify-between', style: 'font-size:18px; font-weight:800; border-top:1px solid var(--slate-200); margin-top:6px; padding-top:8px;' },
        el('span', {}, 'Total'), el('span', {}, inr(o.total)))
    ));
    if (o.cancel_reason) {
      card.appendChild(el('div', {
        style: 'margin-top:12px; font-size:12px; background:var(--red-50); border:1px solid var(--red-200); border-radius:6px; padding:8px; color:var(--red-700);'
      }, 'Cancel reason: ' + o.cancel_reason));
    }
    card.appendChild(el('div', { class: 'grid grid-3', style: 'margin-top:16px;' },
      el('button', { class: 'btn btn-primary btn-sm', onclick: () => printBill(o.id) }, 'Reprint'),
      el('button', { class: 'btn btn-outline btn-sm', onclick: () => printBill(o.id) }, 'Save PDF'),
      el('button', {
        class: 'btn btn-danger btn-sm', disabled: o.status === 'cancelled',
        onclick: () => openCancelModal(o, () => {
          selected = api.getOrder(o.id); drawTable(); drawDetail();
        })
      }, 'Cancel')
    ));
    detailCol.appendChild(card);
  }

  drawFilter(); drawTable(); drawDetail();
}

function openCancelModal(order, onDone) {
  let reason = '';
  const modal = el('div', { class: 'modal-bg' },
    el('div', { class: 'modal' },
      el('h3', {}, 'Cancel / Refund Order'),
      el('div', { class: 'hint' }, 'Provide a reason. This will mark the bill as cancelled.'),
      el('textarea', {
        class: 'input', placeholder: 'Reason (e.g. customer cancelled, billing mistake)…',
        oninput: (e) => { reason = e.target.value; }
      }),
      el('div', { class: 'row' },
        el('button', { class: 'btn btn-ghost', onclick: () => modal.remove() }, 'Close'),
        el('button', {
          class: 'btn btn-danger', onclick: () => {
            try { api.cancelOrder({ id: order.id, reason }); flash('Order cancelled'); modal.remove(); onDone && onDone(); }
            catch (e) { flash(e.message); }
          }
        }, 'Confirm Cancel')
      )
    )
  );
  document.body.appendChild(modal);
}

/* --- Reports --- */
function renderReports(root) {
  const state = { from: todayStr(), to: todayStr(), data: null };
  const page = el('div', { class: 'page' });
  page.append(
    el('h1', {}, 'Reports'),
    el('p', { class: 'page-sub' }, 'Sales analytics & exports')
  );
  const filter = el('div', { class: 'card', style: 'padding:16px; margin-bottom:16px; display:flex; flex-wrap:wrap; gap:12px; align-items:flex-end;' });
  page.appendChild(filter);
  const body = el('div');
  page.appendChild(body);
  root.appendChild(page);

  function drawFilter() {
    filter.innerHTML = '';
    filter.append(
      el('div', {},
        el('label', { class: 'label' }, 'From'),
        el('input', { type: 'date', class: 'input', value: state.from, oninput: e => state.from = e.target.value })),
      el('div', {},
        el('label', { class: 'label' }, 'To'),
        el('input', { type: 'date', class: 'input', value: state.to, oninput: e => state.to = e.target.value })),
      el('button', { class: 'btn btn-primary', onclick: load }, 'Apply'),
      el('div', { style: 'margin-left:auto; display:flex; gap:8px;' },
        el('button', { class: 'btn btn-outline btn-sm', onclick: () => preset('today') }, 'Today'),
        el('button', { class: 'btn btn-outline btn-sm', onclick: () => preset('week') }, 'Last 7 days'),
        el('button', { class: 'btn btn-outline btn-sm', onclick: () => preset('month') }, 'Last 30 days')
      )
    );
  }
  function preset(k) {
    const t = todayStr();
    if (k === 'today') { state.from = t; state.to = t; }
    if (k === 'week')  { state.from = addDays(t, -6); state.to = t; }
    if (k === 'month') { state.from = addDays(t, -29); state.to = t; }
    load();
  }
  function exportCsv() {
    const rows = state.data.orders;
    const headers = ['bill_no', 'created_at', 'order_type', 'payment_method', 'customer_name', 'customer_phone', 'subtotal', 'discount', 'tax_pct', 'tax_amount', 'total', 'status'];
    const csv = [headers.join(',')].concat(rows.map(o => headers.map(h => {
      const v = o[h] == null ? '' : String(o[h]).replace(/"/g, '""');
      return /[,"\n]/.test(v) ? `"${v}"` : v;
    }).join(','))).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = el('a', { href: url, download: `report_${state.from}_${state.to}.csv` });
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    flash('CSV downloaded');
  }
  function load() {
    state.data = api.statsForRange(state.from, state.to);
    drawFilter(); drawBody();
  }
  function drawBody() {
    body.innerHTML = '';
    if (!state.data) return;
    const s = state.data.stats;
    const stat = (lbl, val, brand) =>
      el('div', { class: 'card stat' },
        el('div', { class: 'lbl' }, lbl),
        el('div', { class: 'val' + (brand ? ' brand' : '') }, val));
    body.append(
      el('div', { class: 'grid grid-4' },
        stat('Total Sales', inr(s.total_sales), true),
        stat('Total Orders', s.total_orders),
        stat('Avg Order Value', inr(s.avg_order_value)),
        stat('Cash', inr(s.cash)),
        stat('UPI', inr(s.upi)),
        stat('Card', inr(s.card)),
        stat('Split', inr(s.split)),
        stat('Dine-in / Takeaway / Delivery', `${s.dinein} / ${s.takeaway} / ${s.delivery}`)
      ),
      el('div', { class: 'flex gap-2', style: 'margin:16px 0;' },
        el('button', { class: 'btn btn-outline', onclick: exportCsv }, '⬇ Export CSV'),
        el('button', { class: 'btn btn-outline', onclick: () => window.print() }, '⬇ Export PDF (Print)')
      )
    );
    const tableCard = el('div', { class: 'card', style: 'overflow:hidden;' });
    const t = el('table', { class: 'data' },
      el('thead', {}, el('tr', {},
        el('th', {}, 'Bill'), el('th', {}, 'Date'),
        el('th', {}, 'Type'), el('th', {}, 'Pay'),
        el('th', {}, 'Customer'),
        el('th', { class: 'text-right' }, 'Total')
      ))
    );
    const tb = el('tbody');
    (state.data.orders || []).forEach(o => {
      tb.appendChild(el('tr', {},
        el('td', { class: 'mono' }, o.bill_no),
        el('td', {}, new Date(o.created_at).toLocaleString()),
        el('td', {}, o.order_type),
        el('td', {}, o.payment_method),
        el('td', {}, o.customer_name || '—'),
        el('td', { class: 'text-right', style: 'font-weight:600;' }, inr(o.total))
      ));
    });
    if (!state.data.orders.length) tb.appendChild(el('tr', {}, el('td', { colspan: 6, class: 'empty' }, 'No orders in range')));
    t.appendChild(tb);
    tableCard.appendChild(t);
    body.appendChild(tableCard);
  }

  load();
}

/* --- Menu (admin) --- */
function renderMenu(root) {
  const state = {
    cats: api.getCategories(),
    items: api.getMenu(),
    newCat: '',
    editing: null,
    form: { category_id: '', name: '', price: '', available: 1 }
  };
  if (state.cats[0]) state.form.category_id = state.cats[0].id;

  const page = el('div', { class: 'page' });
  page.append(
    el('h1', {}, 'Menu Management'),
    el('p', { class: 'page-sub' }, 'Add, edit, or remove items and categories')
  );
  const grid = el('div', { class: 'menu-page-grid' });
  const leftCol = el('div');
  const rightCol = el('div', { class: 'card', style: 'overflow:hidden;' });
  grid.appendChild(leftCol); grid.appendChild(rightCol);
  page.appendChild(grid);
  root.appendChild(page);

  function reload() {
    state.cats = api.getCategories();
    state.items = api.getMenu();
    if (state.form.category_id && !state.cats.find(c => c.id === +state.form.category_id)) {
      state.form.category_id = state.cats[0]?.id || '';
    } else if (!state.form.category_id && state.cats[0]) {
      state.form.category_id = state.cats[0].id;
    }
    drawLeft(); drawRight();
  }
  function drawLeft() {
    leftCol.innerHTML = '';
    // Categories card
    const catCard = el('div', { class: 'card', style: 'padding:20px; margin-bottom:16px;' });
    catCard.append(
      el('h2', { style: 'font-weight:700; margin:0 0 12px;' }, 'Categories'),
      el('div', { class: 'flex gap-2', style: 'margin-bottom:12px;' },
        el('input', {
          class: 'input', placeholder: 'New category', value: state.newCat,
          oninput: e => state.newCat = e.target.value
        }),
        el('button', {
          class: 'btn btn-primary', onclick: () => {
            if (!state.newCat.trim()) return;
            try { api.addCategory(state.newCat.trim()); state.newCat = ''; flash('Category added'); reload(); }
            catch (e) { flash(e.message); }
          }
        }, 'Add')
      )
    );
    const ul = el('ul', { class: 'cat-list' });
    state.cats.forEach(c => {
      ul.appendChild(el('li', {},
        el('span', { style: 'font-weight:500;' }, c.name),
        el('button', {
          class: 'rm', onclick: () => {
            if (!confirm('Delete category and all its items?')) return;
            api.deleteCategory(c.id); flash('Deleted'); reload();
          }
        }, 'Delete')
      ));
    });
    catCard.appendChild(ul);
    leftCol.appendChild(catCard);

    // Item form
    const formCard = el('div', { class: 'card', style: 'padding:20px;' });
    formCard.append(
      el('h2', { style: 'font-weight:700; margin:0 0 12px;' }, state.editing ? 'Edit Item' : 'Add Item'),
      el('div', {},
        el('label', { class: 'label' }, 'Category'),
        (() => {
          const s = el('select', {
            class: 'input',
            onchange: e => state.form.category_id = e.target.value
          });
          state.cats.forEach(c => {
            const o = el('option', { value: c.id }, c.name);
            if (+state.form.category_id === c.id) o.selected = true;
            s.appendChild(o);
          });
          return s;
        })()
      ),
      el('div', { style: 'margin-top:12px;' },
        el('label', { class: 'label' }, 'Name'),
        el('input', { class: 'input', value: state.form.name, oninput: e => state.form.name = e.target.value })
      ),
      el('div', { style: 'margin-top:12px;' },
        el('label', { class: 'label' }, 'Price (₹)'),
        el('input', { type: 'number', class: 'input', value: state.form.price, oninput: e => state.form.price = e.target.value })
      ),
      el('label', { style: 'display:flex; gap:8px; align-items:center; font-size:13px; margin-top:12px;' },
        (() => {
          const c = el('input', { type: 'checkbox', onchange: e => state.form.available = e.target.checked ? 1 : 0 });
          if (state.form.available) c.checked = true;
          return c;
        })(),
        'Available'
      ),
      el('div', { class: 'flex gap-2', style: 'margin-top:16px;' },
        el('button', {
          class: 'btn btn-primary', style: 'flex:1;',
          onclick: () => {
            if (!state.form.name || !state.form.price || !state.form.category_id) { flash('Fill all fields'); return; }
            try {
              const payload = { ...state.form, price: parseFloat(state.form.price), category_id: parseInt(state.form.category_id, 10) };
              if (state.editing) api.updateMenuItem({ ...payload, id: state.editing.id });
              else api.addMenuItem(payload);
              flash('Saved');
              state.editing = null;
              state.form = { category_id: state.cats[0]?.id || '', name: '', price: '', available: 1 };
              reload();
            } catch (e) { flash(e.message); }
          }
        }, state.editing ? 'Update' : 'Add'),
        state.editing ? el('button', {
          class: 'btn btn-ghost', onclick: () => {
            state.editing = null;
            state.form = { category_id: state.cats[0]?.id || '', name: '', price: '', available: 1 };
            drawLeft();
          }
        }, 'Cancel') : null
      )
    );
    leftCol.appendChild(formCard);
  }
  function drawRight() {
    rightCol.innerHTML = '';
    const t = el('table', { class: 'data' },
      el('thead', {}, el('tr', {},
        el('th', {}, 'Category'), el('th', {}, 'Item'),
        el('th', { class: 'text-right' }, 'Price'),
        el('th', { class: 'text-center' }, 'Available'),
        el('th', {})
      ))
    );
    const tb = el('tbody');
    if (!state.items.length) tb.appendChild(el('tr', {}, el('td', { colspan: 5, class: 'empty' }, 'No items')));
    state.items.forEach(it => {
      tb.appendChild(el('tr', {},
        el('td', {}, it.category_name),
        el('td', { style: 'font-weight:500;' }, it.name),
        el('td', { class: 'text-right' }, inr(it.price)),
        el('td', { class: 'text-center' },
          el('button', {
            class: 'avail-toggle ' + (it.available ? 'avail-yes' : 'avail-no'),
            onclick: () => { api.updateMenuItem({ ...it, available: it.available ? 0 : 1 }); reload(); }
          }, it.available ? 'Yes' : 'No')
        ),
        el('td', { class: 'text-right' },
          el('button', {
            class: 'link-btn',
            onclick: () => { state.editing = it; state.form = { category_id: it.category_id, name: it.name, price: it.price, available: it.available }; drawLeft(); }
          }, 'Edit'),
          el('button', {
            class: 'link-btn danger',
            onclick: () => { if (!confirm('Delete this item?')) return; api.deleteMenuItem(it.id); flash('Deleted'); reload(); }
          }, 'Delete')
        )
      ));
    });
    t.appendChild(tb);
    rightCol.appendChild(t);
  }

  drawLeft(); drawRight();
}

/* --- Settings (admin) --- */
function renderSettings(root) {
  const s = api.getSettings();
  const page = el('div', { class: 'page', style: 'max-width:900px;' });
  page.append(
    el('h1', {}, 'Settings'),
    el('p', { class: 'page-sub' }, 'Cafe profile, taxes & printing')
  );
  const card = el('div', { class: 'card', style: 'padding:24px; display:grid; grid-template-columns: 1fr 1fr; gap:16px;' });
  page.appendChild(card);

  const logoBox = el('div', { style: 'grid-column:1/-1; display:grid; grid-template-columns: 120px 1fr; gap:16px; align-items:center;' });
  function drawLogo() {
    logoBox.innerHTML = '';
    logoBox.append(
      s.logo
        ? el('img', { src: s.logo, alt: 'logo', style: 'width:96px; height:96px; object-fit:contain; border:1px solid var(--slate-300); border-radius:8px; background:#fff;' })
        : el('div', { style: 'width:96px; height:96px; border:1px solid var(--slate-300); border-radius:8px; display:flex; align-items:center; justify-content:center; color:var(--slate-400); font-size:11px;' }, 'No logo'),
      el('div', { class: 'flex gap-2' },
        (() => {
          const input = el('input', { type: 'file', accept: 'image/*', style: 'display:none;' });
          input.addEventListener('change', (e) => {
            const f = e.target.files[0]; if (!f) return;
            const r = new FileReader();
            r.onload = () => { s.logo = r.result; drawLogo(); };
            r.readAsDataURL(f);
          });
          const btn = el('button', { class: 'btn btn-outline', onclick: () => input.click() }, 'Upload Logo');
          const wrap = el('div', {}, btn, input);
          return wrap;
        })(),
        s.logo ? el('button', { class: 'btn btn-ghost', style: 'color:var(--red-600);', onclick: () => { s.logo = ''; drawLogo(); } }, 'Remove') : null
      )
    );
  }
  card.appendChild(logoBox); drawLogo();

  const field = (label, input, full) => el('div', { style: full ? 'grid-column:1/-1;' : '' },
    el('label', { class: 'label' }, label), input);

  card.append(
    field('Cafe Name', el('input', { class: 'input', value: s.cafe_name || '', oninput: e => s.cafe_name = e.target.value })),
    field('Tagline', el('input', { class: 'input', value: s.tagline || '', oninput: e => s.tagline = e.target.value })),
    field('Phone', el('input', { class: 'input', value: s.phone || '', oninput: e => s.phone = e.target.value })),
    field('GST Number', el('input', { class: 'input', value: s.gst_number || '', oninput: e => s.gst_number = e.target.value })),
    field('Address', el('textarea', { class: 'input', oninput: e => s.address = e.target.value }, s.address || ''), true),
    field('Tax %', el('input', { type: 'number', class: 'input', value: s.tax_pct || '', oninput: e => s.tax_pct = e.target.value })),
    field('Printer Size', (() => {
      const sel = el('select', { class: 'input', onchange: e => s.printer_size = e.target.value });
      ['58mm', '80mm'].forEach(v => {
        const o = el('option', { value: v }, v);
        if (s.printer_size === v) o.selected = true;
        sel.appendChild(o);
      });
      return sel;
    })()),
    field('Receipt Footer Message', el('input', { class: 'input', value: s.footer_message || '', oninput: e => s.footer_message = e.target.value }), true)
  );

  page.appendChild(el('div', { class: 'flex justify-between', style: 'margin-top:16px; justify-content:flex-end;' },
    el('button', {
      class: 'btn btn-primary',
      onclick: () => { try { api.saveSettings(s); flash('Settings saved'); } catch (e) { flash(e.message); } }
    }, 'Save Settings')
  ));

  // --- Backup / Restore ---
  const backupCard = el('div', { class: 'card', style: 'padding:20px; margin-top:24px;' });
  backupCard.append(
    el('h2', { style: 'font-weight:700; margin:0 0 4px;' }, 'Backup & Restore'),
    el('p', { class: 'page-sub', style: 'margin:0 0 16px;' },
      'Data is stored in your browser. Export a JSON backup to the "data" folder, or import one to restore.'),
    el('div', { class: 'flex gap-2 flex-wrap' },
      el('button', { class: 'btn btn-outline', onclick: exportData }, '⬇ Export Data'),
      (() => {
        const input = el('input', { type: 'file', accept: 'application/json,.json', style: 'display:none;' });
        input.addEventListener('change', (e) => {
          const f = e.target.files[0]; if (!f) return;
          const r = new FileReader();
          r.onload = () => {
            try {
              const parsed = JSON.parse(r.result);
              if (!parsed || !parsed.users || !parsed.categories) throw new Error('Invalid backup file');
              if (!confirm('Replace ALL current data with this backup?')) { input.value = ''; return; }
              DB = parsed; saveDb(); flash('Data imported'); location.reload();
            } catch (err) { flash('Import failed: ' + err.message); }
          };
          r.readAsText(f);
        });
        const btn = el('button', { class: 'btn btn-outline', onclick: () => input.click() }, '⬆ Import Data');
        return el('div', {}, btn, input);
      })(),
      el('button', {
        class: 'btn btn-ghost', style: 'color:var(--red-600);',
        onclick: () => {
          if (!confirm('Erase ALL data and restore defaults? This cannot be undone.')) return;
          localStorage.removeItem(DB_KEY); flash('Data reset'); location.reload();
        }
      }, 'Reset to defaults')
    )
  );
  page.appendChild(backupCard);

  root.appendChild(page);
}

function exportData() {
  const blob = new Blob([JSON.stringify(DB, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const date = new Date().toISOString().slice(0, 10);
  const a = el('a', { href: url, download: `hungerhub-backup-${date}.json` });
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
  flash('Backup downloaded — move it into the "data" folder');
}

/* ---------- Receipt / Print ---------- */
function printBill(orderId) {
  const o = api.getOrder(orderId);
  const s = api.getSettings();
  if (!o) { flash('Order not found'); return; }
  const mount = $('#print-mount');
  mount.innerHTML = '';
  const r = el('div', { class: 'receipt' });
  if (s.logo) r.appendChild(el('img', { src: s.logo, class: 'logo' }));
  r.append(
    el('div', { class: 'center big' }, s.cafe_name || ''),
    el('div', { class: 'center' }, s.tagline || ''),
    el('div', { class: 'center' }, s.address || ''),
    el('div', { class: 'center' }, `Phone: ${s.phone || ''}`),
    s.gst_number ? el('div', { class: 'center' }, 'GSTIN: ' + s.gst_number) : null,
    el('hr'),
    el('div', {}, `Bill: ${o.bill_no}`),
    el('div', {}, `Date: ${new Date(o.created_at).toLocaleString()}`),
    el('div', {}, `Type: ${o.order_type}    Pay: ${o.payment_method}`),
    o.customer_name ? el('div', {}, 'Customer: ' + o.customer_name) : null,
    o.customer_phone ? el('div', {}, 'Phone: ' + o.customer_phone) : null,
    el('hr')
  );
  const t = el('table');
  const hdr = el('tr', {},
    el('td', {}, 'Item'),
    el('td', { class: 'right' }, 'Qty'),
    el('td', { class: 'right' }, 'Price'),
    el('td', { class: 'right' }, 'Total')
  );
  t.appendChild(hdr);
  o.items.forEach(it => {
    t.appendChild(el('tr', {},
      el('td', {}, it.name),
      el('td', { class: 'right' }, it.qty),
      el('td', { class: 'right' }, it.price.toFixed(2)),
      el('td', { class: 'right' }, it.total.toFixed(2))
    ));
  });
  r.appendChild(t);
  r.append(
    el('hr'),
    el('div', { class: 'flex justify-between' }, el('span', {}, 'Subtotal'), el('span', {}, o.subtotal.toFixed(2))),
    el('div', { class: 'flex justify-between' }, el('span', {}, 'Discount'), el('span', {}, '-' + o.discount.toFixed(2))),
    el('div', { class: 'flex justify-between' }, el('span', {}, `GST (${o.tax_pct}%)`), el('span', {}, o.tax_amount.toFixed(2))),
    el('div', { class: 'flex justify-between big' }, el('span', {}, 'TOTAL'), el('span', {}, o.total.toFixed(2))),
    el('hr'),
    el('div', { class: 'center' }, s.footer_message || ''),
    o.status === 'cancelled' ? el('div', { class: 'center', style: 'color:red;' }, '*** CANCELLED ***') : null
  );
  mount.appendChild(r);
  setTimeout(() => { window.print(); }, 80);
}

/* ---------- Boot ---------- */
renderApp();
