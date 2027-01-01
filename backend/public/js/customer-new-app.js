// =============== STATE MANAGEMENT ===============
const state = {
    user: null,
    token: null,
    cart: [],
    foodItems: [],
    orders: [],
    currentOrderId: null
};

const SESSION_KEYS = ['foodfood_user', 'foodfood_token', 'user', 'token'];

// =============== API BASE URL ===============
const API_URL = 'http://localhost:3001/api';

// =============== SOCKET.IO ===============
const socket = io();

socket.on('connect', () => {
    console.log('Connected to server');
    if (state.token && state.user) {
        socket.emit('user_join', state.user.id);
    }
});

socket.on('your_order_updated', (orderData) => {
    if (orderData.customerId === state.user?.id) {
        loadOrders();
        showNotification(`Order status: ${orderData.status}`, 'info');
    }
});

socket.on('menu_updated', () => {
    loadFoodItems();
});

// =============== INITIALIZE ===============
document.addEventListener('DOMContentLoaded', () => {
    // Restore only a valid customer session.
    const savedUser = localStorage.getItem('foodfood_user') || localStorage.getItem('user');
    const savedToken = localStorage.getItem('foodfood_token') || localStorage.getItem('token');

    if (savedUser && savedToken) {
        try {
            const parsedUser = JSON.parse(savedUser);
            if (parsedUser?.role === 'customer') {
                state.user = parsedUser;
                state.token = savedToken;
                showApp();
                loadFoodItems();
                loadOrders();
            } else {
                clearSession();
                initGoogle();
            }
        } catch (error) {
            clearSession();
            initGoogle();
        }
    } else {
        initGoogle();
    }

    // Setup event listeners
    setupAuthListeners();
    setupHamburgerMenu();
    setupNavigation();
    updateAuthButton();
});

// =============== AUTH INITIALIZATION ===============
function getGoogleButtonMounts() {
    return {
        loginMount: document.getElementById('google_login_button'),
        signupMount: document.getElementById('google_signup_button')
    };
}

function setGoogleMountMessage(message) {
    const { loginMount, signupMount } = getGoogleButtonMounts();
    [loginMount, signupMount].forEach((mount) => {
        if (!mount) return;
        mount.innerHTML = '';

        const info = document.createElement('div');
        info.style.padding = '0.75rem 1rem';
        info.style.border = '1px solid #e5e7eb';
        info.style.borderRadius = '8px';
        info.style.textAlign = 'center';
        info.style.color = '#6b7280';
        info.style.fontSize = '0.9rem';
        info.textContent = message;

        mount.appendChild(info);
    });
}

async function initGoogle() {
    try {
        setGoogleMountMessage('Loading Google sign-in...');

        // Get Client ID from server
        const response = await fetch(`${API_URL.replace('/api', '')}/api/config`);
        const config = await response.json();
        const clientId = config.googleClientId;

        if (!clientId) {
            console.warn('Google Client ID not configured on server. Using email/password login only.');
            setGoogleMountMessage('Google sign-in is currently unavailable. Use email/password login.');
            showNotification('OAuth not available. Use email/password login.', 'info');
            return;
        }

        await waitForGoogleIdentity(150, 100);

        google.accounts.id.initialize({
            client_id: clientId,
            callback: handleGoogleResponse
        });

        const { loginMount, signupMount } = getGoogleButtonMounts();
        if (!loginMount || !signupMount) {
            console.warn('Google auth mount nodes not found in DOM');
            return;
        }

        loginMount.innerHTML = '';
        signupMount.innerHTML = '';

        google.accounts.id.renderButton(
            loginMount,
            {
                type: 'standard',
                theme: 'outline',
                size: 'large',
                width: 320
            }
        );

        google.accounts.id.renderButton(
            signupMount,
            {
                type: 'standard',
                theme: 'outline',
                size: 'large',
                width: 320
            }
        );
    } catch (error) {
        console.warn('Could not initialize Google OAuth:', error);
        setGoogleMountMessage('Google sign-in failed to load. Check internet and refresh.');
    }
}

function waitForGoogleIdentity(maxAttempts = 50, intervalMs = 100) {
    return new Promise((resolve, reject) => {
        let attempts = 0;

        const poll = () => {
            if (window.google?.accounts?.id) {
                resolve();
                return;
            }

            attempts += 1;
            if (attempts > maxAttempts) {
                reject(new Error('Google Identity Services did not load'));
                return;
            }

            setTimeout(poll, intervalMs);
        };

        poll();
    });
}

