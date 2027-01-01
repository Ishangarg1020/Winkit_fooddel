// API URL
const API_URL = 'http://localhost:3001/api';

// State
const state = {
    foodItems: [],
    filteredItems: [],
    selectedCategory: 'all',
    searchQuery: ''
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadFoodItems();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    // Search
    document.getElementById('searchInput').addEventListener('input', (e) => {
        state.searchQuery = e.target.value.toLowerCase();
        filterItems();
    });

    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            state.selectedCategory = e.target.dataset.filter;
            filterItems();
        });
    });

    // Hamburger menu
    const hamburger = document.getElementById('hamburger');
    if (hamburger) {
        hamburger.addEventListener('click', () => {
            const menu = document.querySelector('.navbar-menu');
            menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
        });
    }

    // Close modal on background click
    document.getElementById('foodModal').addEventListener('click', (e) => {
        if (e.target.id === 'foodModal') {
            closeFoodModal();
        }
    });
}

// Load Food Items
async function loadFoodItems() {
    try {
        const response = await fetch(`${API_URL}/food-items`);
        const data = await response.json();
        state.foodItems = data.data || [];
        displayFoodItems(state.foodItems);
    } catch (error) {
        console.error('Error loading food items:', error);
    }
}

// Display Food Items
function displayFoodItems(items) {
    const grid = document.getElementById('menuGrid');
    const emptyState = document.getElementById('emptyState');

    if (items.length === 0) {
        grid.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    }

    emptyState.style.display = 'none';
    grid.innerHTML = items.map(item => `
        <div class="food-card" onclick="openFoodModal('${item._id}', '${item.name}', '${item.description}', '${item.price}', '${item.category}', '${item.image || '/images/placeholder.jpg'}')">
            <img src="${item.image || '/images/placeholder.jpg'}" alt="${item.name}" class="food-image" onerror="this.src='/images/placeholder.jpg'">
            <div class="food-card-body">
                <div class="food-name">${item.name}</div>
                <div class="food-category">${item.category}</div>
                <div class="food-description">${item.description}</div>
                <div class="food-rating">
                    <i class="fas fa-star"></i>
                    <span>4.5</span>
                    <span>(${Math.floor(Math.random() * 200)}+ reviews)</span>
                </div>
                <div class="food-footer">
                    <span class="food-price">₹${item.price}</span>
                </div>
            </div>
        </div>
    `).join('');
}

// Filter Items
function filterItems() {
    const filtered = state.foodItems.filter(item => {
        const matchesCategory = state.selectedCategory === 'all' || item.category === state.selectedCategory;
        const matchesSearch = item.name.toLowerCase().includes(state.searchQuery) ||
                            item.description.toLowerCase().includes(state.searchQuery);
        return matchesCategory && matchesSearch;
    });
    displayFoodItems(filtered);
}

// Open Food Modal
function openFoodModal(id, name, description, price, category, image) {
    const modal = document.getElementById('foodModal');
    document.getElementById('foodModalName').textContent = name;
    document.getElementById('foodModalDescription').textContent = description;
    document.getElementById('foodModalPrice').textContent = `₹${price}`;
    document.getElementById('foodModalImage').src = image || '/images/placeholder.jpg';
    modal.classList.add('active');
}

// Close Food Modal
function closeFoodModal() {
    document.getElementById('foodModal').classList.remove('active');
}

// Go to Login
function goToLogin() {
    window.location.href = 'customer-new.html';
}

// Keep menu open on larger screens
window.addEventListener('resize', () => {
    if (window.innerWidth > 768) {
        const menu = document.querySelector('.navbar-menu');
        if (menu) menu.style.display = 'flex';
    }
});
