// ==================== API BASE URL ====================
const API_BASE = '/api';
const FOOD_API = `${API_BASE}/food-items`;
const USER_API = `${API_BASE}/users`;

// ==================== STATE ====================
let currentUser = JSON.parse(localStorage.getItem('winkitUser')) || null;
let allFoodItems = [];

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
    if (currentUser) showUserInfo();
});

function initializeApp() {
    loadFoodItems();
}

// ==================== EVENT LISTENERS ====================
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', handleNavigation);
    });

    // Auth
    document.getElementById('loginBtn').addEventListener('click', () => showModal('loginModal'));
    document.getElementById('signupBtn').addEventListener('click', () => showModal('signupModal'));
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);

    // Modal close
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', (e) => hideModal(e.target.dataset.modal));
    });

    // Forms
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('signupForm').addEventListener('submit', handleSignup);
    document.getElementById('addItemForm').addEventListener('submit', handleAddItem);
    document.getElementById('editItemForm').addEventListener('submit', handleEditItem);

    // Filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', handleCategoryFilter);
    });

    // Close modal on outside click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) hideModal(modal.id);
        });
    });
}

// ==================== NAVIGATION ====================
function handleNavigation(e) {
    e.preventDefault();
    const page = e.target.dataset.page;

    document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
    e.target.classList.add('active');

    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(`${page}Page`).classList.add('active');

    if (page === 'manage') loadManageItems();
}

// ==================== AUTH ====================
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch(`${USER_API}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const result = await response.json();

        if (result.success) {
            currentUser = result.data;
            localStorage.setItem('winkitUser', JSON.stringify(currentUser));
            showUserInfo();
            hideModal('loginModal');
            showToast('Login successful!');
            e.target.reset();
        } else {
            showToast(result.message || 'Login failed');
        }
    } catch (error) {
        showToast('Error: ' + error.message);
    }
}

async function handleSignup(e) {
    e.preventDefault();
    const name = document.getElementById('signupName').value;
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;

    try {
        const response = await fetch(`${USER_API}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });

        const result = await response.json();

        if (result.success) {
            showToast('Account created! Please login.');
            hideModal('signupModal');
            showModal('loginModal');
            e.target.reset();
        } else {
            showToast(result.message || 'Signup failed');
        }
    } catch (error) {
        showToast('Error: ' + error.message);
    }
}

function handleLogout() {
    currentUser = null;
    localStorage.removeItem('winkitUser');
    hideUserInfo();
    showToast('Logged out');
}

function showUserInfo() {
    document.getElementById('loginBtn').classList.add('hidden');
    document.getElementById('signupBtn').classList.add('hidden');
    document.getElementById('userInfo').classList.remove('hidden');
    document.getElementById('userName').textContent = currentUser.name;
}

function hideUserInfo() {
    document.getElementById('loginBtn').classList.remove('hidden');
    document.getElementById('signupBtn').classList.remove('hidden');
    document.getElementById('userInfo').classList.add('hidden');
}

// ==================== FOOD ITEMS ====================
async function loadFoodItems() {
    try {
        const response = await fetch(`${FOOD_API}`);
        const result = await response.json();

        if (result.success) {
            allFoodItems = result.data;
            displayFoodItems(allFoodItems);
        }
    } catch (error) {
        showToast('Error loading items');
    }
}

function displayFoodItems(items) {
    const grid = document.getElementById('foodGrid');
    
    if (items.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 2rem;">No items found</p>';
        return;
    }

    grid.innerHTML = items.map(item => `
        <div class="food-card">
            <img src="images/${item.image || 'food_1.png'}" alt="${item.name}" class="food-card-image" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
            <div class="food-card-image-fallback" style="display:none;">${getCategoryEmoji(item.category)}</div>
            <div class="food-card-body">
                <span class="food-card-category">${item.category}</span>
                <h3 class="food-card-title">${item.name}</h3>
                <p class="food-card-description">${item.description || 'No description'}</p>
                <div class="food-card-price">$${parseFloat(item.price).toFixed(2)}</div>
            </div>
        </div>
    `).join('');
}