async function handleGoogleResponse(response) {
    try {
        const res = await fetch(`${API_URL}/users/google`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ credential: response.credential })
        });

        const data = await res.json();
        if (data.success) {
            state.user = data.data;
            state.token = data.token;
            // store under unified keys used elsewhere in the app
            localStorage.setItem('foodfood_user', JSON.stringify(state.user));
            localStorage.setItem('foodfood_token', data.token);
            showApp();
            loadFoodItems();
            loadOrders();
            showNotification('Login successful!', 'success');
        } else {
            showNotification(data.message || 'Google login failed', 'error');
        }
    } catch (error) {
        showNotification('Login error', 'error');
        console.error(error);
    }
}

function setupAuthListeners() {
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tab = e.target.dataset.tab;
            switchTab(tab, e.currentTarget);
        });
    });

    // Login form
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        await login(email, password);
    });

    // Signup form
    document.getElementById('signupForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('signupName').value;
        const email = document.getElementById('signupEmail').value;
        const password = document.getElementById('signupPassword').value;
        const phone = document.getElementById('signupPhone').value;
        const address = document.getElementById('signupAddress').value;
        await signup(name, email, password, phone, address);
    });

    // Checkout form
    document.getElementById('checkoutForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await placeOrder();
    });

    // Review form
    document.getElementById('reviewForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await submitReview();
    });

    // Review rating stars
    document.querySelectorAll('#ratingStars i').forEach(star => {
        star.addEventListener('click', () => {
            const rating = star.dataset.rating;
            document.getElementById('reviewRating').value = rating;
            document.querySelectorAll('#ratingStars i').forEach(s => s.classList.remove('active'));
            star.classList.add('active');
            for (let i = 1; i < rating; i++) {
                document.querySelectorAll('#ratingStars i')[i - 1].classList.add('active');
            }
        });
    });
}

function switchTab(tab, activeButton) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    if (activeButton) {
        activeButton.classList.add('active');
    } else {
        document.querySelector(`.tab-btn[data-tab="${tab}"]`)?.classList.add('active');
    }
    document.getElementById(`${tab}-tab`).classList.add('active');
}

async function login(email, password) {
    try {
        const res = await fetch(`${API_URL}/users/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await res.json();
        if (data.success) {
            state.user = data.data;
            state.token = data.token;
            localStorage.setItem('foodfood_user', JSON.stringify(state.user));
            localStorage.setItem('foodfood_token', data.token);
            showApp();
            loadFoodItems();
            loadOrders();
            showNotification('Login successful!', 'success');
        } else {
            showNotification(data.message || 'Login failed', 'error');
        }
    } catch (error) {
        showNotification('An error occurred', 'error');
    }
}

async function signup(name, email, password, phone, address) {
    try {
        const res = await fetch(`${API_URL}/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password, phone, address })
        });

        const data = await res.json();
        if (data.success) {
            state.user = data.data;
            state.token = data.token;
            localStorage.setItem('foodfood_user', JSON.stringify(state.user));
            localStorage.setItem('foodfood_token', data.token);
            showApp();
            loadFoodItems();
            loadOrders();
            showNotification('Account created successfully!', 'success');
        } else {
            showNotification(data.message || 'Signup failed', 'error');
        }
    } catch (error) {
        showNotification('An error occurred', 'error');
    }
}

function logout() {
    SESSION_KEYS.forEach((key) => localStorage.removeItem(key));
    state.user = null;
    state.token = null;
    state.cart = [];
    state.orders = [];
    showGuestBrowsing();
    document.getElementById('loginForm').reset();
    document.getElementById('signupForm').reset();
    updateAuthButton();
    showNotification('Logged out successfully', 'success');
}

function closeAuthModal() {
    showGuestBrowsing();
    showNotification('Browse menu as guest. Login to order.', 'info');
}

// =============== UI FUNCTIONS ===============
function showApp() {
    document.getElementById('authModal').classList.remove('active');
    document.querySelector('.main-app').style.display = 'block';
    updateAuthButton();
    updateProfileUI();
    updateCartBadge();
}

