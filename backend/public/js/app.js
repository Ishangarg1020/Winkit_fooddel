const API_BASE = "/api";
const FOOD_API = `${API_BASE}/food-items`;
const USER_API = `${API_BASE}/users`;

let currentUser = JSON.parse(localStorage.getItem("winkitUser")) || null;
let authToken = localStorage.getItem("winkitToken") || "";
let allFoodItems = [];
let googleClientId = "";
const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
});

// App bootstrap

document.addEventListener("DOMContentLoaded", () => {
    initializeApp();
    setupEventListeners();
    if (currentUser && authToken) showUserInfo();
});

async function initializeApp() {
    await loadPublicConfig();
    loadFoodItems();
    waitForGoogleSdk();
}

async function loadPublicConfig() {
    try {
        const response = await fetch(`${API_BASE}/config`);
        const config = await response.json();
        googleClientId = config.googleClientId || "";
    } catch (error) {
        googleClientId = "";
    }
}

function waitForGoogleSdk(retries = 12) {
    if (window.google && window.google.accounts && window.google.accounts.id) {
        initializeGoogleLogin();
        return;
    }

    if (retries > 0) {
        setTimeout(() => waitForGoogleSdk(retries - 1), 500);
    }
}

function setupEventListeners() {
    document.querySelectorAll(".nav-link").forEach((link) => {
        link.addEventListener("click", handleNavigation);
    });

    document.getElementById("loginBtn").addEventListener("click", () => showModal("loginModal"));
    document.getElementById("signupBtn").addEventListener("click", () => showModal("signupModal"));
    document.getElementById("logoutBtn").addEventListener("click", handleLogout);

    document.querySelectorAll(".modal-close").forEach((btn) => {
        btn.addEventListener("click", (e) => hideModal(e.target.dataset.modal));
    });

    document.getElementById("loginForm").addEventListener("submit", handleLogin);
    document.getElementById("signupForm").addEventListener("submit", handleSignup);
    document.getElementById("addItemForm").addEventListener("submit", handleAddItem);
    document.getElementById("editItemForm").addEventListener("submit", handleEditItem);

    document.querySelectorAll(".filter-btn").forEach((btn) => {
        btn.addEventListener("click", handleCategoryFilter);
    });

    document.querySelectorAll(".modal").forEach((modal) => {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) hideModal(modal.id);
        });
    });
}

function getAuthHeaders() {
    const headers = { "Content-Type": "application/json" };
    if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
    }
    return headers;
}

function handleNavigation(e) {
    e.preventDefault();

    const page = e.target.dataset.page;
    setActivePage(page, e.target);

    if (page === "manage") loadManageItems();
}

