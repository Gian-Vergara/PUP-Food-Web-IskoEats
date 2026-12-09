const $ = id => document.getElementById(id);

/* ===== DATA ===== */
const MY_STALL = 13;
/* Who is logged in: 'vendor' | 'admin' | 'customer'. Only vendor/admin can see History.
   NOTE: this only hides it in the UI; real protection must be enforced by the server. */
const ROLE = 'vendor';
/* The logged-in vendor. Your login/backend should fill this in (or call IskoEats.setVendor). */
const currentVendor = { firstName: 'John', middleName: 'Doe', lastName: 'Silvas' };
const vendorFullName = () => [currentVendor.firstName, currentVendor.middleName, currentVendor.lastName].filter(Boolean).join(' ');
const canSeeHistory = ROLE === 'vendor' || ROLE === 'admin';
const changeLog = [];
const FOOD_HISTORY_STORAGE_KEY = 'iskoeats.vendor.food-history.v1';
const ALLERGENS = ['Peanuts', 'Tree nuts', 'Milk', 'Egg', 'Wheat', 'Soy', 'Fish', 'Shellfish', 'Honey', 'Mushroom', 'Corn', 'Coconut', 'Chocolate'];
function logChange(action, title, detail) {
  const time = new Date();
  changeLog.unshift({ action, title, detail, time, by: ROLE === 'admin' ? 'Admin' : vendorFullName() });
  let foodHistorySaved = true;
  if (action === 'Added' || action === 'Deleted') {
    try {
      const serializedHistory = localStorage.getItem(FOOD_HISTORY_STORAGE_KEY);
      const history = serializedHistory === null ? [] : JSON.parse(serializedHistory);
      if (!Array.isArray(history)) throw new TypeError('Saved food history must be a list.');
      history.unshift({
        id: Date.now() + '-' + Math.random().toString(36).slice(2),
        action,
        foodName: title,
        detail,
        vendorName: vendorFullName(),
        stallName: stall.name,
        createdAt: time.toISOString()
      });
      localStorage.setItem(FOOD_HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch (error) {
      console.error('Unable to save vendor food history.', error);
      toast('Food history could not be saved: ' + error.message);
      foodHistorySaved = false;
    }
  }
  if (!$('historyModal').classList.contains('hidden')) renderHistory();
  return foodHistorySaved;
}
const foods = [];   // starts empty; vendors add their own with the + button
const STEPS = ['Pending', 'Preparing', 'Ready', 'Completed'];
const orders = [];   // starts empty; new orders come from createOrder() below

/* Order code = first initial + last initial + day of month + "-" + hour (12h) + minutes
   e.g. Maria Santos, Nov 17, 5:40 PM  ->  MS17-540 */
function makeOrderCode(firstName, lastName, d) {
  const ini = ((firstName.trim()[0] || '') + (lastName.trim()[0] || '')).toUpperCase();
  const h = d.getHours() % 12 || 12;
  return ini + String(d.getDate()).padStart(2, '0') + '-' + h + String(d.getMinutes()).padStart(2, '0');
}
let orderSeq = 0;
function createOrder({ firstName, lastName, items, payment = 'Gcash', receipt = '', purchasedAt = new Date() }) {
  const d = new Date(purchasedAt);
  const order = {
    id: Date.now() + (orderSeq++),
    firstName, lastName,
    customer: firstName.trim() + ' ' + lastName.trim(),
    code: makeOrderCode(firstName, lastName, d),
    date: d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }),
    items, status: 'Pending', payment, receipt
  };
  orders.unshift(order);
  renderOrders(); renderInfo();
  return order;
}
function renderVendorName() { $('vendorName').textContent = vendorFullName(); }
function setVendor(v) { Object.assign(currentVendor, v); renderVendorName(); }
window.IskoEats = { createOrder, orders, setVendor };
const stall = { gcash: '', name: 'Burger Queen', desc: 'True Taste of Burger', hours: '7:00 AM - 7:00 PM', number: 13, verified: false };
let docs = [
  { name: 'Valid government ID of Owner', file: '' },
  { name: 'PUP stall permit / contract', file: '' },
  { name: 'Sanitary / health permit', file: '' }
];
let draftDocs = [];
let currentPage = 'map';
let pendingImage = '';
let orderFilter = 'All';


