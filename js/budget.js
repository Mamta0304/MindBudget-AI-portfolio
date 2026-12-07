// ========================================
// BUDGET PAGE - Persistent Financial Plan
// ========================================
let isEditing = false;

document.addEventListener('DOMContentLoaded', () => {
  loadSavedPlan();
  setupBudgetHandlers();
  loadBudgetData();
});

window.addEventListener('dataSync', loadBudgetData);
window.addEventListener('expenseAdded', loadBudgetData);
window.addEventListener('budgetUpdated', loadBudgetData);
window.addEventListener('settingsUpdated', () => { loadSavedPlan(); loadBudgetData(); });

function setupBudgetHandlers() {
  document.getElementById('setBudgetBtn').addEventListener('click', savePlanHandler);
  document.getElementById('editPlanBtn').addEventListener('click', enterEditMode);
  document.getElementById('cancelEditBtn').addEventListener('click', cancelEdit);
  // Enter key support
  document.querySelectorAll('#planFormSection input').forEach(input => {
    input.addEventListener('keypress', (e) => { if (e.key === 'Enter') savePlanHandler(); });
  });
}

// ===== LOAD SAVED PLAN =====
function loadSavedPlan() {
  const plan = getFinancialPlan();
  const hasPlan = plan.income > 0 || plan.monthlyBudget > 0 || plan.savingsGoal > 0;

  if (hasPlan && !isEditing) {
    // Show saved plan cards
    document.getElementById('savedPlanDisplay').style.display = 'block';
    document.getElementById('planFormSection').style.display = 'none';
    document.getElementById('planIncome').textContent = plan.income > 0 ? formatCurrency(plan.income) : 'Not set';
    document.getElementById('planBudget').textContent = plan.monthlyBudget > 0 ? formatCurrency(plan.monthlyBudget) : 'Not set';
    document.getElementById('planSavings').textContent = plan.savingsGoal > 0 ? formatCurrency(plan.savingsGoal) : 'Not set';
  } else {
    // Show form (empty state or editing)
    document.getElementById('savedPlanDisplay').style.display = 'none';
    document.getElementById('planFormSection').style.display = 'block';
    // Pre-fill inputs with existing values
    if (plan.income > 0) document.getElementById('incomeInput').value = plan.income;
    if (plan.monthlyBudget > 0) document.getElementById('budgetInput').value = plan.monthlyBudget;
    if (plan.savingsGoal > 0) document.getElementById('savingsGoalInput').value = plan.savingsGoal;
  }
}

// ===== ENTER EDIT MODE =====
function enterEditMode() {
  isEditing = true;
  const plan = getFinancialPlan();
  document.getElementById('savedPlanDisplay').style.display = 'none';
  document.getElementById('planFormSection').style.display = 'block';
  document.getElementById('cancelEditBtn').style.display = 'inline-block';
  // Fill inputs with current values
  document.getElementById('incomeInput').value = plan.income || '';
  document.getElementById('budgetInput').value = plan.monthlyBudget || '';
  document.getElementById('savingsGoalInput').value = plan.savingsGoal || '';
  document.getElementById('incomeInput').focus();
}

// ===== CANCEL EDIT =====
function cancelEdit() {
  isEditing = false;
  document.getElementById('cancelEditBtn').style.display = 'none';
  loadSavedPlan();
}

// ===== SAVE PLAN =====
async function savePlanHandler() {
  const income = parseFloat(document.getElementById('incomeInput').value) || 0;
  const budget = parseFloat(document.getElementById('budgetInput').value) || 0;
  const savingsGoal = parseFloat(document.getElementById('savingsGoalInput').value) || 0;

  if (budget <= 0 && income <= 0) {
    showToast('Enter at least income or budget', 'error');
    return;
  }

  await setFinancialPlan({ income, monthlyBudget: budget, savingsGoal, emergencyGoal: 0 });

  isEditing = false;
  document.getElementById('cancelEditBtn').style.display = 'none';

  // Show success with Gen-Z reaction
  if (typeof getExpenseReaction === 'function') {
    showToast('Financial plan saved! Budget Boss mode 👑', 'success');
  } else {
    showToast('Financial plan saved!', 'success');
  }

  loadSavedPlan();
  loadBudgetData();
}