function updateProfileUI() {
    document.getElementById('profileName').textContent = state.user.name;
    document.getElementById('profileEmail').textContent = state.user.email;
    document.getElementById('profileGoogleId').textContent = state.user.googleId ? `Google ID: ${state.user.googleId}` : 'Google ID: Not available';
    document.getElementById('profilePhone').textContent = state.user.phone || 'Not provided';
    document.getElementById('profileAddress').textContent = state.user.address?.street || 'Not provided';
    // Profile photo removed — user photo not displayed
}

function setupNavigation() {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            if (link.dataset.section) {
                e.preventDefault();
                document.querySelector('.navbar')?.classList.remove('open');
                switchSection(link.dataset.section);
            }
        });
    });
}

function setupHamburgerMenu() {
    const hamburger = document.getElementById('hamburger');
    const navbar = document.querySelector('.navbar');

    hamburger?.addEventListener('click', () => {
        navbar?.classList.toggle('open');
    });
}

function showGuestBrowsing() {
    document.getElementById('authModal').classList.remove('active');
    document.querySelector('.main-app').style.display = 'block';
    document.querySelector('.navbar')?.classList.add('open');
    updateAuthButton();
    loadFoodItems();
    switchSection('menu');
}

function updateAuthButton() {
    const authButton = document.getElementById('navAuthButton');
    if (!authButton) return;

    const isLoggedIn = Boolean(state.user && state.token);
    authButton.textContent = isLoggedIn ? 'Logout' : 'Login';
}

function navAuthAction() {
    const isLoggedIn = Boolean(state.user && state.token);
    if (isLoggedIn) {
        logout();
        return;
    }

    document.getElementById('authModal').classList.add('active');
    document.querySelector('.navbar')?.classList.remove('open');
    document.querySelectorAll('.tab-btn').forEach((btn) => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach((content) => content.classList.remove('active'));
    document.querySelector('.tab-btn[data-tab="login"]')?.classList.add('active');
    document.getElementById('login-tab')?.classList.add('active');
}

function switchSection(section) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    document.getElementById(`${section}-section`)?.classList.add('active');
    const activeLink = document.querySelector(`.nav-link[data-section="${section}"]`);
    activeLink?.classList.add('active');
}

function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification show ${type}`;
    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

function updateCartBadge() {
    document.getElementById('cartBadge').textContent = state.cart.length;
}

// =============== FOOD ITEMS ===============
async function loadFoodItems() {
    try {
        const res = await fetch(`${API_URL}/food-items`);
        const data = await res.json();
        state.foodItems = data.data || [];
        displayFoodItems(state.foodItems);
    } catch (error) {
        console.error('Error loading food items:', error);
    }
}

function displayFoodItems(items) {
    const grid = document.getElementById('menuGrid');
    grid.innerHTML = items.map(item => `
        <div class="food-card">
            <img src="${item.image || '/images/placeholder.jpg'}" alt="${item.name}" class="food-image" onerror="this.src='/images/placeholder.jpg'">
            <div class="food-card-body">
                <div class="food-name">${item.name}</div>
                <div class="food-category">${item.category}</div>
                <div class="food-description">${item.description.substring(0, 50)}...</div>
                <div class="food-footer">
                    <span class="food-price">₹${item.price}</span>
                    <button class="food-add-btn" onclick="addToCart('${item._id}', '${item.name}', ${item.price})">
                        <i class="fas fa-plus"></i> Add
                    </button>
                </div>
            </div>
        </div>
    `).join('');

    // Search functionality
    document.getElementById('searchInput').addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const filtered = state.foodItems.filter(item => 
            item.name.toLowerCase().includes(query) || 
            item.description.toLowerCase().includes(query)
        );
        displayFoodItems(filtered);
    });

    // Filter functionality
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            const category = e.target.dataset.filter;
            const filtered = category === 'all' 
                ? state.foodItems 
                : state.foodItems.filter(item => item.category === category);
            displayFoodItems(filtered);
        });
    });
}

function addToCart(foodId, name, price) {
    const existingItem = state.cart.find(item => item.foodId === foodId);
    if (existingItem) {
        existingItem.quantity++;
    } else {
        state.cart.push({ foodId, name, price, quantity: 1 });
    }
    updateCartBadge();
    updateCartDisplay();
    showNotification(`${name} added to cart!`, 'success');
}

function updateCartDisplay() {
    const cartItems = document.getElementById('cartItems');
    if (state.cart.length === 0) {
        cartItems.innerHTML = '<div class="empty-cart"><p>Your cart is empty</p></div>';
        return;
    }

    let subtotal = 0;
    cartItems.innerHTML = state.cart.map(item => {
        subtotal += item.price * item.quantity;
        return `
            <div class="cart-item">
                <div class="cart-item-image" style="background: var(--light);"></div>
                <div class="cart-item-details">
                    <h4>${item.name}</h4>
                    <p>₹${item.price} each</p>
                </div>
                <div class="cart-item-quantity">
                    <button class="qty-btn" onclick="updateQuantity('${item.foodId}', -1)">-</button>
                    <span>${item.quantity}</span>
                    <button class="qty-btn" onclick="updateQuantity('${item.foodId}', 1)">+</button>
                    <button class="qty-btn cart-item-remove" onclick="removeFromCart('${item.foodId}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');

    const deliveryFee = 40;
    const tax = Math.round(subtotal * 0.05);
    const total = subtotal + deliveryFee + tax;

    document.getElementById('subtotal').textContent = `₹${subtotal}`;
    document.getElementById('tax').textContent = `₹${tax}`;
    document.getElementById('total').textContent = `₹${total}`;
    document.getElementById('checkoutTotal').textContent = `₹${total}`;
}