/* ===== input rules: letters, numbers, spaces and only ' @ ! ( ) " ===== */
const NOT_ALLOWED = /[^\p{L}\p{N} '@!()"]/gu;
const cleanText = s => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(NOT_ALLOWED, '');
const limited = [];
function limitInput(id, max, counterId) {
  const el = $(id);
  el.maxLength = max;
  const update = () => { $(counterId).textContent = (max - el.value.length) + ' of ' + max + ' characters left'; };
  el.addEventListener('input', () => {
    const c = cleanText(el.value).slice(0, max);
    if (c !== el.value) el.value = c;
    update();
  });
  limited.push({ el, max, update });
}
function refreshLimits() { limited.forEach(l => l.update()); }
limitInput('stallNameInput', 30, 'stallNameCount');
limitInput('stallDescInput', 39, 'stallDescCount');
limitInput('foodName', 25, 'foodNameCount');

/* ===== helpers ===== */
let toastTimer;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const orderTotal = o => o.items.reduce((s, i) => s + i.amount, 0);

if (!canSeeHistory) { const b = document.getElementById('historyBtn'); if (b) b.remove(); }
function setBg() { document.body.className = currentPage === 'cart' ? 'bg-red' : 'bg-normal'; }

/* ===== navigation ===== */
function showPage(name) {
  currentPage = name; setBg(); window.scrollTo(0, 0);
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  $('page-' + name).classList.remove('hidden');
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.page === name));
  if (name === 'map') renderInfo();
  if (name === 'menu') renderMenu();
  if (name === 'cart') renderOrders();
  closePopups();
}
document.querySelectorAll('.tab').forEach(t => t.onclick = () => showPage(t.dataset.page));

function closePopups() {
  $('burgerMenu').classList.add('hidden');
  $('burgerIcon').classList.remove('hidden');
  $('burgerX').classList.add('hidden');
}
$('burgerBtn').onclick = e => {
  e.stopPropagation();
  const open = $('burgerMenu').classList.contains('hidden');
  closePopups();
  if (open) { $('burgerMenu').classList.remove('hidden'); $('burgerIcon').classList.add('hidden'); $('burgerX').classList.remove('hidden'); }
};
$('menuLogout').onclick = () => location.reload();
document.addEventListener('click', e => { if (!e.target.closest('.burger-menu')) closePopups(); });
document.addEventListener('dragstart', e => e.preventDefault());

/* ===== opening hours pickers (every 30 min, 5:00 AM - 10:00 PM) ===== */
const TIMES = [];
for (let m = 5 * 60; m <= 22 * 60; m += 30) {   // 5:00 AM to 10:00 PM only
  const h24 = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0');
  TIMES.push((h24 % 12 || 12) + ':' + mm + ' ' + (h24 < 12 ? 'AM' : 'PM'));
}
['hoursOpen', 'hoursClose'].forEach(id => { $(id).innerHTML = TIMES.map(t => `<option>${t}</option>`).join(''); });

$('stallGcashInput').addEventListener('input', e => {
  e.target.value = e.target.value.replace(/\D/g, '').slice(0, 11);
  $('stallGcashHint').classList.remove('bad');
});

