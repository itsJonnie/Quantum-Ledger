// Demo data for testing
const demoCoins = [
  {
    id: "bitcoin",
    name: "Bitcoin",
    symbol: "btc",
    current_price: 43250.50,
    price_change_percentage_24h: 2.15,
    market_cap: 850000000000,
    total_volume: 25000000000,
    image: "https://assets.coingecko.com/coins/images/1/large/bitcoin.png"
  },
  {
    id: "ethereum",
    name: "Ethereum",
    symbol: "eth",
    current_price: 2650.75,
    price_change_percentage_24h: 1.85,
    market_cap: 320000000000,
    total_volume: 15000000000,
    image: "https://assets.coingecko.com/coins/images/279/large/ethereum.png"
  },
  {
    id: "binancecoin",
    name: "BNB",
    symbol: "bnb",
    current_price: 315.20,
    price_change_percentage_24h: -0.45,
    market_cap: 48000000000,
    total_volume: 1200000000,
    image: "https://assets.coingecko.com/coins/images/825/large/bnb-icon2_2x.png"
  },
  {
    id: "solana",
    name: "Solana",
    symbol: "sol",
    current_price: 98.45,
    price_change_percentage_24h: 5.20,
    market_cap: 42000000000,
    total_volume: 2800000000,
    image: "https://assets.coingecko.com/coins/images/4128/large/solana.png"
  },
  {
    id: "cardano",
    name: "Cardano",
    symbol: "ada",
    current_price: 0.52,
    price_change_percentage_24h: 3.15,
    market_cap: 18000000000,
    total_volume: 850000000,
    image: "https://assets.coingecko.com/coins/images/975/large/cardano.png"
  }
];

// Simple local storage authentication for testing
let currentUser = null;
let currentCoins = [];

const elements = {
  marketCap: document.getElementById("marketCap"),
  volume24h: document.getElementById("volume24h"),
  btcDominance: document.getElementById("btcDominance"),
  tbody: document.getElementById("coinsTbody"),
  errorBanner: document.getElementById("errorBanner"),
  errorMessage: document.getElementById("errorMessage"),
  refreshBtn: document.getElementById("refreshBtn"),
  retryBtn: document.getElementById("retryBtn"),
  authButtons: document.getElementById("authButtons"),
  userMenu: document.getElementById("userMenu"),
  welcomeText: document.getElementById("welcomeText"),
  loginBtn: document.getElementById("loginBtn"),
  registerBtn: document.getElementById("registerBtn"),
  logoutBtn: document.getElementById("logoutBtn"),
  favoritesBtn: document.getElementById("favoritesBtn"),
  alertsBtn: document.getElementById("alertsBtn"),
  userFeatures: document.getElementById("userFeatures"),
  favoritesList: document.getElementById("favoritesList"),
  alertsList: document.getElementById("alertsList"),
  alertForm: document.getElementById("alertForm"),
  alertCoin: document.getElementById("alertCoin"),
  alertPrice: document.getElementById("alertPrice"),
  alertType: document.getElementById("alertType"),
  actionColumn: document.getElementById("actionColumn")
};

// Simple authentication functions for testing
function login(email, password) {
  console.log('Login attempt:', email);
  currentUser = { email: email, username: email.split('@')[0] };
  updateUIForUser();
  return currentUser;
}

function register(email, password, username) {
  console.log('Registration attempt:', email, username);
  currentUser = { email: email, username: username };
  updateUIForUser();
  return currentUser;
}

function logout() {
  currentUser = null;
  // Clear any stored authentication data
  localStorage.removeItem('authToken');
  localStorage.removeItem('currentUser');
  updateUIForUser();
}

function formatCurrency(value) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
  } catch {
    return `$${Number(value).toLocaleString()}`;
  }
}

function formatCompact(value, options = {}) {
  try {
    return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1, ...options }).format(value);
  } catch {
    return Number(value).toLocaleString();
  }
}

function setError(message) {
  elements.errorMessage.textContent = message || "Unable to load data. Please try again.";
  elements.errorBanner.hidden = false;
}

function clearError() {
  elements.errorBanner.hidden = true;
}

