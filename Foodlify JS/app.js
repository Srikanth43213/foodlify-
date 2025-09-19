//food items list
const foodItems = [
  { name: "Masala Dosa", hotel: "Udupi Sagar", price: 120 },
  { name: "Idli Sambar", hotel: "Anand Bhavan", price: 80 },
  { name: "Medu Vada", hotel: "Saravana Bhavan", price: 90 },
  { name: "Pongal", hotel: "Mylari Tiffins", price: 100 },
  { name: "Upma", hotel: "Ratna Cafe", price: 70 },
  { name: "Appam with Stew", hotel: "Malabar Palace", price: 150 },
  { name: "Pesarattu", hotel: "Andhra Spice", price: 110 },
  { name: "Rava Kesari", hotel: "Komala Vilas", price: 85 },
  { name: "Bisi Bele Bath", hotel: "MTR", price: 130 },
  { name: "Curd Rice", hotel: "A2B Adyar Ananda Bhavan", price: 90 },
  { name: "Kuzhi Paniyaram", hotel: "Dakshin Delights", price: 95 },
  { name: "Chettinad Chicken Curry", hotel: "Anjappar", price: 220 },
  { name: "Fish Curry Meals", hotel: "Malabar Mess", price: 250 },
  { name: "Vegetable Kurma with Parotta", hotel: "Hotel Junior Kuppanna", price: 180 },
  { name: "Tamarind Rice (Puliyodarai)", hotel: "Sri Krishna Sweets", price: 100 },
  { name: "Lemon Rice", hotel: "Grand Sweets", price: 95 },
  { name: "Vegetable Uthappam", hotel: "Murugan Idli Shop", price: 140 },
  { name: "Onion Rava Dosa", hotel: "Woodlands", price: 150 },
  { name: "Set Dosa", hotel: "CTR Bangalore", price: 120 },
  { name: "Neer Dosa", hotel: "Mangalore Pearl", price: 130 },
  { name: "Ragi Mudde with Sambar", hotel: "Karnataka Bhavan", price: 160 },
  { name: "Kothu Parotta", hotel: "Dindigul Thalappakatti", price: 200 },
  { name: "Chicken 65", hotel: "Buhari Hotel", price: 220 },
  { name: "Mutton Sukka", hotel: "Chettinad Mess", price: 280 },
  { name: "Hyderabadi Biryani", hotel: "Paradise Biryani", price: 300 }
];

const searchInput = document.getElementById('searchInput');
const suggestionsEl = document.getElementById('suggestions');
const restaurantsEl = document.getElementById('restaurants');

const ratingFilter = document.getElementById('ratingFilter');
const sortBySelect = document.getElementById('sortBy');
const clearFiltersBtn = document.getElementById('clearFilters');

const cartBtn = document.getElementById('cartBtn');
const cartPanel = document.getElementById('cartPanel');
const cartListEl = document.getElementById('cartList');
const subtotalEl = document.getElementById('subtotal');
const deliveryEl = document.getElementById('delivery');
const totalEl = document.getElementById('total');
const cartCountEl = document.getElementById('cartCount');
const closeCartBtn = document.getElementById('closeCart');

const checkoutBtn = document.getElementById('checkoutBtn');
const checkoutModal = document.getElementById('checkoutModal');
const checkoutForm = document.getElementById('checkoutForm');
const orderPreviewEl = document.getElementById('orderPreview');
const cancelCheckout = document.getElementById('cancelCheckout');

const DELIVERY_FEE = 30;

let restaurants = [];
let visibleRestaurants = [];
let cart = loadCart();

function unsplashFor(query, w = 400, h = 200) {
  return `https://source.unsplash.com/${w}x${h}/?${encodeURIComponent(query + ' south indian food')}`;
}