/* ===== INFO ===== */
function renderInfo() {
  $('stallNameText').textContent = stall.name;
  $('stallDescText').textContent = stall.desc;
  $('stallNumText').textContent = stall.number;
  $('stallGcashText').textContent = stall.gcash || 'Not set';
  $('stallHoursText').textContent = stall.hours;
  $('stallVerifText').textContent = stall.verified ? 'Verified' : 'Not Verified';
  const done = orders.filter(o => o.status === 'Completed');
  $('totalSales').textContent = '₱' + done.reduce((s, o) => s + orderTotal(o), 0);
  $('totalPending').textContent = orders.filter(o => o.status === 'Pending').length;
  $('totalOrders').textContent = orders.length;
  $('docList').innerHTML = docs.map(d => `<li>${esc(d.name)}</li>`).join('');
}
$('editStallBtn').onclick = () => {
  $('stallGcashInput').value = stall.gcash; $('stallGcashHint').classList.remove('bad'); $('stallGcashInput').classList.remove('invalid');
  $('stallNameInput').value = stall.name; $('stallNumInput').value = stall.number; $('stallNumInput').classList.remove('invalid'); $('stallDescInput').value = stall.desc; {
    const [o, c] = stall.hours.split(/\s*[-\u2013]\s*/);
    $('hoursOpen').value = TIMES.includes(o) ? o : '7:00 AM';
    $('hoursClose').value = TIMES.includes(c) ? c : '7:00 PM';
  }
  refreshLimits();
  $('stallModal').classList.remove('hidden');
};
$('closeStallBtn').onclick = () => $('stallModal').classList.add('hidden');
$('saveStallBtn').onclick = () => {
  const before = { ...stall };
  if (TIMES.indexOf($('hoursClose').value) <= TIMES.indexOf($('hoursOpen').value)) return toast('Closing time must be after opening time');
  const gc = $('stallGcashInput').value.trim();
  const gcOk = /^09\d{9}$/.test(gc);
  $('stallGcashInput').classList.toggle('invalid', !gcOk);
  if (!gcOk) { $('stallGcashHint').classList.add('bad'); return toast(gc ? 'GCash number must be 11 digits starting with 09' : 'GCash number is required'); }
  const nm = cleanText($('stallNameInput').value).slice(0, 30).trim();
  if (!nm) return toast('Stall name is required');
  const num = $('stallNumInput').value.trim();
  const numOk = /^\d{1,2}$/.test(num) && +num >= 1 && +num <= 31;
  $('stallNumInput').classList.toggle('invalid', !numOk);
  if (!numOk) return toast(num ? 'Stall number must be from 1 to 31' : 'Stall number is required');
  if (!$('hoursOpen').value || !$('hoursClose').value) return toast('Opening hours are required');
  stall.number = +num; stall.gcash = gc; stall.name = nm; stall.desc = cleanText($('stallDescInput').value).slice(0, 39).trim(); stall.hours = $('hoursOpen').value + ' - ' + $('hoursClose').value;
  const ch = [['name', 'Name'], ['number', 'Stall number'], ['desc', 'Description'], ['gcash', 'GCash number'], ['hours', 'Opening hours']].filter(([k]) => before[k] !== stall[k]).map(([k, l]) => `${l}: "${before[k]}" → "${stall[k]}"`);
  if (ch.length) logChange('Updated', 'Stall information', ch.join('; '));
  renderInfo(); $('stallModal').classList.add('hidden');
};
function renderDocSlots() {
  $('docsGrid').innerHTML = draftDocs.map((d, i) => `
    <div class="doc-slot">
      <label class="dropzone" for="docFile${i}">
        ${d.file ? `<img class="thumb-preview" src="${d.file}" alt="">` : `<div>
          <img src="assets/icon_upload_clean.png" class="up-icon" alt="">
          <small>Upload Document<br>Click to upload or drag and drop<br>JPG, JPEG, PNG, WEBP (MAX. 2.5 MB)</small></div>`}
      </label>
      <input type="file" id="docFile${i}" accept=".jpg,.jpeg,.png,.webp" class="hidden" onchange="pickDoc(${i}, this.files[0]); this.value=''">
      <span>${esc(d.name)}</span>
    </div>`).join('');
  document.querySelectorAll('.doc-slot .dropzone').forEach((z, i) => {
    z.ondragover = e => { e.preventDefault(); z.classList.add('drag'); };
    z.ondragleave = () => z.classList.remove('drag');
    z.ondrop = e => { e.preventDefault(); z.classList.remove('drag'); pickDoc(i, e.dataTransfer.files[0]); };
  });
}
function pickDoc(i, file) {
  if (!file) return;
  if (!/^image\/(jpe?g|png|webp)$/.test(file.type)) return toast('Use JPG, JPEG, PNG or WEBP');
  if (file.size > 2.5 * 1024 * 1024) return toast('Max file size is 2.5 MB');
  const r = new FileReader();
  r.onload = () => { draftDocs[i].file = r.result; renderDocSlots(); };
  r.readAsDataURL(file);
}
$('editDocsBtn').onclick = () => { draftDocs = docs.map(d => ({ ...d })); renderDocSlots(); $('docsModal').classList.remove('hidden'); };
$('closeDocsBtn').onclick = () => $('docsModal').classList.add('hidden');
$('saveDocsBtn').onclick = () => {
  const changed = draftDocs.filter((d, i) => d.file !== docs[i].file).map(d => d.name);
  docs = draftDocs.map(d => ({ ...d }));
  if (changed.length) logChange('Updated', 'Verification documents', 'Uploaded: ' + changed.join(', '));
  renderInfo(); $('docsModal').classList.add('hidden');
  toast('Documents saved');
};

