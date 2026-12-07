// ========================================
// DASHBOARD - Real-time Finance Hub
// ========================================

let charts = {};

document.addEventListener('DOMContentLoaded', () => {
  setGreeting();
  refreshDashboard();
  // Delayed advanced + ecosystem features (after main render settles)
  setTimeout(() => renderAdvancedFeatures(), 500);
  setTimeout(() => renderEcosystem(), 800);
});

// Listen for real-time updates
window.addEventListener('expenseAdded', refreshDashboard);
window.addEventListener('expenseDeleted', refreshDashboard);
window.addEventListener('budgetUpdated', refreshDashboard);
window.addEventListener('dataSync', refreshDashboard);
// Re-render when currency or other settings change
window.addEventListener('settingsUpdated', refreshDashboard);

function setGreeting() {
  const el = document.getElementById('greeting');
  if (typeof getSmartGreeting === 'function') {
    el.textContent = getSmartGreeting();
  } else {
    const h = new Date().getHours();
    const name = getUser()?.displayName || 'Guest';
    const greet = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    el.textContent = `${greet}, ${name}! 👋`;
  }
}

function refreshDashboard() {
  updateStats();
  updateBudgetProgress();
  renderCharts();
  renderInsights();
  renderRecentExpenses();
  updateHealthScore();
  // Premium features
  if (typeof EmergencyAlerts !== 'undefined') {
    const el = document.getElementById('emergencyAlerts');
    if (el) { const alerts = EmergencyAlerts.check(); el.innerHTML = alerts.map(a => '<div class="emergency-card '+a.level+'">'+a.icon+' '+a.message+'</div>').join(''); }
  }
  if (typeof SpendingHeatmap !== 'undefined') SpendingHeatmap.render('spendingHeatmap');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>{});
}

function askCoach() {
  const input = document.getElementById('coachInput');
  const q = input.value.trim();
  if (!q) return;
  const response = typeof AICoach !== 'undefined' ? AICoach.getAdvice(q) : 'Feature loading...';
  const el = document.getElementById('coachResponse');
  el.style.display = 'block';
  el.textContent = response;
  input.value = '';
  if (typeof SoundFX !== 'undefined') SoundFX.play('success');
}
function askCoachPreset(q) { document.getElementById('coachInput').value = q; askCoach(); }

function updateStats() {
  const metrics = getFinancialMetrics();
  animateCounter(document.getElementById('todaySpend'), metrics.todaySpent);
  animateCounter(document.getElementById('weekSpend'), metrics.weekSpent);
  animateCounter(document.getElementById('monthSpend'), metrics.monthSpent);

  // Show real remaining — negative means overspent
  const budgetLeftEl = document.getElementById('budgetLeft');
  const budgetLeftCard = budgetLeftEl?.closest('.stat-card');
  if (metrics.budget > 0 && metrics.isOverspent) {
    // Show overspent amount in red
    animateCounter(budgetLeftEl, metrics.overspentAmount);
    const label = budgetLeftEl.closest('.stat-card')?.querySelector('p');
    if (label) label.textContent = 'Overspent';
    if (budgetLeftCard) budgetLeftCard.style.borderColor = 'rgba(239,68,68,0.4)';
    budgetLeftEl.style.color = '#ef4444';
  } else {
    animateCounter(budgetLeftEl, Math.max(0, metrics.remainingBudget));
    const label = budgetLeftEl.closest('.stat-card')?.querySelector('p');
    if (label) label.textContent = 'Budget Left';
    if (budgetLeftCard) budgetLeftCard.style.borderColor = '';
    budgetLeftEl.style.color = '';
  }
}

function updateBudgetProgress() {
  const metrics = getFinancialMetrics();
  const budget = metrics.budget;
  const spent = metrics.monthSpent;
  const pct = budget > 0 ? Math.min(100, (spent / budget) * 100) : 0;
  const fill = document.getElementById('budgetFill');
  fill.style.width = pct + '%';
  fill.className = 'progress-fill' + (metrics.isOverspent ? ' danger' : pct >= 90 ? ' danger' : pct >= 70 ? ' warning' : '');

  if (budget > 0) {
    const realPct = Math.round(metrics.budgetUtilization);
    if (metrics.isOverspent) {
      document.getElementById('budgetText').textContent =
        `${formatCurrency(spent)} / ${formatCurrency(budget)} — Overspent by ${formatCurrency(metrics.overspentAmount)} (${realPct}%)`;
    } else {
      document.getElementById('budgetText').textContent =
        `${formatCurrency(spent)} / ${formatCurrency(budget)} (${realPct}%)`;
    }
  } else {
    document.getElementById('budgetText').textContent = 'Set a budget in Budget page';
  }
}

