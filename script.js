const menuData = config.menu;
let cart = [];
const productMap = new Map();
menuData.forEach(cat => cat.items.forEach(item => productMap.set(item.id, item)));

function applyClientConfig() {
    document.documentElement.style.setProperty('--accent', config.tema.color_acento);
    document.documentElement.style.setProperty('--bg-dark', config.tema.color_secundario);
    document.documentElement.style.setProperty('--text-main', config.tema.color_principal);

    document.getElementById('page-title').innerText = config.negocio;
    document.getElementById('hero-slogan').innerText = config.slogan;
    document.getElementById('footer-brand').innerText = config.negocio.toUpperCase();
    document.getElementById('footer-location').innerHTML = `<i class="fas fa-map-marker-alt"></i> ${config.ubicacion}`;
    document.getElementById('footer-hours').innerHTML = `<i class="far fa-clock"></i> ${config.horarios}`;

    const nav = document.getElementById('nav-container');
    const brandText = document.createElement('h2');
    brandText.style.cssText = "color: var(--accent); margin:0; font-size: 1.5rem; font-weight: 800;";
    brandText.innerText = config.negocio;
    nav.prepend(brandText);

    const hero = document.querySelector('.hero');
    const bg = config.imagen_fondo || 'https://images.unsplash.com/photo-1550547660-d9450f859349?q=80&w=1200&auto=format&fit=crop';
    hero.style.background = `linear-gradient(to bottom, rgba(23,21,19,0.7), #171513), url('${bg}') center/cover`;
}

function renderMenu() {
    let menuHTML = '';
    let navHTML = '';
    menuData.forEach((category, index) => {
        const sectionId = `cat-${index}`;
        navHTML += `<button class="cat-btn" onclick="scrollToSection('${sectionId}')">${category.categoria}</button>`;
        let gridHTML = `<div id="${sectionId}" class="category-section"><h2 class="category-title">${category.categoria}</h2><div class="product-grid">`;
        gridHTML += category.items.map(item => `
            <div class="card">
                <img src="${item.imagen}" loading="lazy" alt="${item.nombre}">
                <div class="card-info">
                    <div>
                        <h3 style="color: var(--text-main);">${item.nombre}</h3>
                        <p>${item.descripcion}</p>
                    </div>
                    <div class="card-bottom">
                        <span class="price">$${item.precio.toLocaleString('es-AR')}</span>
                        <button class="add-btn" onclick="addToCart(${item.id}, '${item.nombre}')">Agregar</button>
                    </div>
                </div>
            </div>`).join('');
        menuHTML += gridHTML + `</div></div>`;
    });
    document.getElementById('category-nav').innerHTML = navHTML;
    document.getElementById('menu-container').innerHTML = menuHTML;
}

function toggleCart() {
    document.getElementById('cart-sidebar').classList.toggle('open');
    document.getElementById('cart-overlay').classList.toggle('show');
}

function addToCart(id, name) {
    const product = productMap.get(id);
    const existing = cart.find(i => i.id === id);
    if (existing) { existing.qty++; } else { cart.push({ ...product, qty: 1 }); }
    updateUI();
    showToast(name);
}

function updateQty(id, change) {
    const item = cart.find(i => i.id === id);
    if (item) {
        item.qty += change;
        if (item.qty <= 0) { cart = cart.filter(i => i.id !== id); }
        updateUI();
    }
}

function updateUI() {
    const container = document.getElementById('cart-items');
    const countEl = document.getElementById('cart-count');
    const totalEl = document.getElementById('total-price');

    if (cart.length === 0) {
        container.innerHTML = '<p class="empty-cart">El carrito está vacío :(</p>';
        countEl.innerText = "0";
        totalEl.innerText = "$0";
        return;
    }

    let total = 0;
    container.innerHTML = cart.map(item => {
        total += item.precio * item.qty;
        return `
            <div class="cart-item">
                <div class="item-info">
                    <h4>${item.nombre}</h4>
                    <span>$${(item.precio * item.qty).toLocaleString()}</span>
                </div>
                <div class="item-controls">
                    <button class="qty-btn" onclick="updateQty(${item.id}, -1)">-</button>
                    <span>${item.qty}</span>
                    <button class="qty-btn" onclick="updateQty(${item.id}, 1)">+</button>
                </div>
            </div>`;
    }).join('');
    totalEl.innerText = `$${total.toLocaleString()}`;
    countEl.innerText = cart.reduce((a, b) => a + b.qty, 0);
}

document.getElementById('delivery-method').addEventListener('change', function(e) {
    const addrInput = document.getElementById('delivery-address');
    if (e.target.value === 'Envío a domicilio') {
        addrInput.classList.remove('hidden');
    } else {
        addrInput.classList.add('hidden');
        addrInput.value = "";
    }
});

async function sendOrder() {
    if (cart.length === 0) { alert("¡Tu carrito está vacío!"); return; }

    const delivery = document.getElementById('delivery-method').value;
    const payment = document.getElementById('payment-method').value;
    const address = document.getElementById('delivery-address').value.trim();

    if (delivery === 'Envío a domicilio' && address === "") {
        alert("Por favor, ingresá tu dirección para el envío.");
        document.getElementById('delivery-address').focus();
        return;
    }

    let total = 0;
    cart.forEach(i => total += i.precio * i.qty);

    const pedidoWeb = {
        cart: cart,
        total: total,
        delivery: delivery,
        payment: payment,
        address: address,
        negocio: config.negocio
    };

    const btn = document.querySelector('.checkout-btn');
    const originalText = btn.innerHTML;
    btn.innerHTML = 'Enviando a la cocina... <i class="fas fa-spinner fa-spin"></i>';
    btn.disabled = true;

    try {
        const response = await fetch('/api/enviar-pedido', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(pedidoWeb)
        });

        const result = await response.json();

        if (result.success) {
            cart = [];
            updateUI();
            toggleCart();
            alert("¡Excelente! Tu pedido ya está en la cocina preparándose.");
        } else {
            alert("Hubo un problema al enviar el pedido: " + result.error);
        }

    } catch (error) {
        alert("Error de conexión. Intenta nuevamente.");
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

function showToast(name) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `<span><b>${name}</b> al carrito</span>`;
    document.getElementById('toast-container').appendChild(t);
    setTimeout(() => t.remove(), 2500);
}

function scrollToSection(id) {
    const el = document.getElementById(id);
    window.scrollTo({ top: el.offsetTop - 80, behavior: 'smooth' });
}

applyClientConfig();
renderMenu();