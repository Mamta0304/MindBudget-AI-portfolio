// ========================================
// NAVIGATION & SHARED UI COMPONENTS
// ========================================

document.addEventListener('DOMContentLoaded', () => {
  enforceAuth();
  injectSidebar();
  highlightActivePage();
  setupMobileNav();
  applyTheme();
});

// ===== REAL AUTH GATE =====
// Uses Firebase onAuthStateChanged when available.
// Falls back to localStorage check for guest mode and offline mode.
function enforceAuth() {
  const isGuestMode = localStorage.getItem('guestMode') === 'true';

  // Guest users are always allowed through
  if (isGuestMode) {
    setupRealtimeListener();
    return;
  }

  if (typeof firebase !== 'undefined' && firebase.auth) {
    // Firebase is loaded — use the real auth state listener
    firebase.auth().onAuthStateChanged(firebaseUser => {
      if (firebaseUser) {
        // Authenticated — keep localStorage cache in sync with real Firebase user
        const cached = JSON.parse(localStorage.getItem('user') || '{}');
        if (cached.uid !== firebaseUser.uid) {
          // UID mismatch — someone tampered with localStorage. Sync from Firebase.
          localStorage.setItem('user', JSON.stringify({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName || firebaseUser.email.split('@')[0]
          }));
        }
        setupRealtimeListener();
      } else {
        // No authenticated Firebase user — redirect regardless of localStorage
        localStorage.removeItem('user');
        window.location.replace('login.html');
      }
    });
  } else {
    // Firebase SDK not available (offline/local dev) — fall back to localStorage check
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) {
      window.location.replace('login.html');
    } else {
      setupRealtimeListener();
    }
  }
}

function injectSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;
  const user = getUser();
  const name = user?.displayName || 'Guest';

  sidebar.innerHTML = `
    <div class="sidebar-header">
      <h2 class="sidebar-logo">💰 MindBudget</h2>
      <button class="sidebar-close" onclick="toggleSidebar()"><i class="fas fa-times"></i></button>
    </div>
    <div class="sidebar-user">
      <div class="user-avatar">${name.charAt(0).toUpperCase()}</div>
      <div class="user-info">
        <p class="user-name">${name}</p>
        <p class="user-email">${user?.email || 'guest'}</p>
      </div>
    </div>
    <nav class="sidebar-nav">
      <a href="dashboard.html" class="nav-link" data-page="dashboard"><i class="fas fa-chart-line"></i><span>Dashboard</span></a>
      <a href="expenses.html" class="nav-link" data-page="expenses"><i class="fas fa-wallet"></i><span>Expenses</span></a>
      <a href="analytics.html" class="nav-link" data-page="analytics"><i class="fas fa-chart-pie"></i><span>Analytics</span></a>
      <a href="budget.html" class="nav-link" data-page="budget"><i class="fas fa-bullseye"></i><span>Budget</span></a>
      <a href="challenges.html" class="nav-link" data-page="challenges"><i class="fas fa-trophy"></i><span>Challenges</span></a>
      <a href="reports.html" class="nav-link" data-page="reports"><i class="fas fa-file-alt"></i><span>Reports</span></a>
      <a href="profile.html" class="nav-link" data-page="profile"><i class="fas fa-user"></i><span>Profile</span></a>
      <a href="settings.html" class="nav-link" data-page="settings"><i class="fas fa-cog"></i><span>Settings</span></a>
    </nav>
    <div class="sidebar-footer">
      <button class="nav-link logout-btn" onclick="handleLogout()"><i class="fas fa-sign-out-alt"></i><span>Logout</span></button>
    </div>
  `;
}

function highlightActivePage() {
  const page = window.location.pathname.split('/').pop().replace('.html', '') || 'dashboard';
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.page === page);
  });
}

function toggleSidebar() {
  document.getElementById('sidebar')?.classList.toggle('open');
}

function setupMobileNav() {
  document.getElementById('menuToggle')?.addEventListener('click', toggleSidebar);
  // Close sidebar on link click (mobile)
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      if (window.innerWidth <= 1024) toggleSidebar();
    });
  });
}

async function handleLogout() {
  if (!confirm('Are you sure you want to logout?')) return;
  const result = await logoutUser();
  // logoutUser() → clearUserData() already removed 'user' and 'guestMode' from localStorage.
  // Redirect unconditionally — Firebase session is signed out.
  window.location.replace('login.html');
}

function applyTheme() {
  const settings = getSettings();
  if (!settings.darkMode) document.body.classList.add('light-mode');
}

// Toast notification
function showToast(message, type = 'info') {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className = `toast ${type} active`;
  setTimeout(() => toast.classList.remove('active'), 3000);
}

// Animated counter
function animateCounter(el, target) {
  const duration = 800;
  const start = parseInt(el.textContent) || 0;
  const diff = target - start;
  const startTime = performance.now();
  function step(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    el.textContent = Math.round(start + diff * progress);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