function renderCharts() {
  try { renderCategoryChart(); } catch(e) { console.warn('Category chart error:', e); }
  try { renderMoodChart(); } catch(e) { console.warn('Mood chart error:', e); }
  try { renderWeeklyChart(); } catch(e) { console.warn('Weekly chart error:', e); }
}

function renderCategoryChart() {
  const ctx = document.getElementById('categoryChart');
  if (!ctx) return;
  if (charts.category) charts.category.destroy();
  const data = getCategoryTotals();
  const colors = ['#8b5cf6','#3b82f6','#ec4899','#10b981','#f59e0b','#ef4444','#06b6d4'];
  charts.category = new Chart(ctx, {
    type: 'doughnut',
    data: { labels: Object.keys(data), datasets: [{ data: Object.values(data), backgroundColor: colors }] },
    options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } } }
  });
}

function renderMoodChart() {
  const ctx = document.getElementById('moodChart');
  if (!ctx) return;
  if (charts.mood) charts.mood.destroy();
  const data = getMoodTotals();
  const colors = ['#10b981','#94a3b8','#ef4444','#f59e0b','#3b82f6'];
  charts.mood = new Chart(ctx, {
    type: 'pie',
    data: { labels: Object.keys(data), datasets: [{ data: Object.values(data), backgroundColor: colors }] },
    options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } } }
  });
}

function renderWeeklyChart() {
  const ctx = document.getElementById('weeklyChart');
  if (!ctx) return;
  if (charts.weekly) charts.weekly.destroy();
  const data = getWeeklyData();
  charts.weekly = new Chart(ctx, {
    type: 'line',
    data: {
      labels: Object.keys(data),
      datasets: [{ label: 'Spending', data: Object.values(data), borderColor: '#8b5cf6', backgroundColor: 'rgba(139,92,246,0.1)', tension: 0.4, fill: true }]
    },
    options: { responsive: true, scales: { y: { beginAtZero: true, ticks: { color: '#94a3b8' } }, x: { ticks: { color: '#94a3b8' } } }, plugins: { legend: { labels: { color: '#94a3b8' } } } }
  });
}

function renderInsights() {
  const insights = generateInsights();
  document.getElementById('insightsList').innerHTML = insights.map(i =>
    `<div class="insight-item">${i}</div>`
  ).join('');
}

function renderRecentExpenses() {
  const expenses = getExpenses().slice(0, 5);
  const el = document.getElementById('recentExpenses');
  if (expenses.length === 0) {
    el.innerHTML = '<p class="empty">No expenses yet. Start tracking!</p>';
    return;
  }
  el.innerHTML = expenses.map(e => `
    <div class="expense-row">
      <div class="expense-cat-icon">${getCategoryEmoji(e.category)}</div>
      <div class="expense-details">
        <p class="expense-title">${escHtml(e.title)}</p>
        ${e.notes ? `<p style="color:#8b5cf6;font-size:0.75rem;font-style:italic;margin-top:0.15rem;">"${escHtml(e.notes)}"</p>` : ''}
        <p class="expense-meta">${escHtml(e.category)} • ${escHtml(e.mood)} • ${formatDate(e.date || e.createdAt)}</p>
      </div>
      <div class="expense-amount">${formatCurrency(e.amount)}</div>
    </div>
  `).join('');
}

function updateHealthScore() {
  const health = getFinancialHealthScore();
  const score = typeof health === 'object' ? health.score : health;
  animateCounter(document.getElementById('healthScore'), score);
  const label = typeof getHealthLabel === 'function' ? getHealthLabel(score) : (typeof health === 'object' ? health.label : '');
  const details = typeof health === 'object' ? health.details : '';
  const budgetReaction = typeof getBudgetReaction === 'function' ? getBudgetReaction() : '';
  let html = '';
  if (label) html += `<p><strong>${label}</strong></p>`;
  if (details) html += `<p>${details}</p>`;
  if (budgetReaction) html += `<p style="margin-top:0.5rem;color:#8b5cf6;font-style:italic;">${budgetReaction}</p>`;
  if (!html) {
    if (getBudget() === 0) html = '<p>Set a budget to get your score</p>';
    else html = '<p>Keep tracking for better insights</p>';
  }
  document.getElementById('healthTips').innerHTML = html;
}

