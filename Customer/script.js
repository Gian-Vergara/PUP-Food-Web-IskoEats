const vendors = [
  { id: 23, name: 'PUP Trinas',   desc: 'Rice meals and Filipino comfort food.', hours: '7:00 AM – 5:00 PM', isOpen: true,  gcash: '09458331511', mapX: 35.5, mapY: 63.3 },
  { id: 27, name: 'Tara at Kain', desc: 'Savory silog and sisig meals.',          hours: '7:00 AM – 6:00 PM', isOpen: true,  gcash: '09458330000', mapX: 35.3, mapY: 67.6 },
  { id: 13, name: 'Burger Queen', desc: 'Burgers and fries.',                     hours: '7:00 AM – 7:00 PM', isOpen: false, gcash: '09458334132', mapX: 41.6, mapY: 67.6 }
];
const foods = [
  { id: 1, name: 'Liempo Sisig',   desc: 'Crispy, savory, tangy, sizzling pork belly.', price: 75,  rating: 4.8, stall: 23, stock: 40, image: 'assets/liempo_sisig.jpg',       allergens: [], diet: [] },
  { id: 2, name: 'Tofu Sisig',     desc: 'Savory, tangy, creamy sizzling tofu.',        price: 75,  rating: 4.2, stall: 27, stock: 0,  image: 'assets/img_tofu_sisig.jpg',     allergens: ['Soy'], diet: ['Vegan-friendly'] },
  { id: 3, name: 'Supreme Burger', desc: 'Thick, flame-grilled beef stacked high.',     price: 150, rating: 4.2, stall: 13, stock: 0,  image: 'assets/img_supreme_burger.jpg', allergens: ['Wheat', 'Egg', 'Milk'], diet: [] }
];

function addVendor(v) { vendors.push(v); renderAll(); }
function addFood(f)   { foods.push(f);   renderAll(); }
function setData(d) {
  if (d.vendors) { vendors.length = 0; vendors.push(...d.vendors); }
  if (d.foods)   { foods.length = 0;   foods.push(...d.foods); }
  renderAll();
syncFromVendor();
}
function setOrderStatus(no, status) {
  const o = orders.find(x => x.no === no); if (!o) return;
  o.status = status; saveState(); renderOrders();
  if (status === 2) toast('Order ' + no + ' is ready for pickup!');
}
window.IskoEats = { addVendor, addFood, setData, setOrderStatus, vendors, foods };

const VENDOR_API = '';
function syncFromVendor() {
  if (!VENDOR_API) return;
  fetch(VENDOR_API).then(r => r.json()).then(d => { setData(d); validateCart(); }).catch(() => {});
}
setInterval(syncFromVendor, 20000);

const customerName = 'John Doe Silvas';
const customerFirst = customerName.trim().split(/\s+/)[0];
const customerLast  = customerName.trim().split(/\s+/).pop();
let cart = {};
let sortMode = 'asc';
let stallFilter = null;
let paymentStep = false;
let orderFilter = 'all';
let proofs = {};
let currentPage = 'map';
/* diet on each food = the other restrictions it meets, e.g. diet: ['Halal', 'Vegan-friendly'] */
let myRestrictions = [];
try { myRestrictions = JSON.parse(localStorage.getItem('restrictions') || '[]'); } catch (e) {}
let myAllergens = [];
try { myAllergens = JSON.parse(localStorage.getItem('allergens') || '[]'); } catch (e) {}

let toastTimer;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}
function saveState() { try { localStorage.setItem('iskoCart', JSON.stringify(cart)); localStorage.setItem('iskoOrders3', JSON.stringify(orders)); } catch (e) {} }
function setBg() {
  const blurred = currentPage === 'cart' || (currentPage === 'menu' && stallFilter);
  /* red blur background on the Map and Orders pages */
  document.body.className = blurred ? 'bg-normal' : (currentPage === 'orders' || currentPage === 'map') ? 'bg-red' : '';
}

const orders = [];