/* ===== FOOD LIST ===== */
function renderMenu() {
  const list = foods.filter(f => f.stall === MY_STALL);
  $('foodList').innerHTML = list.length ? list.map(f => `
    <div class="food-row ${f.on ? '' : 'off'}">
      <img class="food-thumb" src="${esc(f.image)}" alt="">
      <div class="food-main">
        <div class="food-top">
          <h4>${esc(f.name)}</h4>
          <label class="switch"><input type="checkbox" ${f.on ? 'checked' : ''} onchange="toggleFood(${f.id}, this.checked)"><span class="slider"></span></label>
        </div>
        <p class="food-desc">${esc(f.desc)}</p>
        <div class="food-bottom">
          <span class="food-price">₱ ${f.price}</span>
          <button class="edit-green" onclick="editFood(${f.id})">Edit</button>
        </div>
      </div>
    </div>`).join('') : '<div class="empty">No food yet. Tap + to add one.</div>';
}
function toggleFood(id, on) { const f = foods.find(x => x.id === id); if (f) { f.on = on; logChange('Updated', f.name, on ? 'Marked as available' : 'Marked as unavailable'); renderMenu(); } }

function renderAllergens(sel) {
  const none = sel.length === 0 && sel.__none;
  $('allergenBox').innerHTML = ALLERGENS.map(a => `<label class="allergen"><input type="checkbox" value="${a}" ${sel.includes(a) ? 'checked' : ''}>${a}</label>`).join('')
    + `<label class="allergen"><input type="checkbox" value="__none" ${none ? 'checked' : ''}>None</label>`;
  const boxes = [...$('allergenBox').querySelectorAll('input')];
  boxes.forEach(b => b.onchange = () => {
    $('allergenErr').classList.add('hidden');
    if (b.value === '__none' && b.checked) boxes.forEach(x => { if (x !== b) x.checked = false; });
    else if (b.checked) boxes.find(x => x.value === '__none').checked = false;
  });
}
function readAllergens() {
  const boxes = [...$('allergenBox').querySelectorAll('input')];
  return { list: boxes.filter(b => b.checked && b.value !== '__none').map(b => b.value), none: boxes.find(b => b.value === '__none').checked };
}
function openFoodModal(f) {
  $('foodModalTitle').textContent = f ? 'Edit Food' : 'Add Food';
  $('foodId').value = f ? f.id : '';
  $('foodName').value = f ? f.name : '';
  $('foodDesc').value = f ? f.desc : '';
  $('foodPrice').value = f ? f.price : '';
  $('foodStock').value = f ? f.stock : '';
  pendingImage = f ? f.image : '';
  setThumb(pendingImage);
  const al = f ? [...f.allergens] : [];
  if (f && !al.length) al.__none = true;
  renderAllergens(al);
  $('foodHalal').checked = !!(f && f.halal);
  $('foodVegan').checked = !!(f && f.vegan);
  $('allergenErr').classList.add('hidden'); $('foodErr').classList.add('hidden');
  ['foodName','foodDesc','foodPrice','foodStock','dropzone','allergenBox'].forEach(i => $(i).classList.remove('invalid'));
  updateCount(); refreshLimits();
  $('deleteFoodBtn').classList.toggle('hidden', !f);
  $('foodModal').classList.remove('hidden');
}
function editFood(id) { const f = foods.find(x => x.id === id); if (f) openFoodModal(f); }
$('deleteFoodBtn').onclick = () => {
  const id = Number($('foodId').value);
  const i = foods.findIndex(x => x.id === id);
  if (i === -1) return;
  if (!confirm('Delete "' + foods[i].name + '"? This cannot be undone.')) return;
  const [gone] = foods.splice(i, 1);
  const foodHistorySaved =
    logChange('Deleted', gone.name, `₱${gone.price}, stock ${gone.stock}`);
  renderMenu(); $('foodModal').classList.add('hidden');
  toast(foodHistorySaved
    ? 'Food deleted'
    : 'Food deleted, but its history could not be saved.');
};
$('addFoodBtn').onclick = () => openFoodModal(null);
$('closeFoodBtn').onclick = () => $('foodModal').classList.add('hidden');

