// ========================================
// SETTINGS PAGE - App Configuration
// ========================================

document.addEventListener('DOMContentLoaded', () => {
  loadSettings();
  setupSettingsHandlers();
});

function loadSettings() {
  const settings = getSettings();
  document.getElementById('themeToggle').checked = settings.darkMode !== false;
  document.getElementById('notifToggle').checked = settings.notifications !== false;
  document.getElementById('currencySelect').value = settings.currency || 'INR';
  const personalityEl = document.getElementById('personalitySelect');
  if (personalityEl) personalityEl.value = settings.personality || 'savage';
  const user = getUser();
  document.getElementById('accountEmail').textContent = user?.email || 'Guest Mode (no account)';
}

function setupSettingsHandlers() {
  // Theme toggle
  document.getElementById('themeToggle').addEventListener('change', (e) => {
    const darkMode = e.target.checked;
    const settings = getSettings();
    settings.darkMode = darkMode;
    saveSettings(settings);

    if (darkMode) {
      document.body.classList.remove('light-mode');
    } else {
      document.body.classList.add('light-mode');
    }

    showToast(darkMode ? 'Dark mode enabled' : 'Light mode enabled', 'success');
  });

  // Notifications toggle
  document.getElementById('notifToggle').addEventListener('change', (e) => {
    const notifications = e.target.checked;
    const settings = getSettings();
    settings.notifications = notifications;
    saveSettings(settings);
    showToast(notifications ? 'Notifications enabled' : 'Notifications disabled', 'success');
  });

  // Currency select
  document.getElementById('currencySelect').addEventListener('change', (e) => {
    const currency = e.target.value;
    const settings = getSettings();
    settings.currency = currency;
    saveSettings(settings);
    showToast(`Currency set to ${currency}`, 'success');
  });

  // Personality select
  const personalityEl = document.getElementById('personalitySelect');
  if (personalityEl) {
    personalityEl.addEventListener('change', (e) => {
      const personality = e.target.value;
      const settings = getSettings();
      settings.personality = personality;
      saveSettings(settings);
      const labels = { savage: '💀 Savage mode activated', motivational: '🌟 Motivational mode on', supportive: '🫂 Supportive mode enabled', memelord: '😂 Meme Lord unleashed' };
      showToast(labels[personality] || 'Personality updated', 'success');
    });
  }

  // Logout button
  document.getElementById('logoutBtn').addEventListener('click', () => {
    handleLogout();
  });

  // Clear data button
  document.getElementById('clearDataBtn').addEventListener('click', clearAllData);
}

function clearAllData() {
  if (!confirm('Are you sure you want to clear ALL data? This action cannot be undone.')) return;
  if (!confirm('This will delete all expenses, budget, settings and goals. Continue?')) return;

  // Use the uid-prefixed key helpers so the correct keys are removed
  const keysToRemove = [
    'expenses', 'budget', 'settings', 'financialPlan',
    'xpData', 'financialGoals', 'monthlyHistory',
    'financialDiary', 'reminderHistory', 'lastReminderTime',
    'checkInShownDate', 'lastStreakCelebrated'
  ];
  keysToRemove.forEach(k => userRemove(k));

  showToast('All data cleared successfully', 'success');

  // Reload after a short delay
  setTimeout(() => {
    window.location.reload();
  }, 1500);
}

