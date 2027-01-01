// =============== STATE MANAGEMENT ===============
const state = {
    admin: null,
    token: null,
    orders: [],
    foodItems: [],
    reviews: [],
    analytics: {},
    currentOrderId: null
};

// =============== API BASE URL ===============
const API_URL = 'http://localhost:3001/api';
let statusChart, revenueChart;

// =============== SOCKET.IO ===============
const socket = io();

socket.on('new_order', (orderData) => {
    showNotification(`New order received: #${orderData._id.substring(0, 8)}`, 'success');
    loadOrders();
    loadAnalytics();
});

socket.on('order_status_updated', (orderData) => {
    loadOrders();
    loadAnalytics();
});

socket.on('new_review', (reviewData) => {
    showNotification(`New review: ${reviewData.rating}⭐ from ${reviewData.customerName}`, 'success');
    loadReviews();
});

// =============== INITIALIZE ===============
document.addEventListener('DOMContentLoaded', () => {
    const savedAdmin = localStorage.getItem('admin');
    const savedToken = localStorage.getItem('admin_token');

    if (savedAdmin && savedToken) {
        state.admin = JSON.parse(savedAdmin);
        state.token = savedToken;
        showAdminApp();
        loadAllData();
    } else {
        initGoogle();
    }

    setupEventListeners();
    setupNavigation();
});

// =============== AUTH SETUP ===============
async function initGoogle() {
    try {
        // Get Client ID from server
        const response = await fetch(`${API_URL.replace('/api', '')}/api/config`);
        const config = await response.json();
        const clientId = config.googleClientId;

        if (!clientId) {
            console.warn('Google Client ID not configured on server. Using email/password login only.');
            return;
        }

        google.accounts.id.initialize({
            client_id: clientId,
            callback: handleAdminGoogleResponse
        });

        google.accounts.id.renderButton(
            document.getElementById('google_admin_button'),
            {
                type: 'standard',
                theme: 'outline',
                size: 'large',
                width: 320
            }
        );
    } catch (error) {
        console.warn('Could not initialize Google OAuth:', error);
    }
}

async function handleAdminGoogleResponse(response) {
    try {
        const res = await fetch(`${API_URL}/users/google`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ credential: response.credential })
        });

        const data = await res.json();
        if (data.success && data.data.role === 'admin') {
            state.admin = data.data;
            state.token = data.token;
            localStorage.setItem('admin', JSON.stringify(state.admin));
            localStorage.setItem('admin_token', data.token);
            showAdminApp();
            loadAllData();
            showNotification('Admin login successful!', 'success');
        } else {
            showNotification('Only admins can access this portal', 'error');
        }
    } catch (error) {
        showNotification('Login error', 'error');
        console.error(error);
    }
}

function setupEventListeners() {
    document.getElementById('adminLoginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('adminEmail').value;
        const password = document.getElementById('adminPassword').value;
        await adminLogin(email, password);
    });

    document.getElementById('updateOrderForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await updateOrderStatus();
    });

    document.getElementById('foodForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveFoodItem();
    });
}