function setActivePage(page, activeLink) {
    document.querySelectorAll(".nav-link").forEach((link) => link.classList.remove("active"));
    activeLink.classList.add("active");

    document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
    document.getElementById(`${page}Page`).classList.add("active");
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;

    try {
        const response = await fetch(`${USER_API}/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });

        const result = await response.json();
        if (!response.ok || !result.success) {
            showToast(result.message || "Login failed");
            return;
        }

        setSession(result.data, result.token);
        showUserInfo();
        hideModal("loginModal");
        showToast("Login successful");
        e.target.reset();
    } catch (error) {
        showToast(`Error: ${error.message}`);
    }
}

async function handleSignup(e) {
    e.preventDefault();
    const name = document.getElementById("signupName").value;
    const email = document.getElementById("signupEmail").value;
    const password = document.getElementById("signupPassword").value;
    const profilePic = document.getElementById("signupProfilePic").files[0];

    const formData = new FormData();
    formData.append("name", name);
    formData.append("email", email);
    formData.append("password", password);
    if (profilePic) formData.append("profilePic", profilePic);

    try {
        const response = await fetch(`${USER_API}`, {
            method: "POST",
            body: formData
        });

        const result = await response.json();
        if (!response.ok || !result.success) {
            showToast(result.message || "Signup failed");
            return;
        }

        showToast("Account created. Please login.");
        hideModal("signupModal");
        showModal("loginModal");
        e.target.reset();
    } catch (error) {
        showToast(`Error: ${error.message}`);
    }
}

function setSession(user, token) {
    currentUser = user;
    authToken = token || "";
    localStorage.setItem("winkitUser", JSON.stringify(currentUser));
    localStorage.setItem("winkitToken", authToken);
}

function clearSession() {
    currentUser = null;
    authToken = "";
    localStorage.removeItem("winkitUser");
    localStorage.removeItem("winkitToken");
}

function handleLogout() {
    clearSession();
    hideUserInfo();
    showToast("Logged out");
}

function showUserInfo() {
    const avatar = document.getElementById("userAvatar");
    document.getElementById("loginBtn").classList.add("hidden");
    document.getElementById("signupBtn").classList.add("hidden");
    document.getElementById("userInfo").classList.remove("hidden");
    document.getElementById("userName").textContent = currentUser?.name || "User";

    if (currentUser?.profilePic) {
        avatar.src = currentUser.profilePic;
        avatar.classList.remove("hidden");
    } else {
        avatar.classList.add("hidden");
    }
}

function hideUserInfo() {
    document.getElementById("loginBtn").classList.remove("hidden");
    document.getElementById("signupBtn").classList.remove("hidden");
    document.getElementById("userInfo").classList.add("hidden");
}

function initializeGoogleLogin() {
    if (!window.google || !window.google.accounts || !window.google.accounts.id) {
        return;
    }

    const clientId = googleClientId;
    if (!clientId) {
        document.getElementById("googleLoginMount").textContent = "Google login not configured";
        return;
    }

    window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleGoogleCredential
    });

    window.google.accounts.id.renderButton(document.getElementById("googleLoginMount"), {
        theme: "outline",
        size: "large",
        text: "signin_with"
    });
}

async function handleGoogleCredential(response) {
    try {
        const apiResponse = await fetch(`${USER_API}/google`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ credential: response.credential })
        });

        const result = await apiResponse.json();
        if (!apiResponse.ok || !result.success) {
            showToast(result.message || "Google login failed");
            return;
        }

        setSession(result.data, result.token);
        showUserInfo();
        hideModal("loginModal");
        showToast("Google login successful");
    } catch (error) {
        showToast(`Error: ${error.message}`);
    }
}

async function loadFoodItems() {
    try {
        const response = await fetch(`${FOOD_API}`);
        const result = await response.json();

        if (result.success) {
            allFoodItems = result.data;
            displayFoodItems(allFoodItems);
        }
    } catch (error) {
        showToast("Error loading items");
    }
}

function displayFoodItems(items) {
    const grid = document.getElementById("foodGrid");

    if (items.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 2rem;">No items found</p>';
        return;
    }

    grid.innerHTML = items.map((item) => createFoodCardMarkup(item)).join("");
}

function createFoodCardMarkup(item) {
    return `
        <div class="food-card">
            <img src="${resolveImageUrl(item.image)}" alt="${item.name}" class="food-card-image" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
            <div class="food-card-image-fallback" style="display:none;">${getCategoryEmoji(item.category)}</div>
            <div class="food-card-body">
                <span class="food-card-category">${item.category}</span>
                <h3 class="food-card-title">${item.name}</h3>
                <p class="food-card-description">${item.description || "No description"}</p>
                <div class="food-card-price">${formatPriceInr(item.price)}</div>
            </div>
        </div>
    `;
}

function formatPriceInr(value) {
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return INR_FORMATTER.format(0);
    return INR_FORMATTER.format(numericValue);
}

function resolveImageUrl(image) {
    if (!image) return "images/food_1.png";
    if (image.startsWith("http") || image.startsWith("/")) return image;
    return `images/${image}`;
}

function getCategoryEmoji(category) {
    const emojis = {
        Pizza: "🍕",
        Burger: "🍔",
        Desserts: "🍰",
        Deserts: "🍰",
        Drinks: "🥤",
        Salad: "🥗",
        Rolls: "🌯"
    };
    return emojis[category] || "🍽️";
}

function handleCategoryFilter(e) {
    document.querySelectorAll(".filter-btn").forEach((btn) => btn.classList.remove("active"));
    e.target.classList.add("active");

    const category = e.target.dataset.category;
    if (category === "all") {
        displayFoodItems(allFoodItems);
    } else {
        displayFoodItems(allFoodItems.filter((item) => item.category === category));
    }
}

async function handleAddItem(e) {
    e.preventDefault();

    if (!currentUser || !authToken) {
        showToast("Please login to add items");
        return;
    }

    const itemData = {
        name: document.getElementById("itemName").value,
        description: document.getElementById("itemDescription").value,
        price: parseFloat(document.getElementById("itemPrice").value),
        category: document.getElementById("itemCategory").value,
        image: document.getElementById("itemImage").value || "default.png"
    };

    try {
        const response = await fetch(`${FOOD_API}`, {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(itemData)
        });

        const result = await response.json();
        if (!response.ok || !result.success) {
            showToast(result.message || "Failed to add");
            return;
        }

        showToast("Item added");
        e.target.reset();
        loadFoodItems();
    } catch (error) {
        showToast(`Error: ${error.message}`);
    }
}

async function loadManageItems() {
    try {
        const response = await fetch(`${FOOD_API}`);
        const result = await response.json();
        if (result.success) displayManageItems(result.data);
    } catch (error) {
        showToast("Error loading items");
    }
}

function displayManageItems(items) {
    const tbody = document.getElementById("manageTableBody");

    if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No items</td></tr>';
        return;
    }

    tbody.innerHTML = items.map((item) => createManageRowMarkup(item)).join("");
}

function createManageRowMarkup(item) {
    return `
        <tr>
            <td>${String(item._id).substring(0, 8)}...</td>
            <td>${item.name}</td>
            <td>${item.description || "N/A"}</td>
            <td>${formatPriceInr(item.price)}</td>
            <td>${item.category}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-edit btn-sm" onclick="openEditModal('${item._id}')">Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteItem('${item._id}')">Delete</button>
                </div>
            </td>
        </tr>
    `;
}

async function openEditModal(id) {
    if (!currentUser || !authToken) {
        showToast("Please login to edit");
        return;
    }

    try {
        const response = await fetch(`${FOOD_API}/${id}`);
        const result = await response.json();

        if (result.success) {
            const item = result.data;
            document.getElementById("editItemId").value = item._id;
            document.getElementById("editItemName").value = item.name;
            document.getElementById("editItemDescription").value = item.description || "";
            document.getElementById("editItemPrice").value = item.price;
            document.getElementById("editItemCategory").value = item.category;
            document.getElementById("editItemImage").value = item.image || "";
            showModal("editModal");
        }
    } catch (error) {
        showToast("Error loading item");
    }
}

async function handleEditItem(e) {
    e.preventDefault();

    const id = document.getElementById("editItemId").value;
    const itemData = {
        name: document.getElementById("editItemName").value,
        description: document.getElementById("editItemDescription").value,
        price: parseFloat(document.getElementById("editItemPrice").value),
        category: document.getElementById("editItemCategory").value,
        image: document.getElementById("editItemImage").value
    };

    try {
        const response = await fetch(`${FOOD_API}/${id}`, {
            method: "PUT",
            headers: getAuthHeaders(),
            body: JSON.stringify(itemData)
        });

        const result = await response.json();
        if (!response.ok || !result.success) {
            showToast(result.message || "Failed to update");
            return;
        }

        showToast("Item updated");
        hideModal("editModal");
        loadManageItems();
        loadFoodItems();
    } catch (error) {
        showToast(`Error: ${error.message}`);
    }
}

async function deleteItem(id) {
    if (!currentUser || !authToken) {
        showToast("Please login to delete");
        return;
    }

    if (!confirm("Delete this item?")) return;

    try {
        const response = await fetch(`${FOOD_API}/${id}`, {
            method: "DELETE",
            headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
        });

        const result = await response.json();
        if (!response.ok || !result.success) {
            showToast(result.message || "Failed to delete");
            return;
        }

        showToast("Item deleted");
        loadManageItems();
        loadFoodItems();
    } catch (error) {
        showToast(`Error: ${error.message}`);
    }
}

window.openEditModal = openEditModal;
window.deleteItem = deleteItem;

function showModal(modalId) {
    document.getElementById(modalId).classList.remove("hidden");
}

function hideModal(modalId) {
    document.getElementById(modalId).classList.add("hidden");
}

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), 3000);
}