try { localStorage.removeItem('iskoOrders2'); } catch (e) {}
try {
  localStorage.removeItem('iskoCart'); /* the cart starts empty every time the page opens */
  const so = JSON.parse(localStorage.getItem('iskoOrders3') || 'null'); if (Array.isArray(so)) { orders.length = 0; orders.push(...so); }
} catch (e) {}

const $ = id => document.getElementById(id);
const food = id => foods.find(f => f.id === id);
const vendor = id => vendors.find(v => v.id === id);
const peso = n => '₱' + n;
const canOrder = f => f.stock > 0 && vendor(f.stall) && vendor(f.stall).isOpen;
const cartTotal = () => Object.keys(cart).reduce((s, id) => s + food(+id).price * cart[id], 0);
const cartCount = () => Object.values(cart).reduce((a, b) => a + b, 0);

function showPage(name) {
  currentPage = name;
  setBg();
  window.scrollTo(0, 0);
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  $('page-' + name).classList.remove('hidden');
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.page === name));
  if (name === 'menu' && !stallFilter) renderMenu();
  if (name === 'cart') { paymentStep = false; renderCart(); }
  if (name === 'orders') renderOrders();
  closePopups();
  updateBar();
}
document.querySelectorAll('.tab').forEach(t => t.onclick = () => {
  if (t.dataset.page === 'menu') stallFilter = null;
  showPage(t.dataset.page);
});

function closePopups() {
  $('burgerMenu').classList.add('hidden');
  $('burgerIcon').classList.remove('hidden');
  $('burgerX').classList.add('hidden');
  $('orderFilterMenu').classList.add('hidden');
  $('sortMenu').classList.add('hidden');
}
$('burgerBtn').onclick = e => {
  e.stopPropagation();
  const open = $('burgerMenu').classList.contains('hidden');
  closePopups();
  if (open) {
    $('burgerMenu').classList.remove('hidden');
    $('burgerIcon').classList.add('hidden');
    $('burgerX').classList.remove('hidden');
  }
};
$('menuHelp').onclick = () => {
  window.open('https://mail.google.com/mail/u/0/?fs=1&to=IskoEatsPH@gmail.com&tf=cm', '_blank');
  closePopups();
};
$('menuLogout').onclick = () => { cart = {}; location.reload(); };
document.addEventListener('click', e => {
  if (!e.target.closest('.burger-menu,.select-menu')) closePopups();
});
document.addEventListener('contextmenu', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });
document.addEventListener('dragstart', e => e.preventDefault());
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closePopups(); $('allergenModal').classList.add('hidden'); $('reportModal').classList.add('hidden'); $('termsModal').classList.add('hidden'); } });
$('allergenModal').addEventListener('click', e => { if (e.target === $('allergenModal')) $('allergenModal').classList.add('hidden'); });

const allergenNames = ['Peanuts', 'Tree nuts', 'Milk', 'Egg', 'Wheat', 'Soy', 'Fish', 'Shellfish', 'Honey', 'Mushroom', 'Corn', 'Coconut', 'Chocolate'];
const restrictionNames = ['Halal', 'Vegan-friendly'];
$('menuAllergens').onclick = () => {
  $('allergenList').innerHTML = allergenNames.map(a =>
    `<label><input type="checkbox" value="${a}" ${myAllergens.includes(a) ? 'checked' : ''}> ${a}</label>`).join('');
  $('restrictionList').innerHTML = restrictionNames.map(a =>
    `<label><input type="checkbox" value="${a}" ${myRestrictions.includes(a) ? 'checked' : ''}> ${a}</label>`).join('');
  $('allergenModal').classList.remove('hidden');
  closePopups();
};
$('allergenClose').onclick = () => $('allergenModal').classList.add('hidden');
$('allergenSave').onclick = () => {
  myAllergens = [...document.querySelectorAll('#allergenList input:checked')].map(i => i.value);
  myRestrictions = [...document.querySelectorAll('#restrictionList input:checked')].map(i => i.value);
  try { localStorage.setItem('allergens', JSON.stringify(myAllergens)); localStorage.setItem('restrictions', JSON.stringify(myRestrictions)); } catch (e) {}
  $('allergenModal').classList.add('hidden');
  toast(myAllergens.length || myRestrictions.length ? 'Food restrictions saved' : 'Saved: nothing to avoid');
  renderMenu();
};