function updateCount() { $('descCount').textContent = (46 - $('foodDesc').value.length) + ' characters'; }
$('foodDesc').oninput = updateCount;

function setThumb(src) {
  const img = $('thumbPreview');
  img.onerror = () => {
    if (!img.getAttribute('src')) return;
    pendingImage = ''; img.removeAttribute('src');
    img.classList.add('hidden'); $('dropHint').classList.remove('hidden');
    toast("That image couldn't be displayed. Try another file.");
  };
  if (src) img.src = src; else img.removeAttribute('src');
  img.classList.toggle('hidden', !src);
  $('dropHint').classList.toggle('hidden', !!src);
}
function loadFile(file) {
  if (!file) return;
  if (!/^image\/(jpe?g|png|webp)$/.test(file.type)) return toast('Use JPG, JPEG, PNG or WEBP');
  if (file.size > 2.5 * 1024 * 1024) return toast('Max file size is 2.5 MB');
  const r = new FileReader();
  r.onload = () => { pendingImage = r.result; setThumb(pendingImage); $('dropzone').classList.remove('invalid'); };
  r.readAsDataURL(file);
}
$('foodImage').onchange = e => { loadFile(e.target.files[0]); e.target.value = ''; };
const dz = $('dropzone');
dz.ondragover = e => { e.preventDefault(); dz.classList.add('drag'); };
dz.ondragleave = () => dz.classList.remove('drag');
dz.ondrop = e => { e.preventDefault(); dz.classList.remove('drag'); loadFile(e.dataTransfer.files[0]); };

