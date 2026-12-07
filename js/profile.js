// ========================================
// PROFILE PAGE - User Profile & Stats
// ========================================

document.addEventListener('DOMContentLoaded', () => {
  loadProfileData();
});

window.addEventListener('dataSync', loadProfileData);
window.addEventListener('settingsUpdated', loadProfileData);
window.addEventListener('expenseAdded', loadProfileData);

function loadProfileData() {
  loadUserInfo();
  loadStats();
  loadHealthScore();
  loadSpendingSummary();
}

function loadUserInfo() {
  const user = getUser();
  const name = user?.displayName || 'Guest User';
  const email = user?.email || 'guest@mindbudget.app';
  const joinDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long' })
    : 'Recently';

  document.getElementById('profileAvatar').textContent = name.charAt(0).toUpperCase();
  document.getElementById('profileName').textContent = name;
  document.getElementById('profileEmail').textContent = email;
  document.getElementById('profileJoined').textContent = `Member since ${joinDate}`;
}

function loadStats() {
  const expenses = getExpenses();
  const totalAmount = expenses.reduce((sum, e) => sum + e.amount, 0);
  const avg = expenses.length > 0 ? totalAmount / expenses.length : 0;

  // Reuse shared helpers from firestoreService.js
  const catTotals = getCategoryTotals();
  const topCat = Object.entries(catTotals).sort((a, b) => b[1] - a[1])[0];

  // Top mood by count
  const moodCounts = {};
  expenses.forEach(e => { if (e.mood) moodCounts[e.mood] = (moodCounts[e.mood] || 0) + 1; });
  const topMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0];

  const streak = getSavingStreak();

  document.getElementById('statTotalExpenses').textContent = expenses.length;
  document.getElementById('statTotalSpent').textContent = formatCurrency(totalAmount);
  document.getElementById('statAvgExpense').textContent = formatCurrency(avg);
  document.getElementById('statTopCategory').textContent = topCat ? topCat[0] : '-';
  document.getElementById('statTopMood').textContent = topMood ? topMood[0] : '-';
  document.getElementById('statStreak').textContent = streak;
}

function loadHealthScore() {
  // getFinancialHealthScore() returns { score, label, details }
  const health = getFinancialHealthScore();
  const score = typeof health === 'object' ? health.score : health;
  const label = typeof health === 'object' ? health.label : '';
  const details = typeof health === 'object' ? health.details : '';

  const scoreEl = document.getElementById('healthScore');
  const circleEl = document.getElementById('healthCircle');
  const labelEl = document.getElementById('healthLabel');

  animateCounter(scoreEl, score);

  // Update circle gradient
  const deg = (score / 100) * 360;
  let color = '#8b5cf6';
  if (score >= 80) color = '#10b981';
  else if (score >= 60) color = '#3b82f6';
  else if (score >= 40) color = '#f59e0b';
  else color = '#ef4444';

  circleEl.style.background = `conic-gradient(${color} 0deg, ${color} ${deg}deg, rgba(255,255,255,0.05) ${deg}deg)`;
  scoreEl.style.color = color;

  // Use label from health object if available, otherwise derive from score
  if (label) {
    labelEl.textContent = label + (details ? ' — ' + details : '');
  } else if (score >= 80) {
    labelEl.textContent = 'Excellent! You\'re managing finances well';
  } else if (score >= 60) {
    labelEl.textContent = 'Good progress! Keep tracking consistently';
  } else if (score >= 40) {
    labelEl.textContent = 'Getting there! Set a budget to improve';
  } else {
    labelEl.textContent = 'Track more expenses to improve your score';
  }
}

function loadSpendingSummary() {
  const container = document.getElementById('spendingSummary');
  const expenses = getExpenses();
  const budget = getBudget();
  const monthSpend = getTotalSpending('month');
  const weekSpend = getTotalSpending('week');
  const todaySpend = getTotalSpending('today');

  const items = [
    { label: 'Today\'s Spending', value: formatCurrency(todaySpend) },
    { label: 'This Week', value: formatCurrency(weekSpend) },
    { label: 'This Month', value: formatCurrency(monthSpend) },
    { label: 'Monthly Budget', value: budget > 0 ? formatCurrency(budget) : 'Not set' },
    { label: 'Budget Used', value: budget > 0 ? `${Math.round(monthSpend / budget * 100)}%` : '-' },
    { label: 'Total Tracked', value: `${expenses.length} expenses` }
  ];

  container.innerHTML = items.map(item => `
    <div class="summary-item">
      <span class="label">${item.label}</span>
      <span class="value">${item.value}</span>
    </div>
  `).join('');
}