function slugify(text) {
  return String(text).toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

function buildRestaurantsFromItems(items) {
  const map = new Map();
  for (const it of items) {
    const hotel = it.hotel || 'Unknown';
    if (!map.has(hotel)) {
      map.set(hotel, {
        name: hotel,
        rating: Math.round((3.8 + Math.random() * 1.4) * 10) / 10,
        costForTwo: Math.round((80 + Math.random() * 300) / 10) * 10,
        dishes: []
      });
    }
    const dish = {
      id: slugify(it.name + '-' + it.hotel),
      name: it.name,
      price: it.price,
      image: unsplashFor(it.name, 400, 200)
    };
    map.get(hotel).dishes.push(dish);
  }
  return Array.from(map.values());
}

(function init() {
  restaurants = buildRestaurantsFromItems(foodItems);
  visibleRestaurants = restaurants.slice();
  renderRestaurants(visibleRestaurants);
  renderCart();

  const debounced = debounce(onSearchInput, 220);
  searchInput.addEventListener('input', debounced);
  searchInput.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      applyFiltersAndSearch();
      hideSuggestions();
    }
  });

  document.addEventListener('click', (ev) => {
    const wrap = document.querySelector('.search-wrap');
    if (wrap && !wrap.contains(ev.target)) hideSuggestions();
  });

  if (ratingFilter) ratingFilter.addEventListener('change', applyFiltersAndSearch);
  if (sortBySelect) sortBySelect.addEventListener('change', applyFiltersAndSearch);
  if (clearFiltersBtn) clearFiltersBtn.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    if (ratingFilter) ratingFilter.value = '0';
    if (sortBySelect) sortBySelect.value = 'popular';
    applyFiltersAndSearch();
    hideSuggestions();
  });

  if (cartBtn) cartBtn.addEventListener('click', () => toggleCart(true));
  if (closeCartBtn) closeCartBtn.addEventListener('click', () => toggleCart(false));
  if (checkoutBtn) checkoutBtn.addEventListener('click', openCheckout);
  if (cancelCheckout) cancelCheckout.addEventListener('click', closeCheckout);
  if (checkoutForm) checkoutForm.addEventListener('submit', (e) => {
    e.preventDefault();
    placeOrder();
  });
})();

function onSearchInput() {
  const q = (searchInput.value || '').trim().toLowerCase();
  if (!q) {
    visibleRestaurants = restaurants.slice();
    renderRestaurants(visibleRestaurants);
    hideSuggestions();
    return;
  }
  const matches = findMatches(q, 10);
  renderSuggestions(matches);
  applyFiltersAndSearch();
}

function findMatches(query, limit = 8) {
  const out = [];
  const q = query.toLowerCase();
  for (const r of restaurants) {
    for (const d of r.dishes) {
      if (d.name.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)) {
        out.push({ type: 'dish', dish: d, restaurant: r });
        if (out.length >= limit) return out;
      }
    }
    if (r.name.toLowerCase().includes(q) && out.length < limit) {
      out.push({ type: 'hotel', restaurant: r });
      if (out.length >= limit) return out;
    }
  }
  return out;
}

function renderSuggestions(items) {
  suggestionsEl.innerHTML = '';
  if (!items.length) {
    suggestionsEl.innerHTML = `<div class="suggestion-item"><div class="meta"><b>No results</b><small>Try another keyword</small></div></div>`;
    suggestionsEl.setAttribute('aria-hidden', 'false');
    return;
  }

  const frag = document.createDocumentFragment();
  for (const it of items) {
    const row = document.createElement('div');
    row.className = 'suggestion-item';

    const thumb = document.createElement('img');
    thumb.width = 56;
    thumb.height = 40;
    thumb.style.objectFit = 'cover';
    thumb.style.borderRadius = '6px';
    thumb.alt = it.type === 'dish' ? it.dish.name : it.restaurant.name;

    thumb.src = it.type === 'dish' ? it.dish.image : (it.restaurant.dishes[0] && it.restaurant.dishes[0].image) || unsplashFor(it.restaurant.name, 160, 100);

    row.appendChild(thumb);

    const meta = document.createElement('div');
    meta.className = 'meta';
    const title = document.createElement('b');
    title.textContent = it.type === 'dish' ? it.dish.name : it.restaurant.name;
    const small = document.createElement('small');
    small.textContent = it.type === 'dish' ? `From ${it.restaurant.name} · ₹${it.dish.price}` : `${it.restaurant.dishes.length} items · ₹${it.restaurant.costForTwo} for two`;
    small.style.color = '#666';
    meta.appendChild(title);
    meta.appendChild(small);
    row.appendChild(meta);

    row.addEventListener('click', () => {
      if (it.type === 'dish') {
        searchInput.value = it.dish.name;
        applyFiltersAndSearch();
        hideSuggestions();
        scrollToRestaurant(it.restaurant.name);
      } else {
        searchInput.value = it.restaurant.name;
        applyFiltersAndSearch();
        hideSuggestions();
        scrollToRestaurant(it.restaurant.name);
      }
    });

    frag.appendChild(row);
  }

  suggestionsEl.appendChild(frag);
  suggestionsEl.setAttribute('aria-hidden', 'false');
}