function renderCoinsTable(coins) {
  currentCoins = coins;
  const fragment = document.createDocumentFragment();
  coins.forEach((coin, index) => {
    const row = document.createElement("tr");

    const rankCell = document.createElement("td");
    rankCell.textContent = String(index + 1);
    row.appendChild(rankCell);

    const nameCell = document.createElement("td");
    const nameWrap = document.createElement("div");
    nameWrap.style.display = "flex";
    nameWrap.style.alignItems = "center";
    nameWrap.style.gap = "10px";
    const img = document.createElement("img");
    img.src = coin.image;
    img.alt = `${coin.name} logo`;
    img.width = 20;
    img.height = 20;
    img.referrerPolicy = "no-referrer";
    const label = document.createElement("span");
    label.textContent = `${coin.name} (${coin.symbol.toUpperCase()})`;
    nameWrap.appendChild(img);
    nameWrap.appendChild(label);
    nameCell.appendChild(nameWrap);
    row.appendChild(nameCell);

    const priceCell = document.createElement("td");
    priceCell.className = "price";
    priceCell.textContent = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(coin.current_price);
    row.appendChild(priceCell);

    const changeCell = document.createElement("td");
    const change = coin.price_change_percentage_24h;
    changeCell.textContent = `${change?.toFixed(2) ?? "0.00"}%`;
    changeCell.className = change >= 0 ? "change-pos" : "change-neg";
    row.appendChild(changeCell);

    const mcapCell = document.createElement("td");
    mcapCell.textContent = formatCompact(coin.market_cap);
    row.appendChild(mcapCell);

    const volCell = document.createElement("td");
    volCell.textContent = formatCompact(coin.total_volume);
    row.appendChild(volCell);

    // Add favorite button if user is logged in
    if (currentUser) {
      const actionCell = document.createElement("td");
      const favBtn = document.createElement("button");
      favBtn.textContent = "⭐";
      favBtn.className = "btn-favorite";
      favBtn.onclick = () => toggleFavorite(coin);
      actionCell.appendChild(favBtn);
      row.appendChild(actionCell);
    }

    fragment.appendChild(row);
  });

  elements.tbody.innerHTML = "";
  elements.tbody.appendChild(fragment);
}

function loadGlobalStats() {
  // Use demo data - no API calls
  elements.marketCap.textContent = formatCurrency(2500000000000);
  elements.volume24h.textContent = formatCurrency(85000000000);
  elements.btcDominance.textContent = "56.20%";
}

function loadTopCoins() {
  // Use demo data - no API calls
  renderCoinsTable(demoCoins);
}

function loadAll() {
  clearError();
  loadGlobalStats();
  loadTopCoins();
}

// User-specific functions (simplified for testing)
function toggleFavorite(coin) {
  if (!currentUser) return;
  alert(`Added ${coin.name} to favorites! (Demo mode)`);
}

function loadFavorites() {
  if (!currentUser) return;
  elements.favoritesList.innerHTML = '<p class="empty-state">Demo mode - favorites not saved</p>';
}

function loadAlerts() {
  if (!currentUser) return;
  elements.alertsList.innerHTML = '<p class="empty-state">Demo mode - alerts not saved</p>';
}

function updateUIForUser() {
  console.log('updateUIForUser called, currentUser:', currentUser);
  console.log('elements.authButtons:', elements.authButtons);
  console.log('elements.userMenu:', elements.userMenu);
  
  if (currentUser) {
    elements.authButtons.hidden = true;
    elements.userMenu.hidden = false;
    elements.welcomeText.textContent = `Welcome, ${currentUser.username}!`;
    elements.actionColumn.hidden = false;
    loadFavorites();
    loadAlerts();
    populateAlertCoinSelect();
  } else {
    elements.authButtons.hidden = false;
    elements.userMenu.hidden = true;
    elements.actionColumn.hidden = true;
    elements.userFeatures.hidden = true;
  }
}

function populateAlertCoinSelect() {
  if (!currentCoins) return;
  
  elements.alertCoin.innerHTML = '<option value="">Select a coin...</option>' +
    currentCoins.map(coin => 
      `<option value="${coin.id}">${coin.name} (${coin.symbol.toUpperCase()})</option>`
    ).join('');
}