function getCategoryEmoji(cat) {
  const map = { Food: '🍕', Shopping: '🛍️', Travel: '✈️', Education: '📚', Entertainment: '🎬', Bills: '📄', Health: '❤️' };
  return map[cat] || '💰';
}

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function toggleThemeQuick() {
  document.body.classList.toggle('light-mode');
  const settings = getSettings();
  settings.darkMode = !document.body.classList.contains('light-mode');
  saveSettings(settings);
}


// ===== ADVANCED FEATURES RENDERING =====

window.addEventListener('expenseAdded', renderAdvancedFeatures);

function renderAdvancedFeatures() {
  renderPersonality();
  renderTimeline();
  renderMoodInsights();
}

function renderPersonality() {
  if (typeof PersonalityEngine === 'undefined') return;
  const p = PersonalityEngine.calculate();
  document.getElementById('personalityEmoji').textContent = p.emoji;
  document.getElementById('personalityType').textContent = p.type;
  document.getElementById('personalityDesc').textContent = p.desc;
  document.getElementById('personalityTips').innerHTML = p.tips.map(t => '<div style="padding:0.4rem 0.75rem;margin-bottom:0.4rem;background:rgba(255,255,255,0.03);border-radius:8px;color:#cbd5e1;font-size:0.8rem;">• ' + t + '</div>').join('');
}

function checkAffordability() {
  if (typeof AffordabilityChecker === 'undefined') return;
  const amount = parseFloat(document.getElementById('affordInput').value);
  if (!amount || amount <= 0) { showToast('Enter a valid amount', 'error'); return; }
  const result = AffordabilityChecker.check(amount);
  const el = document.getElementById('affordResult');
  el.style.display = 'block';
  document.getElementById('affordMessage').textContent = result.message;
  const riskColors = { safe: '#10b981', low: '#06b6d4', medium: '#f59e0b', high: '#ef4444', critical: '#ef4444', unknown: '#94a3b8' };
  document.getElementById('affordMessage').style.color = riskColors[result.risk] || '#f1f5f9';
  document.getElementById('affordDetails').innerHTML = result.score > 0 ? '<span>Score: ' + result.score + '/100</span><span>After: ₹' + (result.afterPurchase || 0) + ' left</span><span>Daily after: ₹' + (result.dailyAfter || 0) + '/day</span>' + (result.impactOnSavings > 0 ? '<span>Savings impact: ' + result.impactOnSavings + '%</span>' : '') : '';
  if (typeof SoundFX !== 'undefined') SoundFX.play(result.affordable ? 'success' : 'warning');
}

function renderTimeline() {
  if (typeof Timeline === 'undefined') return;
  const items = Timeline.generate();
  const el = document.getElementById('timelineDisplay');
  if (items.length === 0) { el.innerHTML = '<p style="color:#64748b;font-size:0.85rem;text-align:center;padding:1rem;">No activity today yet. Add your first expense! 📝</p>'; return; }
  el.innerHTML = items.map(item => {
    const colors = { expense: '#8b5cf6', milestone: '#10b981', alert: '#ef4444' };
    return '<div style="display:flex;align-items:center;gap:0.75rem;padding:0.6rem 0;border-bottom:1px solid rgba(255,255,255,0.05);"><span style="color:#64748b;font-size:0.75rem;min-width:55px;">' + item.time + '</span><span style="font-size:1.2rem;">' + item.emoji + '</span><span style="color:#cbd5e1;font-size:0.85rem;flex:1;">' + item.text + '</span></div>';
  }).join('');
}

function renderMoodInsights() {
  if (typeof MoodEngine === 'undefined') return;
  const insights = MoodEngine.getInsights();
  const card = document.getElementById('moodInsightsCard');
  const el = document.getElementById('moodInsights');
  if (insights.length === 0) { card.style.display = 'none'; return; }
  card.style.display = 'block';
  el.innerHTML = insights.map(i => '<div style="padding:0.6rem 0.75rem;margin-bottom:0.5rem;background:rgba(255,255,255,0.03);border-left:3px solid #f59e0b;border-radius:6px;color:#cbd5e1;font-size:0.85rem;">' + i + '</div>').join('');
}


// ===== ECOSYSTEM FEATURES =====
window.addEventListener('expenseAdded', renderEcosystem);

function renderEcosystem() {
  renderPredictions();
  renderSubscriptions();
  renderGoals();
}