// ===== LOAD BUDGET DATA (calculations) =====
function loadBudgetData() {
  const metrics = getFinancialMetrics();
  const plan = getFinancialPlan();

  // === ZERO STATE ===
  if (plan.monthlyBudget <= 0 && plan.income <= 0) {
    document.getElementById('budgetPercent').textContent = '0';
    document.getElementById('spentAmount').textContent = formatCurrency(0);
    document.getElementById('budgetAmount').textContent = 'Not set';
    document.getElementById('remainingAmount').textContent = '-';
    document.getElementById('circularProgress').style.background = 'conic-gradient(rgba(255,255,255,0.05) 0deg, rgba(255,255,255,0.05) 360deg)';
    document.getElementById('warning70').classList.remove('active');
    document.getElementById('warning90').classList.remove('active');
    document.getElementById('warningExceeded').classList.remove('active');
    document.getElementById('savingsAmount').textContent = '-';
    document.getElementById('savingsLabel').textContent = 'Set your income & budget to unlock savings tracking';
    const goalEl = document.getElementById('savingsGoalProgress');
    if (goalEl) goalEl.textContent = '';
    const predEl = document.getElementById('prediction');
    if (predEl) predEl.textContent = '';
    const dailyEl = document.getElementById('dailyLimit');
    if (dailyEl) dailyEl.textContent = '';
    renderCategoryBreakdown();
    return;
  }

  // === REAL CALCULATIONS (NO CAPS) ===
  const pct = Math.round(metrics.budgetUtilization); // CAN BE > 100

  // Circular progress (visual cap at 360deg but shows real %)
  document.getElementById('budgetPercent').textContent = pct;
  const circle = document.getElementById('circularProgress');
  const visualDeg = Math.min(360, pct * 3.6);
  let color = '#8b5cf6';
  if (pct >= 100) color = '#ef4444';
  else if (pct >= 90) color = '#ef4444';
  else if (pct >= 70) color = '#f59e0b';
  else color = '#8b5cf6';
  circle.style.background = 'conic-gradient(' + color + ' 0deg, ' + color + ' ' + visualDeg + 'deg, rgba(255,255,255,0.05) ' + visualDeg + 'deg)';

  // Spent & remaining (REAL - shows negative)
  document.getElementById('spentAmount').textContent = formatCurrency(Math.round(metrics.monthSpent));
  document.getElementById('budgetAmount').textContent = metrics.budget > 0 ? formatCurrency(Math.round(metrics.budget)) : 'Not set';

  if (metrics.isOverspent) {
    document.getElementById('remainingAmount').textContent = 'Overspent by ' + formatCurrency(Math.round(metrics.overspentAmount));
    document.getElementById('remainingAmount').style.color = '#ef4444';
  } else {
    document.getElementById('remainingAmount').textContent = formatCurrency(Math.round(metrics.remainingBudget));
    document.getElementById('remainingAmount').style.color = '#10b981';
  }

  // Daily safe limit
  const dailyEl = document.getElementById('dailyLimit');
  if (dailyEl) {
    if (metrics.isOverspent) dailyEl.textContent = 'Daily limit: ' + formatCurrency(0) + ' (overspent)';
    else if (metrics.dailySafeLimit > 0) dailyEl.textContent = 'Safe to spend: ' + formatCurrency(Math.round(metrics.dailySafeLimit)) + '/day (' + metrics.daysLeft + ' days left)';
    else dailyEl.textContent = '';
  }

  // Warnings
  document.getElementById('warning70').classList.toggle('active', pct >= 70 && pct < 90);
  document.getElementById('warning90').classList.toggle('active', pct >= 90 && pct < 100);
  document.getElementById('warningExceeded').classList.toggle('active', pct >= 100);

  // === REAL SAVINGS ===
  const savingsEl = document.getElementById('savingsAmount');
  const savingsLabelEl = document.getElementById('savingsLabel');
  if (metrics.income > 0) {
    if (metrics.actualSavings >= 0) {
      savingsEl.textContent = formatCurrency(Math.round(metrics.actualSavings));
      savingsEl.style.color = '#10b981';
    } else {
      savingsEl.textContent = '-' + formatCurrency(Math.round(Math.abs(metrics.actualSavings)));
      savingsEl.style.color = '#ef4444';
    }

    if (metrics.savingsRate >= 30) savingsLabelEl.textContent = 'Excellent! Saving ' + Math.round(metrics.savingsRate) + '% of income \uD83C\uDF1F';
    else if (metrics.savingsRate >= 20) savingsLabelEl.textContent = 'Great! Saving ' + Math.round(metrics.savingsRate) + '% \u2014 above target';
    else if (metrics.savingsRate >= 10) savingsLabelEl.textContent = 'Saving ' + Math.round(metrics.savingsRate) + '% \u2014 target is 20%+';
    else if (metrics.savingsRate > 0) savingsLabelEl.textContent = 'Saving ' + Math.round(metrics.savingsRate) + '% \u2014 needs improvement';
    else savingsLabelEl.textContent = '\u26A0\uFE0F Spending exceeds income. Negative savings.';
  } else {
    savingsEl.textContent = '-';
    savingsEl.style.color = '#94a3b8';
    savingsLabelEl.textContent = 'Set monthly income to calculate real savings';
  }

  // Savings goal progress
  const goalEl = document.getElementById('savingsGoalProgress');
  if (goalEl) {
    if (plan.savingsGoal > 0 && metrics.income > 0) {
      const goalPct = Math.round(metrics.savingsGoalProgress);
      goalEl.textContent = goalPct >= 100 ? '\u2705 Savings goal achieved!' : goalPct + '% of ' + formatCurrency(plan.savingsGoal) + ' goal';
    } else {
      goalEl.textContent = '';
    }
  }

  // Prediction
  const predEl = document.getElementById('prediction');
  if (predEl && metrics.projectedMonthEnd > 0) {
    if (metrics.budget > 0 && metrics.projectedMonthEnd > metrics.budget) {
      predEl.textContent = '📈 Projected: ' + formatCurrency(Math.round(metrics.projectedMonthEnd)) + ' (' + formatCurrency(Math.round(metrics.projectedMonthEnd - metrics.budget)) + ' over budget)';
      predEl.style.color = '#ef4444';
    } else if (metrics.income > 0) {
      predEl.textContent = '📈 Projected savings: ' + formatCurrency(Math.round(Math.max(0, metrics.projectedSavings)));
      predEl.style.color = '#10b981';
    } else {
      predEl.textContent = '';
    }
  }

  renderCategoryBreakdown();
}

function renderCategoryBreakdown() {
  const container = document.getElementById('categoryList');
  const totals = getCategoryTotals();
  const entries = Object.entries(totals).sort((a,b) => b[1]-a[1]);
  const max = entries.length > 0 ? entries[0][1] : 1;
  if (entries.length === 0) { container.innerHTML = '<p style="color:#94a3b8;text-align:center;padding:1rem;">No expenses this month</p>'; return; }
  container.innerHTML = entries.map(([cat, amt]) => {
    const w = Math.round(amt / max * 100);
    return '<div class="category-item"><span class="name">' + escHtml(cat) + '</span><div class="bar-wrap"><div class="bar-fill" style="width:' + w + '%"></div></div><span class="amount">' + formatCurrency(Math.round(amt)) + '</span></div>';
  }).join('');
}

