const vendors = [
  { id: 23, name: 'PUP Trinas',   desc: 'Rice meals and Filipino comfort food.', hours: '7:00 AM – 5:00 PM', isOpen: true,  gcash: '09458331511', mapX: 35.5, mapY: 63.3 },
  { id: 27, name: 'Tara at Kain', desc: 'Savory silog and sisig meals.',          hours: '7:00 AM – 6:00 PM', isOpen: true,  gcash: '09458330000', mapX: 35.3, mapY: 67.6 },
  { id: 13, name: 'Burger Queen', desc: 'Burgers and fries.',                     hours: '7:00 AM – 7:00 PM', isOpen: false, gcash: '09458334132', mapX: 41.6, mapY: 67.6 }
];
const foods = [
  { id: 3, name: 'Supreme Burger', desc: 'Thick, flame-grilled beef stacked high.',     price: 150, rating: 4.2, stall: 13, stock: 0,  image: 'assets/img_supreme_burger.jpg', allergens: ['Wheat', 'Egg', 'Milk'] }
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
  o.status = status; saveState(); renderIncomingOrders();;
  if (status === 2) toast('Order ' + no + ' is ready for pickup!');
}
window.IskoEats = { addVendor, addFood, setData, setOrderStatus, vendors, foods };

const VENDOR_API = '';
function syncFromVendor() {
  if (!VENDOR_API) return;
  fetch(VENDOR_API).then(r => r.json()).then(d => { setData(d); }).catch(() => {});
}
setInterval(syncFromVendor, 20000);

const customerName = 'John Doe Silvas';
let sortMode = 'asc';
let stallFilter = null;
let currentPage = 'map';

let toastTimer;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}
function saveState() {
    try {
        localStorage.setItem(
            'iskoOrders2',
            JSON.stringify(orders)
        );
    } catch (e) {}
}
function setBg() {
  const blurred = currentPage === 'cart' || (currentPage === 'menu' && stallFilter);
  document.body.className = blurred ? 'bg-normal' : currentPage === 'orders' ? 'bg-red' : '';
}

const orders = [];

/*
try {
  const sc = JSON.parse(localStorage.getItem('iskoCart') || '{}'); if (sc && typeof sc === 'object') cart = sc;
  const so = JSON.parse(localStorage.getItem('iskoOrders2') || 'null'); if (Array.isArray(so)) { orders.length = 0; orders.push(...so); }
} catch (e) {}
*/
const $ = id => document.getElementById(id);
const food = id => foods.find(f => f.id === id);
const vendor = id => vendors.find(v => v.id === id);

function showPage(name) {
  currentPage = name;
  setBg();
  window.scrollTo(0, 0);
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  $('page-' + name).classList.remove('hidden');
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.page === name));
  if (name === 'menu' && !stallFilter) renderMenu();
if (name === 'cart') {
    renderIncomingOrders();
}

  closePopups();
}
document.querySelectorAll('.tab').forEach(t => t.onclick = () => {
  if (t.dataset.page === 'menu') stallFilter = null;
  showPage(t.dataset.page);
});

$('completeOrderCheck').onchange = () => {

    $('orderPriceBox').style.display =

        $('completeOrderCheck').checked

        ? 'block'

        : 'none';

    if(selectedOrder){

        $('orderRevenue').textContent =
            selectedOrder.total;

    }

};

$('closeOrderModal').onclick = () => {

    $('orderModal').classList.add('hidden');

};

function closePopups() {
  $('burgerMenu').classList.add('hidden');
  $('burgerIcon').classList.remove('hidden');
  $('burgerX').classList.add('hidden');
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

$('menuLogout').onclick = () => {location.reload();};
document.addEventListener('click', e => {
  if (!e.target.closest('.burger-menu,.select-menu')) closePopups();
});
document.addEventListener('contextmenu', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });
document.addEventListener('dragstart', e => e.preventDefault());
function renderMap() {
    return;
}

function renderMenu() {
  let list = foods.filter(f => !stallFilter || f.stall === stallFilter);

  list.sort((a, c) => sortMode === 'asc' ? a.price - c.price : c.price - a.price);

  $('foodList').innerHTML = list.length ? list.map(foodCard).join('') : '<div class="empty">No food found.</div>';
  setBg();
}
function foodCard(f){

return `
<div class="food-row">

    <label class="switch">
        <input type="checkbox" ${f.stock > 0 ? 'checked' : ''}>
        <span class="slider"></span>
    </label>

    <div class="food-info">
        <h4>${f.name}</h4>
        <p>${f.desc}</p>
    </div>

    <input
        type="number"
        class="price-input"
        value="${f.price}">

    <input
        type="number"
        class="stock-input"
        value="${f.stock}">

    <button class="edit-btn" onclick="editFood(${f.id})">
        Edit
    </button>

    <button class="delete-btn" onclick="deleteFood(${f.id})">
        Delete
    </button>

</div>
`;

}

function updateBar() {}




$('customerName').textContent = customerName;

function renderIncomingOrders(){

    $('incomingOrders').innerHTML =

    orders.length

    ? orders.map(order => `

        <div class="order-card ${order.status === 'Completed' ? 'completed-order' : ''}">

            <img
                src="${order.image}"
                class="order-thumb">

            <div class="order-info">

                <h3>${order.customer}</h3>

                <p>${order.food}</p>

                <p>Status: <b>${order.status}</b></p>

                ${order.status !== 'Completed'
                ? `
                <button
                    class="button"
                    onclick="openOrder(${order.id})">

                    View Order

                </button>
                `
                : ''}

            </div>

        </div>

    `).join('')

    :

    `
    <div class="no-orders">

        <img src="assets/icon_food.png">

        <p>No orders yet.</p>

    </div>
    `;

}