function updateQuantity(foodId, change) {
    const item = state.cart.find(i => i.foodId === foodId);
    if (item) {
        item.quantity += change;
        if (item.quantity <= 0) {
            removeFromCart(foodId);
        } else {
            updateCartDisplay();
        }
    }
}

function removeFromCart(foodId) {
    state.cart = state.cart.filter(item => item.foodId !== foodId);
    updateCartBadge();
    updateCartDisplay();
    showNotification('Item removed from cart', 'info');
}

function proceedToCheckout() {
    if (state.cart.length === 0) {
        showNotification('Cart is empty', 'warning');
        return;
    }
    document.getElementById('checkoutModal').classList.add('active');
}

function closeCheckout() {
    document.getElementById('checkoutModal').classList.remove('active');
}

async function placeOrder() {
    const address = document.getElementById('checkoutAddress').value;
    const city = document.getElementById('checkoutCity').value;
    const zipCode = document.getElementById('checkoutZip').value;
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;
    const notes = document.getElementById('checkoutNotes').value;

    const items = state.cart.map(item => ({
        foodItemId: item.foodId,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        subtotal: item.price * item.quantity
    }));

    const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0) + 40;

    try {
        const res = await fetch(`${API_URL}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${state.token}`
            },
            body: JSON.stringify({
                items,
                totalAmount,
                deliveryAddress: { street: address, city, zipCode },
                paymentMethod,
                notes
            })
        });

        const data = await res.json();
        if (data.success) {
            state.cart = [];
            updateCartBadge();
            updateCartDisplay();
            closeCheckout();
            loadOrders();
            showNotification('Order placed successfully!', 'success');
        } else {
            showNotification(data.message || 'Failed to place order', 'error');
        }
    } catch (error) {
        showNotification('An error occurred', 'error');
    }
}

// =============== ORDERS ===============
async function loadOrders() {
    try {
        const res = await fetch(`${API_URL}/orders/my-orders`, {
            headers: { 'Authorization': `Bearer ${state.token}` }
        });

        if (res.status === 401 || res.status === 403) {
            clearSession();
            return;
        }

        const data = await res.json();
        state.orders = data.data || [];
        displayOrders();
    } catch (error) {
        console.error('Error loading orders:', error);
    }
}

function clearSession() {
    SESSION_KEYS.forEach((key) => localStorage.removeItem(key));
    state.user = null;
    state.token = null;
    state.cart = [];
    state.orders = [];
}