/* every pin drawn on the map image (x/y in % of the image). vendorId links a pin to a stall in `vendors`;
   pins without a vendorId are shown with their name on hover but are NOT clickable for now. */
const mapPins = [
  { x: 55.0, y: 8.5,  name: 'Stall 1' },
  { x: 71.7, y: 11.3, name: 'Stall 2' },
  { x: 43.6, y: 12.9, name: 'Stall 3' },
  { x: 33.8, y: 17.5, name: 'Stall 4' },
  { x: 24.0, y: 22.1, name: 'Stall 5' },
  { x: 21.1, y: 32.1, name: 'Stall 6' },
  { x: 21.1, y: 42.1, name: 'Stall 7' },
  { x: 21.1, y: 52.1, name: 'Stall 8' },
  { x: 35.5, y: 63.3, vendorId: 23 },
  { x: 35.3, y: 67.6, vendorId: 27 },
  { x: 41.6, y: 67.6, vendorId: 13 }
];
function renderMap() {
  const wrap = $('mapWrap');
  wrap.querySelectorAll('.hotspot').forEach(h => h.remove());
  mapPins.forEach(p => {
    const v = p.vendorId ? vendor(p.vendorId) : null;
    const h = document.createElement('div');
    h.className = 'hotspot' + (v ? '' : ' inactive');
    h.style.left = p.x + '%'; h.style.top = p.y + '%';
    h.innerHTML = `<span class="label">${(v ? v.name : p.name).toUpperCase()}</span>`;
    if (v) {
      h.onclick = () => {
        wrap.querySelectorAll('.hotspot').forEach(x => x.classList.remove('show'));
        h.classList.add('show');
        setTimeout(() => { h.classList.remove('show'); stallFilter = v.id; renderMenu(); showPage('menu'); }, 700);
      };
    }
    wrap.appendChild(h);
  });
}

/* ===== SEND REPORT (to admin) ===== */
/* Reports are posted in the background (no redirect) to the admin inbox through FormSubmit.
   First time only: FormSubmit emails ADMIN_EMAIL an activation link, the admin must click it once.
   To use your own server instead, set REPORT_API to its URL; it receives {name, type, message} as JSON. */
const ADMIN_EMAIL = 'IskoEatsPH@gmail.com';
const REPORT_API = 'https://formsubmit.co/ajax/' + ADMIN_EMAIL;
/* this is the 4000 character limit of the report message, with a live counter */
const MAX_REPORT_CHARS = 4000;
function updateReportCount() { $('reportCount').textContent = $('reportMsg').value.length + ' / ' + MAX_REPORT_CHARS; }
$('reportMsg').addEventListener('input', () => {
  if ($('reportMsg').value.length > MAX_REPORT_CHARS) $('reportMsg').value = $('reportMsg').value.slice(0, MAX_REPORT_CHARS);   /* also cuts pasted text */
  updateReportCount();
});
function openReport() { $('reportMsg').value = ''; updateReportCount(); $('reportModal').classList.remove('hidden'); closePopups(); }
$('menuReport').onclick = openReport;
$('reportModal').addEventListener('click', e => { if (e.target === $('reportModal')) $('reportModal').classList.add('hidden'); });
$('reportClose').onclick = () => $('reportModal').classList.add('hidden');
$('reportSend').onclick = () => {
  const msg = $('reportMsg').value.trim(), type = $('reportType').value;
  if (!msg) { toast('Please write your report first'); return; }
  const btn = $('reportSend');
  btn.disabled = true; btn.textContent = 'Sending...';
  fetch(REPORT_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({ name: customerName, type, message: msg, _subject: 'IskoEats Report: ' + type, _captcha: 'false', _template: 'table' })
  })
    .then(r => { if (!r.ok) throw 0; return r.json(); })
    .then(() => { $('reportModal').classList.add('hidden'); toast('Report sent to the admin'); })
    .catch(() => toast('Could not send the report. Please try again.'))
    .finally(() => { btn.disabled = false; btn.textContent = 'Send'; });
};