function showLoginModal() {
  const modal = document.createElement('div');
  modal.innerHTML = `
    <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 1000;">
      <div style="background: var(--surface); padding: 20px; border-radius: 10px; max-width: 400px; width: 90%;">
        <h2>Login</h2>
        <form id="loginForm">
          <input type="email" placeholder="Email" id="email" required style="width: 100%; padding: 10px; margin: 5px 0; border: 1px solid var(--neon-cyan); background: var(--bg-1); color: var(--text-0); border-radius: 5px;">
          <input type="password" placeholder="Password" id="password" required style="width: 100%; padding: 10px; margin: 5px 0; border: 1px solid var(--neon-cyan); background: var(--bg-1); color: var(--text-0); border-radius: 5px;">
          <button type="submit" style="width: 100%; padding: 10px; margin: 10px 0; background: var(--neon-cyan); color: var(--bg-0); border: none; border-radius: 5px; cursor: pointer;">Login</button>
        </form>
        <p>Don't have an account? <a href="#" id="showRegister" style="color: var(--neon-pink);">Register</a></p>
        <button onclick="this.parentElement.parentElement.remove()" style="position: absolute; top: 10px; right: 15px; background: none; border: none; color: var(--text-1); cursor: pointer; font-size: 20px;">×</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  document.getElementById('loginForm').onsubmit = (e) => {
    e.preventDefault();
    try {
      login(document.getElementById('email').value, document.getElementById('password').value);
      modal.remove();
    } catch (error) {
      alert('Login failed: ' + error.message);
    }
  };

  document.getElementById('showRegister').onclick = (e) => {
    e.preventDefault();
    modal.remove();
    showRegisterModal();
  };
}

function showRegisterModal() {
  const modal = document.createElement('div');
  modal.innerHTML = `
    <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 1000;">
      <div style="background: var(--surface); padding: 20px; border-radius: 10px; max-width: 400px; width: 90%;">
        <h2>Register</h2>
        <form id="registerForm">
          <input type="text" placeholder="Username" id="username" required style="width: 100%; padding: 10px; margin: 5px 0; border: 1px solid var(--neon-cyan); background: var(--bg-1); color: var(--text-0); border-radius: 5px;">
          <input type="email" placeholder="Email" id="email" required style="width: 100%; padding: 10px; margin: 5px 0; border: 1px solid var(--neon-cyan); background: var(--bg-1); color: var(--text-0); border-radius: 5px;">
          <input type="password" placeholder="Password" id="password" required style="width: 100%; padding: 10px; margin: 5px 0; border: 1px solid var(--neon-cyan); background: var(--bg-1); color: var(--text-0); border-radius: 5px;">
          <button type="submit" style="width: 100%; padding: 10px; margin: 10px 0; background: var(--neon-pink); color: var(--bg-0); border: none; border-radius: 5px; cursor: pointer;">Register</button>
        </form>
        <p>Already have an account? <a href="#" id="showLogin" style="color: var(--neon-cyan);">Login</a></p>
        <button onclick="this.parentElement.parentElement.remove()" style="position: absolute; top: 10px; right: 15px; background: none; border: none; color: var(--text-1); cursor: pointer; font-size: 20px;">×</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  document.getElementById('registerForm').onsubmit = (e) => {
    e.preventDefault();
    try {
      register(
        document.getElementById('email').value,
        document.getElementById('password').value,
        document.getElementById('username').value
      );
      modal.remove();
    } catch (error) {
      alert('Registration failed: ' + error.message);
    }
  };

  document.getElementById('showLogin').onclick = (e) => {
    e.preventDefault();
    modal.remove();
    showLoginModal();
  };
}

function attachEvents() {
  elements.refreshBtn?.addEventListener("click", () => loadAll());
  elements.retryBtn?.addEventListener("click", () => loadAll());
  
  // Art of War button
  document.getElementById('artOfWarBtn')?.addEventListener("click", () => {
    window.location.href = 'art-of-war.html';
  });
  
  elements.loginBtn?.addEventListener("click", showLoginModal);
  elements.registerBtn?.addEventListener("click", showRegisterModal);
  elements.logoutBtn?.addEventListener("click", () => {
    logout();
    loadAll();
  });
  
  elements.favoritesBtn?.addEventListener("click", () => {
    elements.userFeatures.hidden = false;
    loadFavorites();
  });
  
  elements.alertsBtn?.addEventListener("click", () => {
    elements.userFeatures.hidden = false;
    loadAlerts();
  });
  
  elements.alertForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    alert('Demo mode - alert not saved');
    elements.alertForm.reset();
  });
}

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  // Clear any existing authentication state and stored data
  currentUser = null;
  localStorage.removeItem('authToken');
  localStorage.removeItem('currentUser');
  
  Object.assign(elements, {
    marketCap: document.getElementById("marketCap"),
    volume24h: document.getElementById("volume24h"),
    btcDominance: document.getElementById("btcDominance"),
    tbody: document.getElementById("coinsTbody"),
    errorBanner: document.getElementById("errorBanner"),
    errorMessage: document.getElementById("errorMessage"),
    refreshBtn: document.getElementById("refreshBtn"),
    retryBtn: document.getElementById("retryBtn"),
    authButtons: document.getElementById("authButtons"),
    userMenu: document.getElementById("userMenu"),
    welcomeText: document.getElementById("welcomeText"),
    loginBtn: document.getElementById("loginBtn"),
    registerBtn: document.getElementById("registerBtn"),
    logoutBtn: document.getElementById("logoutBtn"),
    favoritesBtn: document.getElementById("favoritesBtn"),
    alertsBtn: document.getElementById("alertsBtn"),
    userFeatures: document.getElementById("userFeatures"),
    favoritesList: document.getElementById("favoritesList"),
    alertsList: document.getElementById("alertsList"),
    alertForm: document.getElementById("alertForm"),
    alertCoin: document.getElementById("alertCoin"),
    alertPrice: document.getElementById("alertPrice"),
    alertType: document.getElementById("alertType"),
    actionColumn: document.getElementById("actionColumn")
  });

  attachEvents();
  loadAll();
  
  // Ensure elements are loaded before updating UI
  setTimeout(() => {
    updateUIForUser(); // This will show login/register buttons
  }, 100);
});