$('saveFoodBtn').onclick = () => {
  const name = cleanText($('foodName').value).slice(0, 25).trim();
  const al = readAllergens();
  const checks = [
    ['foodName', !!name],
    ['foodDesc', !!$('foodDesc').value.trim()],
    ['foodPrice', $('foodPrice').value !== '' && Number($('foodPrice').value) > 0],
    ['foodStock', $('foodStock').value !== '' && Number($('foodStock').value) >= 0],
  ];
  checks.forEach(([id, ok]) => $(id).classList.toggle('invalid', !ok));
  const imgOk = !!pendingImage;
  $('dropzone').classList.toggle('invalid', !imgOk);
  const alOk = al.list.length > 0 || al.none;
  $('allergenBox').classList.toggle('invalid', !alOk);
  $('allergenErr').classList.toggle('hidden', alOk);
  const allOk = checks.every(c => c[1]) && imgOk && alOk;
  $('foodErr').classList.toggle('hidden', allOk);
  if (!allOk) return;
  const data = { name, desc: $('foodDesc').value, price: Number($('foodPrice').value) || 0, stock: Number($('foodStock').value) || 0, image: pendingImage, allergens: al.list, halal: $('foodHalal').checked, vegan: $('foodVegan').checked };
  const id = Number($('foodId').value);
  if (id) {
    const f = foods.find(x => x.id === id);
    const L = { name: 'Name', desc: 'Description', price: 'Price', stock: 'Stock' };
    const ch = Object.keys(L).filter(k => f[k] !== data[k]).map(k => `${L[k]}: ${f[k]} → ${data[k]}`);
    if (f.allergens.join(',') !== data.allergens.join(',')) ch.push(`Allergens: ${f.allergens.join(', ') || 'None'} → ${data.allergens.join(', ') || 'None'}`);
    if (!!f.halal !== data.halal) ch.push(`Halal: ${f.halal ? 'Yes' : 'No'} → ${data.halal ? 'Yes' : 'No'}`);
    if (!!f.vegan !== data.vegan) ch.push(`Vegan-friendly: ${f.vegan ? 'Yes' : 'No'} → ${data.vegan ? 'Yes' : 'No'}`);
    if (f.image !== data.image) ch.push('Thumbnail changed');
    Object.assign(f, data);
    if (ch.length) logChange('Updated', data.name, ch.join('; '));
  } else {
    foods.push({ id: Date.now(), stall: MY_STALL, on: data.stock > 0, ...data });
    logChange('Added', data.name, `₱${data.price}, stock ${data.stock}, allergens: ${data.allergens.join(', ') || 'None'}, halal: ${data.halal ? 'Yes' : 'No'}, vegan-friendly: ${data.vegan ? 'Yes' : 'No'}`);
  }
  renderMenu(); $('foodModal').classList.add('hidden');
};

/* ===== ORDERS ===== */
function renderOrders() {
  const past = o => o.status === 'Completed' || o.status === 'Cancelled';
  const list = orders.filter(o => orderFilter === 'All' || (orderFilter === 'Past' ? past(o) : !past(o)));
  $('incomingOrders').innerHTML = list.length ? list.map(o => {
    const idx = STEPS.indexOf(o.status);
    const cancelled = o.status === 'Cancelled';
    const closed = cancelled || o.status === 'Completed';
    return `
    <div class="order-card ${closed ? 'faded' : ''}">
      <div class="o-cust">${esc(o.customer)}</div>
      <div class="o-code">${esc(o.code)}</div>
      <div class="o-date">${esc(o.date)}</div>
      <table class="o-table">
        <tr><th>ITEMS</th><th>QUANTITY</th><th>AMOUNT</th></tr>
        ${o.items.map(i => `<tr><td>${esc(i.name)}</td><td>${i.qty}</td><td>₱${i.amount}</td></tr>`).join('')}
      </table>
      <div class="tracker">
        ${STEPS.map((s, n) => `<div class="step ${n <= idx ? 'done' : ''} ${n === idx ? 'current' : ''}"><span class="dot"></span>${s}</div>`).join('')}
      </div>
      <div class="o-total"><span>TOTAL PRICE</span><span>₱${orderTotal(o)}</span></div>
      <div class="o-pay"><span>Mode of Payment</span><span>${esc(o.payment)}</span></div>
      <div class="o-actions">
        <button class="o-btn cancel" onclick="cancelOrder(${o.id})" ${closed ? 'disabled' : ''}>${cancelled ? 'Cancelled' : 'Cancel Order'}</button>
        <button class="o-btn receipt" onclick="checkReceipt(${o.id})">Check Receipt</button>
        <button class="o-btn update" onclick="updateStatus(${o.id})" ${closed ? 'disabled' : ''}>Update Status</button>
      </div>
    </div>`;
  }).join('') : '<div class="no-orders">No orders yet.</div>';
}
function closeFilter() { $('orderFilterMenu').classList.add('hidden'); $('orderFilterBtn').classList.remove('open'); }
$('orderFilterBtn').onclick = e => {
  e.stopPropagation();
  const open = $('orderFilterMenu').classList.toggle('hidden') === false;
  $('orderFilterBtn').classList.toggle('open', open);
};
document.querySelectorAll('#orderFilterMenu .opt').forEach(b => b.onclick = () => {
  orderFilter = b.dataset.v;
  $('orderFilterLabel').textContent = b.textContent;
  document.querySelectorAll('#orderFilterMenu .opt').forEach(x => x.classList.toggle('selected', x === b));
  closeFilter(); renderOrders();
});
document.addEventListener('click', closeFilter);
function updateStatus(id) {
  const o = orders.find(x => x.id === id); if (!o) return;
  const i = STEPS.indexOf(o.status);
  if (i >= 0 && i < STEPS.length - 1) { logChange('Updated', 'Order ' + o.code, o.status + ' → ' + STEPS[i + 1]); o.status = STEPS[i + 1]; toast('Order ' + o.code + ' is now ' + o.status); }
  renderOrders();
}
function cancelOrder(id) {
  const o = orders.find(x => x.id === id); if (!o) return;
  if (confirm('Cancel this order?')) { logChange('Updated', 'Order ' + o.code, o.status + ' → Cancelled'); o.status = 'Cancelled'; renderOrders(); }
}
function checkReceipt(id) {
  const o = orders.find(x => x.id === id); if (!o) return;
  $('receiptBody').innerHTML = o.receipt
    ? `<img class="receiptImage" src="${esc(o.receipt)}" alt="Receipt">`
    : `<div class="no-receipt"><img src="assets/icon_warning.png" alt=""><p>No Receipt Uploaded by Customer</p></div>`;
  $('receiptModal').classList.remove('hidden');
}
$('closeReceiptBtn').onclick = () => $('receiptModal').classList.add('hidden');