/* search + sort (by price) */
$('menuSearch').oninput = renderMenu;
$('sortBtn').onclick = e => { e.stopPropagation(); $('sortMenu').classList.toggle('hidden'); };
$('sortMenu').querySelectorAll('button').forEach(btn => btn.onclick = () => {
  sortMode = btn.dataset.s;
  $('sortMenu').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === btn));
  $('sortMenu').classList.add('hidden');
  renderMenu();
});

function renderMenu() {
  const b = $('stallBanner'), v = vendor(stallFilter);
  b.classList.toggle('hidden', !v);
  $('menuTitle').classList.toggle('hidden', !!v);
  if (v) b.innerHTML = `<span class="badge ${v.isOpen ? 'open' : 'closed'}">${v.isOpen ? 'Open' : 'Closed'}</span>
    <h2>${v.name.toUpperCase()}</h2><p>${v.desc}<br>Open: ${v.hours}</p>`;

  let list = foods.filter(f => !stallFilter || f.stall === stallFilter);
  const q = $('menuSearch').value.trim().toLowerCase();
  if (q) list = list.filter(f => (f.name + ' ' + f.desc + ' ' + ((vendor(f.stall) || {}).name || '')).toLowerCase().includes(q));

  /* 'avail' = foods you can order now come first (then the unavailable ones), cheapest first inside each group */
  list.sort((a, c) => sortMode === 'avail' ? (Number(!!canOrder(c)) - Number(!!canOrder(a))) || (a.price - c.price)
    : sortMode === 'asc' ? a.price - c.price : c.price - a.price);

  $('foodList').innerHTML = list.length ? list.map(foodCard).join('') : '<div class="empty">No food found.</div>';
  setBg();
}
function foodCard(f) {
  const v = vendor(f.stall) || { name: '', isOpen: false };
  const ok = canOrder(f);
  const bad = f.allergens.filter(a => myAllergens.includes(a));
  const unmet = myRestrictions.filter(r => !(f.diet || []).includes(r));
  return `<div class="card ${ok ? '' : 'unavailable'}">
    <div class="pic"><img class="food" src="${f.image}" alt="">
      </div>
    <div class="info">
      <div class="top-row"><h4>${f.name}</h4>
        <span class="badges"><span class="badge ${v.isOpen ? 'open' : 'closed'}">${v.isOpen ? 'Open' : 'Closed'}</span>
        <span class="badge ${f.stock > 0 ? 'left' : 'out'}">${f.stock} Left</span></span></div>
      <p class="desc">${f.desc}</p>
      <p class="stall">Stall: ${f.stall} | ${v.name}</p>
      ${bad.length || unmet.length ? `<div class="caution"><img src="assets/icon_warning.png" alt=""><span>${[bad.length ? 'Contains ' + bad.join(', ') : '', unmet.length ? 'Not ' + unmet.join(', ') : ''].filter(Boolean).join(' · ')}</span></div>` : ''}
      <div class="bottom-row"><span class="price">${peso(f.price)}</span>
        ${cart[f.id] ? `<span class="incart">In cart: ${cart[f.id]}</span>` : ''}
        <!-- ICON_ADDTOCART button: disabled when sold out, closed, or the cart already holds all the stock -->
        <button class="add-btn" onclick="addToCart(${f.id})" ${ok && (cart[f.id] || 0) < f.stock ? '' : 'disabled'}>
          <img src="assets/icon_addtocart.png" alt=""></button></div>
    </div></div>`;
}

function addToCart(id) {
  const f = food(id);
  if (canOrder(f) && (cart[id] || 0) < f.stock) { cart[id] = (cart[id] || 0) + 1; toast('Added ' + f.name); }
  else toast('Only ' + f.stock + ' available');
  saveState(); renderMenu(); updateBar();
}
function changeQty(id, d) {
  const f = food(id), n = (cart[id] || 0) + d;
  if (n > f.stock) { toast('Only ' + f.stock + ' available'); return; }
  if (n <= 0) delete cart[id]; else cart[id] = n;
  saveState(); renderCart(); updateBar();
}
function updateBar() {
  const n = cartCount();
  const onMenu = !$('page-menu').classList.contains('hidden');
  $('checkoutBar').classList.toggle('hidden', !(n > 0 && onMenu));
  document.documentElement.classList.toggle('has-bar', n > 0 && onMenu);
  $('cartCount').textContent = n;
  $('tabBadge').textContent = n; $('tabBadge').classList.toggle('hidden', n === 0);
  $('barItems').textContent = n + ' items';
  $('barTotal').textContent = peso(cartTotal());
}
$('checkoutBtn').onclick = () => showPage('cart');