function hideSuggestions() {
  suggestionsEl.setAttribute('aria-hidden', 'true');
  suggestionsEl.innerHTML = '';
}

function applyFiltersAndSearch() {
  const q = (searchInput.value || '').trim().toLowerCase();
  const minRating = ratingFilter ? parseFloat(ratingFilter.value) || 0 : 0;
  const sortBy = sortBySelect ? sortBySelect.value : 'popular';

  let results = restaurants.filter(r => r.rating >= minRating);

  if (q) {
    results = results.map(r => {
      const matchingDishes = r.dishes.filter(d => d.name.toLowerCase().includes(q) || r.name.toLowerCase().includes(q));
      if (r.name.toLowerCase().includes(q) && matchingDishes.length === 0) {
        return { ...r, dishes: r.dishes.slice() };
      }
      return matchingDishes.length ? { ...r, dishes: matchingDishes } : null;
    }).filter(Boolean);
  }

  if (sortBy === 'rating') results.sort((a, b) => b.rating - a.rating);
  else if (sortBy === 'cost_asc') results.sort((a, b) => a.costForTwo - b.costForTwo);
  else if (sortBy === 'cost_desc') results.sort((a, b) => b.costForTwo - a.costForTwo);

  visibleRestaurants = results;
  renderRestaurants(visibleRestaurants);
}

function scrollToRestaurant(hotelName) {
  const sel = `.card[data-hotel="${cssEscape(hotelName)}"]`;
  const el = restaurantsEl.querySelector(sel);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function cssEscape(str) {
  return String(str).replace(/"/g, '\\"').replace(/\s/g, '-').toLowerCase();
}

function renderRestaurants(list) {
  restaurantsEl.innerHTML = '';
  if (!list.length) {
    restaurantsEl.innerHTML = '<p>No restaurants or dishes found.</p>';
    return;
  }

  const frag = document.createDocumentFragment();

  for (const r of list) {
    const card = document.createElement('div');
    card.className = 'card';
    card.setAttribute('data-hotel', cssEscape(r.name));

    const hero = document.createElement('div');
    hero.className = 'hero';
    const img = document.createElement('img');
    img.alt = `${r.name} image`;
    img.loading = 'lazy';

    img.src = (r.dishes[0] && r.dishes[0].image) || unsplashFor(r.name, 400, 200);

    hero.appendChild(img);

    const overlay = document.createElement('div');
    overlay.className = 'overlay';
    overlay.textContent = `${r.rating} ★ · ₹${r.costForTwo} for two`;
    hero.appendChild(overlay);

    const body = document.createElement('div');
    body.className = 'body';

    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.innerHTML = `<strong>${escapeHtml(r.name)}</strong><div class="muted">${escapeHtml(r.dishes.map(d => d.name).slice(0,3).join(', '))}</div>`;

    const dishesContainer = document.createElement('div');
    dishesContainer.className = 'dishes';

    for (const d of r.dishes) {
      const drow = document.createElement('div');
      drow.className = 'dish';

      const left = document.createElement('div');
      left.className = 'left';
      const title = document.createElement('b');
      title.textContent = d.name;
      const price = document.createElement('small');
      price.className = 'muted';
      price.textContent = `₹${d.price}`;
      left.appendChild(title);
      left.appendChild(price);

      const right = document.createElement('div');
      const addBtn = document.createElement('button');
      addBtn.className = 'addBtn';
      addBtn.textContent = 'Add';
      addBtn.setAttribute('data-did', d.id);
      addBtn.setAttribute('data-hotel', r.name);

      addBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        addToCartFromIds(r.name, d.id);
      });

      drow.addEventListener('click', () => {
        addToCartFromIds(r.name, d.id);
      });

      right.appendChild(addBtn);
      drow.appendChild(left);
      drow.appendChild(right);
      dishesContainer.appendChild(drow);
    }

    body.appendChild(meta);
    body.appendChild(dishesContainer);

    card.appendChild(hero);
    card.appendChild(body);
    frag.appendChild(card);
  }

  restaurantsEl.appendChild(frag);
}

restaurants = buildRestaurantsFromItems(foodItems);
visibleRestaurants = restaurants.slice();