/* ===== HISTORY ===== */
function renderHistory() {
  if (!canSeeHistory) return;
  const fmt = d => d.toLocaleString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  $('historyList').innerHTML = changeLog.length ? changeLog.map(h => `
    <div class="hist-item">
      <div class="hist-top"><span class="hist-tag ${h.action}">${h.action}</span><span class="hist-time">${fmt(h.time)}</span></div>
      <div class="hist-title">${esc(h.title)}</div>
      <div class="hist-detail">${esc(h.detail)}</div>
      <div class="hist-by">By ${esc(h.by)}</div>
    </div>`).join('') : '<div class="empty">No changes yet.</div>';
}

if ($('historyBtn')) $('historyBtn').onclick = () => { if (!canSeeHistory) return; renderHistory(); $('historyModal').classList.remove('hidden'); };
$('closeHistoryBtn').onclick = () => $('historyModal').classList.add('hidden');

/* ===== init ===== */
renderVendorName();
setBg();
renderInfo();
renderMenu();
renderOrders();

/* ===== Send a Report (to admin) ===== */
/* ADMIN CODE HOOKS IN HERE: replace the body of this function with the call to
   the admin backend. It should throw an error if sending fails.
   For now, reports are kept in this browser under 'iskoeats_admin_inbox'. */
async function sendReportToAdmin(report) {
  const inbox = JSON.parse(localStorage.getItem('iskoeats_admin_inbox') || '[]');
  inbox.unshift(report);
  localStorage.setItem('iskoeats_admin_inbox', JSON.stringify(inbox));
}
const updateReportCount = () => { $('reportCount').textContent = $('reportMsg').value.length + '/4000'; };
$('menuReport').onclick = () => { closePopups(); $('reportModal').classList.remove('hidden'); };
$('reportClose').onclick = () => $('reportModal').classList.add('hidden');
$('reportMsg').oninput = updateReportCount;
$('reportSend').onclick = async () => {
  const message = $('reportMsg').value.trim().slice(0, 4000);
  if (!message) return toast('Please write your message first.');
  $('reportSend').disabled = true;
  try {
    await sendReportToAdmin({
      type: $('reportType').value, message,
      from: vendorFullName(), stallName: stall.name, stallNumber: stall.number,
      sentAt: new Date().toISOString()
    });
    $('reportMsg').value = '';
    updateReportCount();
    $('reportModal').classList.add('hidden');
    toast('Report sent to admin.');
  } catch (e) {
    toast('Could not send the report. Please try again.');
  }
  $('reportSend').disabled = false;
};
