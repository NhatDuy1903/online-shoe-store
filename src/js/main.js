// main.js
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

function initializeApp() {
    loadProducts();
    setupEventListeners();
}

(function() {
    const DATA_PATH = 'data/products.json';
    const CURRENCY = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

    let products = [];
    let filtered = [];
    let cart = {};

    // wait until a DOM element appears (used to wait for templates included in HTML)
    function waitFor(selector, timeout = 3000) {
        return new Promise((resolve, reject) => {
            const el = document.querySelector(selector);
            if (el) return resolve(el);
            const observer = new MutationObserver(() => {
                const e = document.querySelector(selector);
                if (e) {
                    observer.disconnect();
                    resolve(e);
                }
            });
            observer.observe(document.documentElement, { childList: true, subtree: true });
            setTimeout(() => {
                observer.disconnect();
                reject(new Error('timeout waiting for ' + selector));
            }, timeout);
        });
    }

    async function loadProducts() {
        // Try to load from admin storage first (if admin has modified products)
        try {
            const adminProducts = localStorage.getItem('admin_products_v1');
            if (adminProducts) {
                products = JSON.parse(adminProducts);
                filtered = products.slice();
                return;
            }
        } catch {}

        // Otherwise load from JSON file
        try {
            const res = await fetch(DATA_PATH);
            if (!res.ok) throw new Error('no data file');
            const json = await res.json();
            products = Array.isArray(json) ? json : json.products || [];
        } catch {
            // fallback sample products
            products = [
                { id: 'p001', title: 'Sneaker Classic', brand: 'UrbanWalk', price: 1250000, category: 'sneakers', sizes: [36, 37, 38, 39, 40, 41], image: 'assets/sneaker-1.jpg', description: 'Sneaker đa dụng.' },
                { id: 'p002', title: 'Run Fast Pro', brand: 'SpeedX', price: 990000, category: 'sneakers', sizes: [38, 39, 40, 41, 42], image: 'assets/sneaker-2.jpg', description: 'Giày chạy bộ nhẹ.' }
            ];
        }
        filtered = products.slice();
    }

    function formatPrice(v) {
        try { return CURRENCY.format(v); } catch { return '₫' + v; }
    }

    function renderProducts(list) {
        const container = document.getElementById('product-list');
        const template = document.getElementById('product-card-template');
        if (!container || !template) return;
        // remove previously rendered product nodes
        container.querySelectorAll('.product-card-rendered').forEach(n => n.remove());

        list.forEach(p => {
            const node = template.content.cloneNode(true);
            const article = node.querySelector('.product-card');
            if (!article) return;
            article.classList.add('product-card-rendered');
            article.dataset.id = p.id;
            const img = article.querySelector('.product-image');
            if (img) {
                img.src = p.image || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80';
                img.alt = p.title || 'Sản phẩm';
                // Handle image load error
                img.onerror = function() {
                    this.src = 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80';
                };
            }
            const productLink = article.querySelector('.product-link');
            if (productLink) {
                productLink.href = `product.html?id=${p.id}`;
            }
            const titleEl = article.querySelector('.product-title');
            if (titleEl) titleEl.textContent = p.title;
            const brandEl = article.querySelector('.product-brand');
            if (brandEl) brandEl.textContent = p.brand || '';
            const sizeEl = article.querySelector('.product-sizes');
            if (sizeEl) {
                const sizes = Array.isArray(p.sizes) ? p.sizes : [];
                const first = sizes.length ? sizes[0] : '';
                sizeEl.textContent = first ? `Size: ${first}` : '';
            }
            const catEl = article.querySelector('.product-cat');
            if (catEl) catEl.textContent = p.category || '';
            const priceEl = article.querySelector('.price');
            if (priceEl) priceEl.textContent = formatPrice(p.price || 0);
            const addBtn = article.querySelector('.add-to-cart');
            if (addBtn) {
                addBtn.dataset.id = p.id;
                // Hide add-to-cart button for admin
                if (typeof Auth !== 'undefined' && Auth.isAdmin && Auth.isAdmin()) {
                    addBtn.style.display = 'none';
                }
            }
            container.appendChild(node);
        });
    }

    function getPriceRange(value) {
        if (!value || value === 'all') return null;
        if (value.endsWith('+')) {
            const min = Number(value.replace('+', '')) * 1000;
            return { min, max: Infinity };
        }
        const [a, b] = value.split('-').map(Number);
        if (Number.isFinite(a) && Number.isFinite(b)) {
            return { min: a * 1000, max: b * 1000 };
        }
        return null;
    }

    function syncFiltersFromQuery() {
        const params = new URLSearchParams(location.search);
        const map = {
            s: document.getElementById('search-input'),
            cat: document.getElementById('filter-category'),
            size: document.getElementById('filter-size'),
            price: document.getElementById('filter-price'),
            sort: document.getElementById('sort-by')
        };
        if (map.s && params.get('s')) map.s.value = params.get('s');
        if (map.cat && params.get('cat')) map.cat.value = params.get('cat');
        if (map.size && params.get('size')) map.size.value = params.get('size');
        if (map.price && params.get('price')) map.price.value = params.get('price');
        if (map.sort && params.get('sort')) map.sort.value = params.get('sort');
    }

    function applyFiltersAndSort() {
        const searchEl = document.getElementById('search-input');
        const q = (searchEl && searchEl.value ? searchEl.value : '').trim().toLowerCase();
        const categoryEl = document.getElementById('filter-category');
        const category = (categoryEl && categoryEl.value) ? categoryEl.value : 'all';
        const sizeEl = document.getElementById('filter-size');
        const size = (sizeEl && sizeEl.value) ? sizeEl.value : 'all';
        const priceEl = document.getElementById('filter-price');
        const priceVal = (priceEl && priceEl.value) ? priceEl.value : 'all';
        const priceRange = getPriceRange(priceVal);
        const sortEl = document.getElementById('sort-by');
        const sortBy = (sortEl && sortEl.value) ? sortEl.value : 'featured';

        let out = products.filter(p => {
            if (category !== 'all' && p.category !== category) return false;
            if (size !== 'all' && (!p.sizes || !p.sizes.includes(Number(size)))) return false;
            if (priceRange) {
                const price = p.price || 0;
                if (price < priceRange.min || price > priceRange.max) return false;
            }
            if (q) {
                const hay = ((p.title || '') + ' ' + (p.brand || '') + ' ' + (p.description || '')).toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        if (sortBy === 'price-asc') out.sort((a, b) => a.price - b.price);
        else if (sortBy === 'price-desc') out.sort((a, b) => b.price - a.price);
        else if (sortBy === 'newest') out.sort((a, b) => (new Date(b.createdAt || 0)) - (new Date(a.createdAt || 0)));

        filtered = out;
        renderProducts(filtered);
    }

    function initViewToggle() {
        const gridBtn = document.getElementById('grid-view');
        const listBtn = document.getElementById('list-view');
        const container = document.getElementById('product-list');
        if (gridBtn) {
            gridBtn.addEventListener('click', () => {
                gridBtn.setAttribute('aria-pressed', 'true');
                if (listBtn) listBtn.setAttribute('aria-pressed', 'false');
                if (container) container.classList.remove('list');
            });
        }
        if (listBtn) {
            listBtn.addEventListener('click', () => {
                listBtn.setAttribute('aria-pressed', 'true');
                if (gridBtn) gridBtn.setAttribute('aria-pressed', 'false');
                if (container) container.classList.add('list');
            });
        }
    }

    function openQuickView(product) {
        const modal = document.getElementById('quick-view-modal');
        const body = modal && modal.querySelector('.modal-body');
        if (!modal || !body) return;
        body.innerHTML = `
            <div class="quick-inner">
                <img src="${product.image || 'assets/placeholder.jpg'}" alt="${product.title}">
                <div class="quick-info">
                    <h3>${product.title}</h3>
                    <p class="brand">${product.brand || ''}</p>
                    <p class="price">${formatPrice(product.price || 0)}</p>
                    <p>${product.description || ''}</p>
                    <button class="add-to-cart btn-sm" data-id="${product.id}">Thêm vào giỏ</button>
                </div>
            </div>
        `;
        modal.setAttribute('aria-hidden', 'false');
    }

    function closeQuickView() {
        const modal = document.getElementById('quick-view-modal');
        if (modal) modal.setAttribute('aria-hidden', 'true');
    }

    function loadCart() {
        try {
            const raw = localStorage.getItem('site_cart_v1');
            cart = raw ? JSON.parse(raw) : {};
        } catch {
            cart = {};
        }
    }

    function saveCart() {
        localStorage.setItem('site_cart_v1', JSON.stringify(cart));
    }

    function addToCart(id, qty = 1) {
        if (!id) return;
        const p = products.find(x => x.id === id);
        if (!p) return;
        if (!cart[id]) cart[id] = {...p, qty: 0 };
        cart[id].qty = (cart[id].qty || 0) + qty;
        saveCart();
        updateCartUI();
    }

    function removeFromCart(id) {
        delete cart[id];
        saveCart();
        updateCartUI();
    }

    function updateCartUI() {
        const countEl = document.getElementById('cart-count');
        const itemsWrap = document.getElementById('cart-items');
        const subtotalEl = document.getElementById('cart-subtotal');

        const items = Object.values(cart);
        const totalCount = items.reduce((s, i) => s + (i.qty || 0), 0);
        const subtotal = items.reduce((s, i) => s + (i.price || 0) * (i.qty || 0), 0);

        if (countEl) countEl.textContent = totalCount;
        if (subtotalEl) subtotalEl.textContent = formatPrice(subtotal);
        if (!itemsWrap) return;

        itemsWrap.innerHTML = '';
        if (items.length === 0) {
            itemsWrap.innerHTML = '<div class="cart-empty">Giỏ hàng trống</div>';
            return;
        }
        items.forEach(it => {
            const row = document.createElement('div');
            row.className = 'cart-row';
            row.innerHTML = `
                <img src="${it.image || 'assets/placeholder.jpg'}" alt="${it.title}" class="cart-thumb">
                <div class="cart-meta">
                    <div class="cart-title">${it.title}</div>
                    <div class="cart-qty">Số lượng: <input type="number" min="1" value="${it.qty}" data-id="${it.id}" class="cart-qty-input"></div>
                </div>
                <div class="cart-price">${formatPrice(it.price * it.qty)}</div>
                <button class="cart-remove" data-id="${it.id}" aria-label="Xóa">✕</button>
            `;
            itemsWrap.appendChild(row);
        });
    }

    function initEvents() {
        // delegate clicks: add-to-cart, quick-view, cart remove, modal close
        document.body.addEventListener('click', (e) => {
            const targetEl = (e.target instanceof Element) ? e.target : null;

            const add = targetEl ? targetEl.closest('.add-to-cart') : null;
            if (add) {
                // require login before adding to cart
                if (typeof Auth !== 'undefined' && !Auth.isLoggedIn()) {
                    const redirect = encodeURIComponent(location.pathname + location.search);
                    location.href = `login.html?redirect=${redirect}`;
                    return;
                }
                const id = add.dataset.id;
                addToCart(id);
                return;
            }

            const quick = targetEl ? targetEl.closest('.quick-view') : null;
            if (quick) {
                const id = quick.dataset.id;
                const p = products.find(x => x.id === id);
                if (p) openQuickView(p);
                return;
            }

            const editBtn = targetEl ? targetEl.closest('.admin-edit') : null;
            if (editBtn && Auth.isAdmin && Auth.isAdmin()) {
                const id = editBtn.closest('.product-card')?.dataset.id;
                if (id) {
                    location.href = `admin.html?edit=${id}`;
                }
                return;
            }

            const delBtn = targetEl ? targetEl.closest('.admin-delete') : null;
            if (delBtn && Auth.isAdmin && Auth.isAdmin()) {
                const id = delBtn.closest('.product-card')?.dataset.id;
                if (id && confirm('Bạn có chắc muốn xóa sản phẩm này?')) {
                    // Delete from storage
                    try {
                        const stored = localStorage.getItem('admin_products_v1');
                        if (stored) {
                            let products = JSON.parse(stored);
                            products = products.filter(p => p.id !== id);
                            localStorage.setItem('admin_products_v1', JSON.stringify(products));
                            // Reload page to refresh list
                            location.reload();
                        }
                    } catch {}
                }
                return;
            }

            const remove = targetEl ? targetEl.closest('.cart-remove') : null;
            if (remove) {
                const id = remove.dataset.id;
                removeFromCart(id);
                return;
            }

            const modalClose = targetEl ? targetEl.closest('.modal-close') : null;
            if (modalClose) {
                closeQuickView();
                return;
            }
        });

        // quantity change in cart
        document.body.addEventListener('change', (e) => {
            const input = (e.target instanceof Element) ? e.target.closest('.cart-qty-input') : null;
            if (!input) return;
            const id = input.dataset.id;
            const v = Number((input.value)) || 1;
            if (cart[id]) {
                cart[id].qty = v;
                saveCart();
                updateCartUI();
            }
        });

        // filters & search
        ['filter-category', 'filter-size', 'filter-price', 'sort-by'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('change', applyFiltersAndSort);
        });
        const searchForm = document.getElementById('search-form');
        if (searchForm) {
            searchForm.addEventListener('submit', (e) => {
                e.preventDefault();
                applyFiltersAndSort();
            });
        }
        const filterForm = document.getElementById('filter-form');
        if (filterForm) {
            filterForm.addEventListener('submit', (e) => {
                e.preventDefault();
                applyFiltersAndSort();
            });
        }

        const addBtn = document.getElementById('admin-add-product');
        if (addBtn) {
            addBtn.addEventListener('click', () => {
                if (Auth.isAdmin && Auth.isAdmin()) {
                    location.href = 'admin.html';
                }
            });
        }
    }

    async function init() {
        try {
            await waitFor('#product-card-template', 3000);
        } catch { /* continue */ }

        await loadProducts();
        syncFiltersFromQuery();
        initViewToggle();
        initEvents();
        loadCart();
        applyFiltersAndSort();
        updateCartUI();

        const quickModal = document.getElementById('quick-view-modal');
        if (quickModal) {
            quickModal.addEventListener('click', (e) => {
                if (e.target === quickModal) closeQuickView();
            });
        }

        if (Auth.isAdmin && Auth.isAdmin()) {
            document.body.classList.add('is-admin');
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        setTimeout(init, 50);
    }

})();