const editBtn = $('editStallBtn');
const closeBtn = $('closeStallBtn');
const saveBtn = $('saveStallBtn');
const stallModal = $('stallModal');

if(editBtn){

    editBtn.onclick = () => {
        stallModal.classList.remove('hidden');
    };

}

if(closeBtn){

    closeBtn.onclick = () => {
        stallModal.classList.add('hidden');
    };

}

if(saveBtn){

    saveBtn.onclick = () => {

        document.querySelector('.reminder h2').textContent =
            $('stallNameInput').value;

        document.querySelector('.reminder p').textContent =
            $('stallDescInput').value;

        document.querySelectorAll('.map-title')[1].textContent =
            'Opening Hours: ' + $('stallHoursInput').value;

        stallModal.classList.add('hidden');

    };

}

const addFoodBtn = $('addFoodBtn');
const foodModal = $('foodModal');
const closeFoodBtn = $('closeFoodBtn');
const saveFoodBtn = $('saveFoodBtn');

if(addFoodBtn){

    addFoodBtn.onclick = () => {
        foodModal.classList.remove('hidden');
    };

}

if(closeFoodBtn){

    closeFoodBtn.onclick = () => {
        foodModal.classList.add('hidden');
    };

}

if(saveFoodBtn){

    saveFoodBtn.onclick = () => {

        const newFood = {
            id: Date.now(),
            name: $('foodName').value,
            desc: $('foodDesc').value,
            price: Number($('foodPrice').value),
            stock: Number($('foodStock').value),
            rating: 0,
            stall: 13,
            image: '',
            allergens: []
        };

        foods.push(newFood);

        renderMenu();

        foodModal.classList.add('hidden');

        $('foodName').value = '';
        $('foodDesc').value = '';
        $('foodPrice').value = '';
        $('foodStock').value = '';
    };

}

function deleteFood(id){

    const index = foods.findIndex(f => f.id === id);

    if(index === -1) return;

    if(confirm('Delete this food item?')){

        foods.splice(index, 1);

        renderMenu();

    }

}


function editFood(id){

    const f = foods.find(food => food.id === id);

    if(!f) return;

    $('editFoodId').value = f.id;
    $('editFoodName').value = f.name;
    $('editFoodDesc').value = f.desc;
    $('editFoodPrice').value = f.price;
    $('editFoodStock').value = f.stock;

    $('editFoodModal').classList.remove('hidden');
}

$('saveEditFoodBtn').onclick = () => {

    const id = Number($('editFoodId').value);

    const f = foods.find(food => food.id === id);

    if(!f) return;

    f.name = $('editFoodName').value;
    f.desc = $('editFoodDesc').value;
    f.price = Number($('editFoodPrice').value);
    f.stock = Number($('editFoodStock').value);

    renderMenu();

    $('editFoodModal').classList.add('hidden');
};

let selectedOrder = null;

function openOrder(id){

    const order = orders.find(o => o.id === id);

    if(!order) return;

    selectedOrder = order;

    $('orderImage').src = order.image;

    $('receiptImage').src =
    order.receipt || '';

    $('orderCustomer').textContent =
        order.customer;

    $('orderFood').textContent =
        order.food;

    $('orderQty').textContent =
        order.qty;

    $('orderTotal').textContent =
        order.total;

    $('orderRevenue').textContent =
        order.total;

        $('orderStatusSelect').value = order.status;

$('completeSection').style.display =
    order.status === 'Ready'
        ? 'block'
        : 'none';

$('completeOrderCheck').checked =
    order.status === 'Completed';

    $('orderPriceBox').style.display =
        order.status === 'Completed'
            ? 'block'
            : 'none';

    $('orderModal').classList.remove('hidden');
}

$('completeOrderCheck').onchange = () => {

    $('orderPriceBox').style.display =

        $('completeOrderCheck').checked

        ? 'block'

        : 'none';

    if(selectedOrder){

        $('orderRevenue').textContent =
            selectedOrder.total;

    }

};

$('closeEditFoodBtn').onclick = () => {

    $('editFoodModal').classList.add('hidden');

};

$('saveOrderStatus').onclick = () => {

    if(!selectedOrder) return;

    const status =
        $('orderStatusSelect').value;

    selectedOrder.status = status;

    if(
        status === 'Ready' &&
        $('completeOrderCheck').checked
    ){
        selectedOrder.status = 'Completed';
    }

    renderIncomingOrders();

    $('orderModal').classList.add('hidden');
};


$('orderStatusSelect').onchange = function(){

    $('completeSection').style.display =
        this.value === 'Ready'
            ? 'block'
            : 'none';

};

orders.push({
    id: 1,
    customer: 'Juan Dela Cruz',
    food: 'Supreme Burger',
    qty: 2,
    total: 300,
    status: 'Pending',
    image: 'assets/img_supreme_burger.jpg',
    receipt: 'assets/sample_no_receipte.png'
});

console.log(orders);

function renderAll(){
    renderMap();
    renderMenu();
    renderIncomingOrders();
}

renderAll();