function renderPredictions() {
  if (typeof SpendingPredictor === 'undefined') return;
  const warnings = SpendingPredictor.getWarnings();
  const card = document.getElementById('predictionsCard');
  const el = document.getElementById('predictionsDisplay');
  if (!card || !el) return;
  if (warnings.length === 0) { card.style.display = 'none'; return; }
  card.style.display = 'block';
  el.innerHTML = warnings.map(w => '<div style="padding:0.6rem 0.75rem;margin-bottom:0.5rem;background:rgba(239,68,68,0.05);border-left:3px solid #ef4444;border-radius:6px;color:#fca5a5;font-size:0.85rem;">' + w + '</div>').join('');
}

function renderSubscriptions() {
  if (typeof SubscriptionDetector === 'undefined') return;
  const subs = SubscriptionDetector.detect();
  const card = document.getElementById('subscriptionsCard');
  const el = document.getElementById('subscriptionsDisplay');
  if (!card || !el) return;
  if (subs.length === 0) { card.style.display = 'none'; return; }
  card.style.display = 'block';
  const total = SubscriptionDetector.getMonthlyTotal();
  el.innerHTML = '<p style="color:#06b6d4;font-size:0.85rem;margin-bottom:0.75rem;">Total: ₹' + total + '/month</p>' +
    subs.map(s => '<div style="display:flex;justify-content:space-between;padding:0.5rem 0;border-bottom:1px solid rgba(255,255,255,0.05);"><span style="color:#cbd5e1;font-size:0.85rem;">' + s.title + ' <span style="color:#64748b;">(' + s.frequency + ')</span></span><span style="color:#06b6d4;font-weight:600;">₹' + s.amount + '</span></div>').join('');
}

function renderGoals() {
  if (typeof GoalsEngine === 'undefined') return;
  const goals = GoalsEngine.getGoals();
  const el = document.getElementById('goalsDisplay');
  if (!el) return;
  if (goals.length === 0) {
    el.innerHTML = '<p style="color:#64748b;font-size:0.85rem;text-align:center;padding:1rem;">No goals yet. Set your first savings goal! 🎯</p>';
    return;
  }
  el.innerHTML = goals.map(g => {
    const p = GoalsEngine.getProgress(g);
    return `
      <div style="margin-bottom:1rem;padding:0.75rem;background:rgba(16,185,129,0.05);border-radius:10px;border:1px solid rgba(16,185,129,0.15);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
          <span style="color:#f1f5f9;font-weight:600;font-size:0.9rem;">${escHtml(g.icon)} ${escHtml(g.title)}</span>
          <div style="display:flex;align-items:center;gap:0.5rem;">
            <span style="color:#10b981;font-size:0.8rem;">${p.pct}%</span>
            <button onclick="deleteGoal('${escHtml(g.id)}')" title="Delete goal"
              style="background:none;border:none;color:#64748b;cursor:pointer;font-size:0.85rem;padding:0.1rem 0.3rem;border-radius:4px;transition:color .2s;"
              onmouseover="this.style.color='#ef4444'" onmouseout="this.style.color='#64748b'">✕</button>
          </div>
        </div>
        <div style="height:6px;background:rgba(255,255,255,0.05);border-radius:3px;overflow:hidden;">
          <div style="height:100%;width:${p.pct}%;background:linear-gradient(90deg,#10b981,#06b6d4);border-radius:3px;transition:width .5s;"></div>
        </div>
        <div style="display:flex;justify-content:space-between;margin-top:0.4rem;font-size:0.75rem;color:#94a3b8;">
          <span>${formatCurrency(g.savedAmount || 0)} / ${formatCurrency(g.targetAmount)}</span>
          ${p.monthsNeeded ? `<span>~${p.monthsNeeded} months left</span>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

function deleteGoal(goalId) {
  if (!confirm('Delete this goal?')) return;
  GoalsEngine.deleteGoal(goalId);
  renderGoals();
  showToast('Goal deleted', 'success');
}

function showAddGoalModal() {
  const title = prompt('Goal name (e.g., MacBook Fund):');
  if (!title || !title.trim()) return;
  const amount = parseFloat(prompt('Target amount:'));
  if (!amount || amount <= 0) { showToast('Enter a valid amount', 'error'); return; }
  const icon = prompt('Emoji icon (e.g., 💻, 🏖️, 📱):') || '🎯';
  GoalsEngine.addGoal({ title: title.trim(), targetAmount: amount, icon });
  renderGoals();
  showToast('Goal created: ' + title.trim() + ' 🎯', 'success');
}