async function adminLogin(email, password) {
    try {
        const res = await fetch(`${API_URL}/users/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await res.json();
        if (data.success && data.data.role === 'admin') {
            state.admin = data.data;
            state.token = data.token;
            localStorage.setItem('admin', JSON.stringify(state.admin));
            localStorage.setItem('admin_token', data.token);
            showAdminApp();
            loadAllData();
            showNotification('Admin login successful!', 'success');
        } else {
            showNotification('Invalid credentials or not an admin', 'error');
        }
    } catch (error) {
        showNotification('An error occurred', 'error');
    }
}

function adminLogout() {
    localStorage.removeItem('admin');
    localStorage.removeItem('admin_token');
    state.admin = null;
    state.token = null;
    document.getElementById('authModal').classList.add('active');
    document.querySelector('.admin-app').style.display = 'none';
    showNotification('Logged out successfully', 'success');
}

function showAdminApp() {
    document.getElementById('authModal').classList.remove('active');
    document.querySelector('.admin-app').style.display = 'grid';
    updateAdminProfile();
}

function updateAdminProfile() {
    document.getElementById('adminName').textContent = state.admin.name;
    document.getElementById('adminDisplayEmail').textContent = state.admin.email;
    // Admin profile photo removed — not displaying admin photo
}

function setupNavigation() {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const section = item.dataset.section;
            switchSection(section);
        });
    });
}

function switchSection(section) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(l => l.classList.remove('active'));
    document.getElementById(`${section}-section`)?.classList.add('active');
    document.querySelector(`[data-section="${section}"]`)?.classList.add('active');
    document.getElementById('sectionTitle').textContent = section.charAt(0).toUpperCase() + section.slice(1).replace('-', ' ');
}

// =============== LOAD DATA ===============
async function loadAllData() {
    await Promise.all([
        loadOrders(),
        loadAnalytics(),
        loadFoodItems(),
        loadReviews()
    ]);
}

async function loadOrders(status = 'all') {
    try {
        const url = status === 'all' 
            ? `${API_URL}/orders/admin/all-orders`
            : `${API_URL}/orders/admin/all-orders?status=${status}`;

        const res = await fetch(url, {
            headers: { 'Authorization': `Bearer ${state.token}` }
        });

        const data = await res.json();
        state.orders = data.data || [];
        displayOrders();
    } catch (error) {
        console.error('Error loading orders:', error);
    }
}

function displayOrders() {
    const tbody = document.getElementById('ordersTableBody');
    tbody.innerHTML = state.orders.map(order => `
        <tr>
            <td>#${order._id.substring(0, 8)}</td>
            <td>${order.customerId?.name || 'Unknown'}</td>
            <td>₹${order.totalAmount}</td>
            <td><span class="status-badge status-${order.status}">${order.status}</span></td>
            <td>${order.paymentMethod}</td>
            <td>${new Date(order.createdAt).toLocaleDateString()}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-primary" onclick="openUpdateOrderModal('${order._id}')">
                        <i class="fas fa-edit"></i> Update
                    </button>
                    <button class="btn btn-outline" onclick="viewOrderDetails('${order._id}')">
                        <i class="fas fa-eye"></i> View
                    </button>
                </div>
            </td>
        </tr>
    `).join('');

    // Filter functionality
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            const status = e.target.dataset.status;
            loadOrders(status);
        });
    });
}

async function loadAnalytics() {
    try {
        const res = await fetch(`${API_URL}/orders/admin/analytics`, {
            headers: { 'Authorization': `Bearer ${state.token}` }
        });

        const data = await res.json();
        state.analytics = data.data || {};
        updateDashboard();
    } catch (error) {
        console.error('Error loading analytics:', error);
    }
}

function updateDashboard() {
    const a = state.analytics;
    document.getElementById('totalOrders').textContent = a.totalOrders || 0;
    document.getElementById('pendingOrders').textContent = a.pendingOrders || 0;
    document.getElementById('deliveredOrders').textContent = a.completedOrders || 0;
    document.getElementById('totalRevenue').textContent = `₹${a.totalRevenue || 0}`;

    updateCharts(a);
}

function updateCharts(analytics) {
    // Status Chart
    if (statusChart) statusChart.destroy();
    const statusCtx = document.getElementById('statusChart')?.getContext('2d');
    if (statusCtx) {
        statusChart = new Chart(statusCtx, {
            type: 'doughnut',
            data: {
                labels: ['Pending', 'Confirmed', 'Preparing', 'Ready', 'On Way', 'Delivered', 'Cancelled'],
                datasets: [{
                    data: [
                        analytics.pendingOrders || 0,
                        analytics.confirmedOrders || 0,
                        analytics.preparingOrders || 0,
                        analytics.readyOrders || 0,
                        analytics.onWayOrders || 0,
                        analytics.completedOrders || 0,
                        analytics.cancelledOrders || 0
                    ],
                    backgroundColor: ['#ffd166', '#cfe2ff', '#e7d4f5', '#e2f0ff', '#fff0f3', '#d1e7dd', '#f8d7da']
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { position: 'bottom' } }
            }
        });
    }

    // Revenue Chart
    if (revenueChart) revenueChart.destroy();
    const revenueCtx = document.getElementById('revenueChart')?.getContext('2d');
    if (revenueCtx) {
        revenueChart = new Chart(revenueCtx, {
            type: 'bar',
            data: {
                labels: ['Pending', 'Confirmed', 'Delivered', 'Cancelled'],
                datasets: [{
                    label: 'Revenue (₹)',
                    data: [
                        analytics.revenueByStatus?.pending || 0,
                        analytics.revenueByStatus?.confirmed || 0,
                        analytics.revenueByStatus?.delivered || 0,
                        analytics.revenueByStatus?.cancelled || 0
                    ],
                    backgroundColor: ['#ffd166', '#cfe2ff', '#d1e7dd', '#f8d7da']
                }]
            },
            options: {
                responsive: true,
                scales: { y: { beginAtZero: true } }
            }
        });
    }

    // Update earnings
    const totalRevenue = analytics.totalRevenue || 0;
    const monthRevenue = analytics.revenueByStatus?.delivered || 0;
    document.getElementById('earningsTotal').textContent = `₹${totalRevenue}`;
    document.getElementById('earningsMonth').textContent = `₹${monthRevenue}`;
    document.getElementById('earningsWeek').textContent = `₹${Math.round(monthRevenue / 4)}`;
    document.getElementById('averageOrder').textContent = `₹${analytics.totalOrders > 0 ? Math.round(totalRevenue / analytics.totalOrders) : 0}`;
}

async function loadFoodItems() {
    try {
        const res = await fetch(`${API_URL}/food-items`);
        const data = await res.json();
        state.foodItems = data.data || [];
        displayFoodItems();
    } catch (error) {
        console.error('Error loading food items:', error);
    }
}

function displayFoodItems() {
    const grid = document.getElementById('foodItemsGrid');
    grid.innerHTML = state.foodItems.map(item => `
        <div class="food-item-card">
            <img src="${item.image || '/images/placeholder.jpg'}" alt="${item.name}" class="food-item-image" onerror="this.src='/images/placeholder.jpg'">
            <div class="food-item-body">
                <div class="food-item-name">${item.name}</div>
                <div class="food-item-category">${item.category}</div>
                <div class="food-item-price">₹${item.price}</div>
                <div class="food-item-actions">
                    <button class="btn btn-primary" onclick="editFoodItem('${item._id}')">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="btn btn-danger" onclick="deleteFoodItem('${item._id}')">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

async function loadReviews() {
    try {
        const res = await fetch(`${API_URL}/reviews/admin/all`, {
            headers: { 'Authorization': `Bearer ${state.token}` }
        });

        const data = await res.json();
        state.reviews = data.data || [];
        displayReviews();

        // Load stats
        const statsRes = await fetch(`${API_URL}/reviews/admin/stats`, {
            headers: { 'Authorization': `Bearer ${state.token}` }
        });
        const statsData = await statsRes.json();
        updateReviewStats(statsData.data);
    } catch (error) {
        console.error('Error loading reviews:', error);
    }
}

function displayReviews() {
    const list = document.getElementById('reviewsList');
    list.innerHTML = state.reviews.map(review => `
        <div class="review-card">
            <div class="review-header">
                <span class="review-author">${review.customerName}</span>
                <span class="review-rating">${'⭐'.repeat(review.rating)}</span>
            </div>
            <div class="review-text">${review.comment}</div>
            <div class="review-details">
                <div class="detail-item">
                    <strong>Food</strong><br>${review.foodQuality}⭐
                </div>
                <div class="detail-item">
                    <strong>Delivery</strong><br>${review.deliveryQuality}⭐
                </div>
                <div class="detail-item">
                    <strong>Packaging</strong><br>${review.packaging}⭐
                </div>
            </div>
        </div>
    `).join('');
}

function updateReviewStats(stats) {
    document.getElementById('avgRating').textContent = stats.averageRating;
    document.getElementById('totalReviews').textContent = stats.totalReviews;
    document.getElementById('foodQualityRating').textContent = stats.averageFoodQuality;
    document.getElementById('deliveryQualityRating').textContent = stats.averageDeliveryQuality;
}

// =============== ORDER OPERATIONS ===============
function openUpdateOrderModal(orderId) {
    state.currentOrderId = orderId;
    const order = state.orders.find(o => o._id === orderId);
    if (order) {
        document.getElementById('newOrderStatus').value = order.status;
    }
    document.getElementById('updateOrderModal').classList.add('active');
}

function closeOrderModal() {
    document.getElementById('updateOrderModal').classList.remove('active');
}

async function updateOrderStatus() {
    const status = document.getElementById('newOrderStatus').value;
    const deliveryTime = document.getElementById('deliveryTime').value;
    const notes = document.getElementById('orderNotes').value;

    try {
        const res = await fetch(`${API_URL}/orders/${state.currentOrderId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${state.token}`
            },
            body: JSON.stringify({ status, deliveryTime, notes })
        });

        const data = await res.json();
        if (data.success) {
            closeOrderModal();
            loadOrders();
            loadAnalytics();
            showNotification('Order status updated successfully', 'success');
        } else {
            showNotification(data.message || 'Failed to update order', 'error');
        }
    } catch (error) {
        showNotification('An error occurred', 'error');
    }
}

async function viewOrderDetails(orderId) {
    const order = state.orders.find(o => o._id === orderId);
    if (!order) return;

    const itemsList = order.items.map(item => 
        `<div style="display: flex; justify-content: space-between; padding: 0.5rem 0;">
            <span>${item.name} x${item.quantity}</span>
            <span>₹${item.subtotal}</span>
        </div>`
    ).join('');

    alert(`Order Details:\n\nID: ${order._id}\nCustomer: ${order.customerId?.name}\nStatus: ${order.status}\nTotal: ₹${order.totalAmount}\nAddress: ${order.deliveryAddress.street}`);
}

// =============== FOOD ITEM OPERATIONS ===============
function openFoodModal() {
    document.getElementById('foodModalTitle').textContent = 'Add New Food Item';
    document.getElementById('foodForm').reset();
    document.getElementById('foodForm').removeAttribute('data-id');
    document.getElementById('foodModal').classList.add('active');
}

function closeFoodModal() {
    document.getElementById('foodModal').classList.remove('active');
}

function editFoodItem(id) {
    const item = state.foodItems.find(f => f._id === id);
    if (!item) {
        showNotification('Food item not found', 'error');
        return;
    }
    
    document.getElementById('foodModalTitle').textContent = 'Edit Food Item';
    document.getElementById('foodName').value = item.name;
    document.getElementById('foodPrice').value = item.price;
    document.getElementById('foodCategory').value = item.category;
    document.getElementById('foodDescription').value = item.description || '';
    document.getElementById('foodImage').value = item.image || '';
    document.getElementById('foodForm').setAttribute('data-id', id);
    document.getElementById('foodModal').classList.add('active');
}

async function saveFoodItem() {
    const id = document.getElementById('foodForm').getAttribute('data-id');
    const name = document.getElementById('foodName').value;
    const price = parseFloat(document.getElementById('foodPrice').value);
    const category = document.getElementById('foodCategory').value;
    const description = document.getElementById('foodDescription').value;
    const image = document.getElementById('foodImage').value;

    try {
        const url = id ? `${API_URL}/food-items/${id}` : `${API_URL}/food-items`;
        const method = id ? 'PUT' : 'POST';

        const res = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${state.token}`
            },
            body: JSON.stringify({ name, price, category, description, image })
        });

        const data = await res.json();
        if (data.success) {
            closeFoodModal();
            loadFoodItems();
            showNotification(id ? 'Food item updated!' : 'Food item added!', 'success');
        } else {
            showNotification(data.message || 'Failed to save food item', 'error');
        }
    } catch (error) {
        showNotification('An error occurred', 'error');
    }
}

async function deleteFoodItem(id) {
    if (!confirm('Are you sure you want to delete this item?')) return;

    try {
        const res = await fetch(`${API_URL}/food-items/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${state.token}` }
        });

        const data = await res.json();
        if (data.success) {
            loadFoodItems();
            showNotification('Food item deleted successfully', 'success');
        } else {
            showNotification('Failed to delete food item', 'error');
        }
    } catch (error) {
        showNotification('An error occurred', 'error');
    }
}

// =============== UTILITY FUNCTIONS ===============
function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification show ${type}`;
    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}