function getCategoryEmoji(category) {
    const emojis = {
        'Pizza': '🍕',
        'Burger': '🍔',
        'Desserts': '🍰',
        'Deserts': '🍰',
        'Drinks': '🥤',
        'Salad': '🥗',
        'Rolls': '🌯'
    };
    return emojis[category] || '🍽️';
}

function handleCategoryFilter(e) {
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');

    const category = e.target.dataset.category;

    if (category === 'all') {
        displayFoodItems(allFoodItems);
    } else {
        const filtered = allFoodItems.filter(item => item.category === category);
        displayFoodItems(filtered);
    }
}

async function handleAddItem(e) {
    e.preventDefault();

    if (!currentUser) {
        showToast('Please login to add items');
        return;
    }

    const itemData = {
        name: document.getElementById('itemName').value,
        description: document.getElementById('itemDescription').value,
        price: parseFloat(document.getElementById('itemPrice').value),
        category: document.getElementById('itemCategory').value,
        image: document.getElementById('itemImage').value || 'default.png'
    };

    try {
        const response = await fetch(`${FOOD_API}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(itemData)
        });

        const result = await response.json();

        if (result.success) {
            showToast('Item added!');
            e.target.reset();
            loadFoodItems();
        } else {
            showToast(result.message || 'Failed to add');
        }
    } catch (error) {
        showToast('Error: ' + error.message);
    }
}

// ==================== MANAGE ====================
async function loadManageItems() {
    try {
        const response = await fetch(`${FOOD_API}`);
        const result = await response.json();

        if (result.success) displayManageItems(result.data);
    } catch (error) {
        showToast('Error loading items');
    }
}

function displayManageItems(items) {
    const tbody = document.getElementById('manageTableBody');
    
    if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No items</td></tr>';
        return;
    }

    tbody.innerHTML = items.map(item => `
        <tr>
            <td>${String(item.id).substring(0, 8)}...</td>
            <td>${item.name}</td>
            <td>${item.description || 'N/A'}</td>
            <td>$${parseFloat(item.price).toFixed(2)}</td>
            <td>${item.category}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-edit btn-sm" onclick="openEditModal('${item.id}')">Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteItem('${item.id}')">Delete</button>
                </div>
            </td>
        </tr>
    `).join('');
}

async function openEditModal(id) {
    if (!currentUser) {
        showToast('Please login to edit');
        return;
    }

    try {
        const response = await fetch(`${FOOD_API}/${id}`);
        const result = await response.json();

        if (result.success) {
            const item = result.data;
            document.getElementById('editItemId').value = item.id;
            document.getElementById('editItemName').value = item.name;
            document.getElementById('editItemDescription').value = item.description || '';
            document.getElementById('editItemPrice').value = item.price;
            document.getElementById('editItemCategory').value = item.category;
            document.getElementById('editItemImage').value = item.image || '';
            showModal('editModal');
        }
    } catch (error) {
        showToast('Error loading item');
    }
}

async function handleEditItem(e) {
    e.preventDefault();

    const id = document.getElementById('editItemId').value;
    const itemData = {
        name: document.getElementById('editItemName').value,
        description: document.getElementById('editItemDescription').value,
        price: parseFloat(document.getElementById('editItemPrice').value),
        category: document.getElementById('editItemCategory').value,
        image: document.getElementById('editItemImage').value
    };

    try {
        const response = await fetch(`${FOOD_API}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(itemData)
        });

        const result = await response.json();

        if (result.success) {
            showToast('Item updated!');
            hideModal('editModal');
            loadManageItems();
            loadFoodItems();
        } else {
            showToast(result.message || 'Failed to update');
        }
    } catch (error) {
        showToast('Error: ' + error.message);
    }
}

async function deleteItem(id) {
    if (!currentUser) {
        showToast('Please login to delete');
        return;
    }

    if (!confirm('Delete this item?')) return;

    try {
        const response = await fetch(`${FOOD_API}/${id}`, { method: 'DELETE' });
        const result = await response.json();

        if (result.success) {
            showToast('Item deleted!');
            loadManageItems();
            loadFoodItems();
        } else {
            showToast(result.message || 'Failed to delete');
        }
    } catch (error) {
        showToast('Error: ' + error.message);
    }
}

// ==================== UTILITIES ====================
function showModal(modalId) {
    document.getElementById(modalId).classList.remove('hidden');
}

function hideModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 3000);
}