function makeOrderNo(d) {
  const hour12 = d.getHours() % 12 || 12;
  const hhmm = String(hour12) + String(d.getMinutes()).padStart(2, '0');
  return (customerFirst[0] + customerLast[0]).toUpperCase() + d.getDate() + '-' + hhmm;
}

function renderCart() {
  const ids = Object.keys(cart).map(Number);
  if (!ids.length) { $('cartArea').innerHTML = '<div class="empty">Your cart is empty.<br><button class="btn" onclick="stallFilter=null;showPage(\'menu\')">Browse the menu</button></div>'; return; }
  paymentStep ? renderPayment(ids) : renderSummary(ids);
}
/* the DATE of the order can be changed (e.g. order for tomorrow); past dates are not allowed.
   Pick-up times are only from 8:00 AM to 7:00 PM, every 30 minutes. */
const p2 = n => String(n).padStart(2, '0');
function dateStr(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
const TIME_SLOTS = (() => { const a = []; for (let h = 8; h <= 19; h++) { a.push(p2(h) + ':00'); if (h < 19) a.push(p2(h) + ':30'); } return a; })();
function slotsFor(day) {
  const now = new Date();
  if (day !== dateStr(now)) return TIME_SLOTS;
  const cur = p2(now.getHours()) + ':' + p2(now.getMinutes());
  return TIME_SLOTS.filter(t => t >= cur);
}
function fmtSlot(t) { const h = +t.slice(0, 2); return (h % 12 || 12) + ':' + t.slice(3) + ' ' + (h < 12 ? 'AM' : 'PM'); }
function fmtDate(v) {
  return new Date(v).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}
/* makes sure orderDate / orderTime are valid (not in the past, inside 8 AM - 7 PM) */
function fixOrderDate() {
  const now = new Date(); let day = window.orderDate;
  if (!day || day < dateStr(now)) day = dateStr(now);
  if (!slotsFor(day).length) { const t = new Date(now); t.setDate(t.getDate() + 1); day = dateStr(t); }  /* stalls closed for today: use tomorrow */
  window.orderDate = day;
  const slots = slotsFor(day);
  if (!slots.includes(window.orderTime)) window.orderTime = slots[0];
}
function timeOptionsHtml() {
  return slotsFor(window.orderDate).map(t => `<option value="${t}" ${t === window.orderTime ? 'selected' : ''}>${fmtSlot(t)}</option>`).join('');
}
function setOrderDate(v) {
  const before = v;
  window.orderDate = v;
  fixOrderDate();
  if (window.orderDate !== before) toast('Pick a date from today onwards. Pick-up is 8:00 AM to 7:00 PM.');
  $('orderDate').value = window.orderDate;
  $('orderTime').innerHTML = timeOptionsHtml();
}
function setOrderTime(v) { window.orderTime = v; }
function renderSummary(ids) {
  const now = new Date();
  window.orderNo = makeOrderNo(now);
  fixOrderDate();
  const minDate = dateStr(now);
  $('cartArea').innerHTML = `<div class="paper"><h2>Order Summary</h2><p class="sub">ISKOEATS PRE-ORDER</p><hr>
    <div class="row"><span>ORDER NO.</span><span>${window.orderNo}</span></div>
    <div class="row date-row"><span>DATE</span><span class="date-pick"><input type="date" id="orderDate" class="date-input" value="${window.orderDate}" min="${minDate}" onchange="setOrderDate(this.value)"><select id="orderTime" class="date-input" onchange="setOrderTime(this.value)">${timeOptionsHtml()}</select></span></div>
    <div class="row"><span>CUSTOMER NAME</span><span>${customerName}</span></div><hr>
    <table class="t"><tr><th>ITEMS</th><th>STALL</th><th class="c">QUANTITY</th><th class="r">AMOUNT</th></tr>
    ${ids.map(id => { const f = food(id);
      return `<tr><td>${f.name}</td><td>${f.stall} ${vendor(f.stall).name}</td>
      <td class="c"><span class="qty"><button onclick="changeQty(${id},-1)">-</button><span>${cart[id]}</span>
      <!-- the + button is disabled when the quantity reached the available stock -->
      <button onclick="changeQty(${id},1)" ${cart[id] >= f.stock ? 'disabled' : ''}>+</button></span></td>
      <td class="r">${peso(f.price * cart[id])}</td></tr>`; }).join('')}</table><hr>
    <div class="row"><span>Total Item</span><span>${cartCount()}</span></div><hr>
    <div class="row total"><span>TOTAL PRICE</span><span>${peso(cartTotal())}</span></div><hr>
    <div class="row"><span>Mode of Payment</span><span>Gcash</span></div>
    <button class="btn right" onclick="startPayment()">Place Order</button></div>`;
}
function validateCart() {
  let changed = false;
  Object.keys(cart).forEach(id => {
    const f = food(+id);
    if (!f || !canOrder(f)) { delete cart[id]; changed = true; }
    else if (cart[id] > f.stock) { cart[id] = f.stock; changed = true; }
  });
  if (changed) { toast('Your cart was updated because some items changed.'); saveState(); updateBar(); }
  return Object.keys(cart).length > 0;
}
function startPayment() {
  if (!validateCart()) { renderCart(); return; }
  paymentStep = true; proofs = {}; renderCart();
}
function renderPayment(ids) {
  const byStall = {};
  ids.forEach(id => { const f = food(id); byStall[f.stall] = (byStall[f.stall] || 0) + f.price * cart[id]; });
  const stalls = Object.keys(byStall).map(Number);
  $('cartArea').innerHTML = `<div class="paper"><h2>E-Payment</h2><hr>
    <table class="t"><tr><th>STALL</th><th>GCASH NUMBER</th><th class="r">AMOUNT</th></tr>
    ${stalls.map(s => `<tr><td>${s} ${vendor(s).name}</td><td>${vendor(s).gcash}</td><td class="r">${peso(byStall[s])}</td></tr>`).join('')}</table><hr>
    <div class="row total"><span>TOTAL PRICE</span><span>${peso(cartTotal())}</span></div><hr>
    <b>UPLOAD SCREENSHOT</b><p style="font-size:13px">Send each amount to the number above, then attach your proof of payment (max 3 MB).</p>
    ${stalls.map(s => `<div class="upload-row"><div><b>${s} ${vendor(s).name}</b><br>${proofs[s] ? `<img class="thumb" src="${proofs[s].url}" alt="">${proofs[s].name.slice(0, 18)}` : 'Required'}</div>
      <!-- this is the ICON_UPLOAD button (a hidden file input sits on top of it) -->
      <label class="upload-btn ${proofs[s] ? 'done' : ''}"><img src="assets/icon_upload.png" alt="">
      <input type="file" accept="image/*" onchange="setProof(${s},this)"></label></div>`).join('')}
    <!-- the full payment terms open in a pop-up (see termsModal in index.html) -->
    <p class="terms-note">Before completing your order, please read the <button type="button" class="link-btn" onclick="openTerms()">Payment Terms and Reminders</button>. They explain how payments, verification and pickup work, and what happens to orders we can't verify.</p>
    <label class="terms"><input type="checkbox" id="agree" onchange="checkComplete()"> <span>I confirm that I have read, understood, and agreed to the terms and conditions of the Payment Terms and Reminders.</span></label>
    <button id="completeBtn" class="btn right" onclick="completeOrder()" disabled>Complete</button></div>`;
  window.needStalls = stalls;
}
function openTerms() { $('termsModal').classList.remove('hidden'); }
$('termsClose').onclick = () => $('termsModal').classList.add('hidden');
$('termsModal').addEventListener('click', e => { if (e.target === $('termsModal')) $('termsModal').classList.add('hidden'); });
const MAX_UPLOAD_MB = 3;   /* biggest screenshot size allowed (change this number to change the limit) */
function setProof(stall, input) {
  const file = input.files[0];
  /* this is the upload size limit: anything over 3 MB is rejected */
  if (file && file.size > MAX_UPLOAD_MB * 1024 * 1024) { input.value = ''; toast('Picture is too big (max ' + MAX_UPLOAD_MB + ' MB)'); return; }
  if (file) proofs[stall] = { name: file.name, url: URL.createObjectURL(file) };
  renderPayment(Object.keys(cart).map(Number));
}
function checkComplete() {
  const ok = window.needStalls.every(s => proofs[s]) && $('agree').checked;
  $('completeBtn').disabled = !ok;
}
function completeOrder() {
  if (!validateCart()) { paymentStep = false; renderCart(); return; }
  const items = Object.keys(cart).map(id => ({ foodId: +id, qty: cart[id] }));
  items.forEach(i => { food(i.foodId).stock -= i.qty; });
  orders.unshift({ no: window.orderNo, date: fmtDate(window.orderDate ? window.orderDate + 'T' + window.orderTime : new Date()), status: 0, items });
  cart = {}; window.orderNo = null; window.orderDate = null; window.orderTime = null; paymentStep = false;
  saveState(); toast('Order placed! The stall will verify your payment.');
  showPage('orders');
}
const _rp = renderPayment; renderPayment = function (ids) { _rp(ids); checkComplete(); };

function renderOrders() {
  const list = orders.filter(o => orderFilter === 'all' || (orderFilter === 'active' ? o.status < 3 : o.status === 3));
  const steps = ['Pending', 'Preparing', 'Ready', 'Completed'];
  $('orderList').innerHTML = list.length ? list.map(o => {
    const total = o.items.reduce((s, i) => s + food(i.foodId).price * i.qty, 0);
    return `<div class="order ${o.status === 3 ? 'past' : ''}"><h3>${o.no}</h3><div class="date">${o.date}</div>
      <table class="t"><tr><th>ITEMS</th><th>STALL</th><th class="c">QUANTITY</th><th class="r">AMOUNT</th></tr>
      ${o.items.map(i => { const f = food(i.foodId);
        return `<tr><td>${f.name}</td><td>${f.stall} ${vendor(f.stall).name}</td><td class="c">${i.qty}</td><td class="r">${peso(f.price * i.qty)}</td></tr>`; }).join('')}</table>
      <!-- progress tracker: the red line stops at the current status -->
      <div class="track"><div class="fill" style="width:${o.status * 25}%"></div>
      ${steps.map((s, n) => `<div class="step ${n <= o.status ? 'on' : ''}"><i></i>${s}</div>`).join('')}</div><hr style="border:0;border-top:1px solid #aaa">
      <div class="row total"><span>TOTAL PRICE</span><span>${peso(total)}</span></div><hr style="border:0;border-top:1px solid #aaa">
      <div class="row"><span>Mode of Payment</span><span>Gcash</span></div>
      ${o.status === 2 ? `<button class="btn right" onclick="receiveOrder('${o.no}')">Order Received</button>` : ''}</div>`;
  }).join('') : '<div class="empty">No orders here yet.</div>';
}
function receiveOrder(no) { orders.find(o => o.no === no).status = 3; saveState(); toast('Enjoy your meal!'); renderOrders(); }

$('orderFilterBtn').onclick = e => { e.stopPropagation(); $('orderFilterMenu').classList.toggle('hidden'); };
$('orderFilterMenu').querySelectorAll('button').forEach(btn => btn.onclick = () => {
  orderFilter = btn.dataset.f;
  $('orderFilterLabel').textContent = btn.textContent;
  $('orderFilterMenu').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === btn));
  $('orderFilterMenu').classList.add('hidden');
  renderOrders();
});

function renderAll() { renderMap(); renderMenu(); renderCart(); renderOrders(); updateBar(); }
$('customerName').textContent = customerName;
renderAll();