function displayOrders() {
    const ordersList = document.getElementById('ordersList');
    if (state.orders.length === 0) {
        ordersList.innerHTML = '<p style="text-align: center; color: #999;">No orders yet</p>';
        return;
    }

    ordersList.innerHTML = state.orders.map(order => `
        <div class="order-card">
            <div class="order-info">
                <h4>Order #${order._id.substring(0, 8)}</h4>
                <div class="order-meta">
                    <div><strong>Amount:</strong> ₹${order.totalAmount}</div>
                    <div><strong>Date:</strong> ${new Date(order.createdAt).toLocaleDateString()}</div>
                    <div><strong>Delivery:</strong> ${order.deliveryAddress.street}</div>
                </div>
                <span class="order-status status-${order.status}">${order.status.toUpperCase()}</span>
            </div>
            <div class="order-actions">
                <button class="btn btn-outline" onclick="viewOrderDetails('${order._id}')">
                    <i class="fas fa-eye"></i> View Details
                </button>
                ${order.status === 'delivered' ? `
                    <button class="btn btn-primary" onclick="openReviewModal('${order._id}')">
                        <i class="fas fa-star"></i> Review
                    </button>
                ` : ''}
                ${order.status === 'pending' ? `
                    <button class="btn btn-danger" onclick="cancelOrder('${order._id}')">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                ` : ''}
            </div>
        </div>
    `).join('');
}

function viewOrderDetails(orderId) {
    const order = state.orders.find(o => o._id === orderId);
    if (!order) return;

    state.currentOrderId = orderId;
    const items = order.items.map(item => 
        `<div class="order-item-line">
            <span>${item.name} x${item.quantity}</span>
            <span>₹${item.subtotal}</span>
        </div>`
    ).join('');

    document.getElementById('orderDetailsContent').innerHTML = `
        <div class="order-detail-section">
            <h3>Order Information</h3>
            <div class="detail-row">
                <div><span class="detail-label">Order ID:</span> ${order._id}</div>
                <div><span class="detail-label">Status:</span> <span class="order-status status-${order.status}">${order.status.toUpperCase()}</span></div>
            </div>
            <div class="detail-row">
                <div><span class="detail-label">Placed:</span> ${new Date(order.createdAt).toLocaleString()}</div>
                <div><span class="detail-label">Payment:</span> ${order.paymentMethod}</div>
            </div>
        </div>
        <div class="order-detail-section">
            <h3>Items</h3>
            <div class="order-items-list">${items}</div>
        </div>
        <div class="order-detail-section">
            <h3>Delivery Address</h3>
            <p>${order.deliveryAddress.street}, ${order.deliveryAddress.city}, ${order.deliveryAddress.zipCode}</p>
        </div>
        <div class="order-detail-section">
            <h3>Total Amount</h3>
            <p style="font-size: 1.3rem; color: var(--primary); font-weight: bold;">₹${order.totalAmount}</p>
        </div>
    `;
    document.getElementById('orderDetailsModal').classList.add('active');
}

function closeOrderDetails() {
    document.getElementById('orderDetailsModal').classList.remove('active');
}

function openReviewModal(orderId) {
    state.currentOrderId = orderId;
    document.getElementById('reviewModal').classList.add('active');
}

function closeReview() {
    document.getElementById('reviewModal').classList.remove('active');
}

async function submitReview() {
    const rating = parseInt(document.getElementById('reviewRating').value);
    const comment = document.getElementById('reviewComment').value;
    const foodQuality = parseInt(document.getElementById('reviewFoodQuality').value);
    const deliveryQuality = parseInt(document.getElementById('reviewDeliveryQuality').value);
    const packaging = parseInt(document.getElementById('reviewPackaging').value);

    try {
        const res = await fetch(`${API_URL}/reviews/add`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${state.token}`
            },
            body: JSON.stringify({
                orderId: state.currentOrderId,
                rating,
                comment,
                foodQuality,
                deliveryQuality,
                packaging
            })
        });

        const data = await res.json();
        if (data.success) {
            closeReview();
            document.getElementById('reviewForm').reset();
            document.getElementById('reviewRating').value = 5;
            showNotification('Review submitted successfully!', 'success');
        } else {
            showNotification(data.message || 'Failed to submit review', 'error');
        }
    } catch (error) {
        showNotification('An error occurred', 'error');
    }
}

async function cancelOrder(orderId) {
    if (!confirm('Are you sure you want to cancel this order?')) return;

    try {
        const res = await fetch(`${API_URL}/orders/${orderId}/cancel`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${state.token}` }
        });

        const data = await res.json();
        if (data.success) {
            loadOrders();
            showNotification('Order cancelled successfully', 'success');
        } else {
            showNotification(data.message || 'Failed to cancel order', 'error');
        }
    } catch (error) {
        showNotification('An error occurred', 'error');
    }
}

function editProfile() {
    showNotification('Profile editing coming soon!', 'info');
}