renderRestaurants(visibleRestaurants);
renderCart();
function addToCartFromIds(hotelName, dishId) {
  const rest = restaurants.find(r => r.name === hotelName);
  if (!rest) return;
  const dish = rest.dishes.find(d => d.id === dishId);
  if (!dish) return;
  const existing = cart.find(it => it.dishId === dishId);
  if (existing) existing.qty += 1;
  else cart.push({ dishId: dishId, name: dish.name, price: dish.price, qty: 1, hotel: hotelName });
  saveCart();
  renderCart();
  toggleCart(true);
  setTimeout(() => toggleCart(false), 1200);
}

function renderCart() {
  cartListEl.innerHTML = '';
  if (!cart.length) {
    cartListEl.innerHTML = '<p>Your cart is empty.</p>';
    updateCartSummary();
    return;
  }
  const frag = document.createDocumentFragment();
  for (const item of cart) {
    const node = document.createElement('div');
    node.className = 'cart-item';
    node.innerHTML = `
      <div>
        <strong>${escapeHtml(item.name)}</strong>
        <div class="muted">₹${item.price} × <input type="number" min="1" value="${item.qty}" data-did="${item.dishId}" class="qtyInput" /></div>
      </div>
      <div>
        <div>₹${item.price * item.qty}</div>
        <div><button data-did="${item.dishId}" class="removeBtn">Remove</button></div>
      </div>`;
    frag.appendChild(node);
  }
  cartListEl.appendChild(frag);

  cartListEl.querySelectorAll('.qtyInput').forEach(inp => {
    inp.addEventListener('change', function () {
      const did = this.dataset.did;
      const val = Math.max(1, parseInt(this.value) || 1);
      setQty(did, val);
    });
  });

  cartListEl.querySelectorAll('.removeBtn').forEach(btn => {
    btn.addEventListener('click', () => {
      const did = btn.dataset.did;
      removeFromCart(did);
    });
  });

  updateCartSummary();
}

function setQty(dishId, qty) {
  const it = cart.find(c => c.dishId === dishId);
  if (!it) return;
  it.qty = qty;
  if (it.qty <= 0) removeFromCart(dishId);
  saveCart();
  renderCart();
}

function removeFromCart(dishId) {
  cart = cart.filter(c => c.dishId !== dishId);
  saveCart();
  renderCart();
}

function updateCartSummary() {
  const subtotal = cart.reduce((s, it) => s + it.price * it.qty, 0);
  const delivery = cart.length ? DELIVERY_FEE : 0;
  const total = subtotal + delivery;
  if (subtotalEl) subtotalEl.textContent = subtotal;
  if (deliveryEl) deliveryEl.textContent = delivery;
  if (totalEl) totalEl.textContent = total;
  if (cartCountEl) cartCountEl.textContent = cart.reduce((s, it) => s + it.qty, 0);
}

function saveCart() {
  try { localStorage.setItem('fd_cart_v1', JSON.stringify(cart)); } catch (e) { /* ignore */ }
}

function loadCart() {
  try { return JSON.parse(localStorage.getItem('fd_cart_v1')) || []; } catch (e) { return []; }
}

function toggleCart(show) {
  if (!cartPanel) return;
  cartPanel.setAttribute('aria-hidden', show ? 'false' : 'true');
}

function openCheckout() {
  if (!cart.length) { alert('Your cart is empty.'); return; }
  orderPreviewEl.innerHTML = '';
  for (const it of cart) {
    const div = document.createElement('div');
    div.textContent = `${it.name} × ${it.qty} — ₹${it.qty * it.price}`;
    orderPreviewEl.appendChild(div);
  }
  checkoutModal.setAttribute('aria-hidden', 'false');
}

function closeCheckout() {
  checkoutModal.setAttribute('aria-hidden', 'true');
}

function placeOrder() {
  const form = new FormData(checkoutForm);
  const order = {
    id: 'order_' + Date.now(),
    name: form.get('name'),
    phone: form.get('phone'),
    address: form.get('address'),
    items: cart.slice(),
    subtotal: cart.reduce((s, it) => s + it.price * it.qty, 0),
    delivery: cart.length ? DELIVERY_FEE : 0,
    total: cart.reduce((s, it) => s + it.price * it.qty, 0) + (cart.length ? DELIVERY_FEE : 0),
    placedAt: new Date().toISOString()
  };
  console.log('Order placed', order);
  cart = [];
  saveCart();
  renderCart();
  checkoutForm.reset();
  closeCheckout();
  toggleCart(false);
  alert('Order placed! ID: ' + order.id);
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, function (m) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m];
  });
}

function debounce(fn, wait = 200) {
  let t = null;
  return function (...args) {
    clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), wait);
  };
}
