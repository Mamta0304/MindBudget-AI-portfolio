// ========================================
// MINDBUDGET AI - REAL FINANCIAL ENGINE
// No fake data. No capped values. Real logic.
// ========================================

function getUser() { return JSON.parse(localStorage.getItem('user')); }

// ===== USER-ISOLATED STORAGE KEYS =====
function userKey(key) {
  const user = getUser();
  const uid = user ? user.uid : 'guest';
  return uid + '_' + key;
}

function userGet(key, fallback) {
  return JSON.parse(localStorage.getItem(userKey(key)) || fallback);
}

function userSet(key, value) {
  localStorage.setItem(userKey(key), JSON.stringify(value));
}

function userRemove(key) {
  localStorage.removeItem(userKey(key));
}

function requireAuth() {
  // Legacy fallback — enforceAuth() in navigation.js is the real gate for protected pages.
  // This only runs on pages that load firestoreService.js without navigation.js (login/signup).
  const user = getUser();
  if (!user && localStorage.getItem('guestMode') !== 'true') { window.location.href = 'login.html'; return null; }
  return user;
}

// ===== EXPENSE CRUD =====
async function addExpense(expense) {
  const user = getUser();
  const data = { ...expense, id: Date.now().toString(), userId: user?.uid || 'guest', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  const list = JSON.parse(localStorage.getItem(userKey('expenses')) || '[]');
  list.unshift(data);
  localStorage.setItem(userKey('expenses'), JSON.stringify(list));
  if (isFirebaseActive() && user && !user.isGuest && db) {
    try { const ref = await db.collection('users').doc(user.uid).collection('expenses').add(data); data.firestoreId = ref.id; list[0].firestoreId = ref.id; localStorage.setItem(userKey('expenses'), JSON.stringify(list)); } catch(e){}
  }
  awardXP(10, 'expense_added');
  window.dispatchEvent(new CustomEvent('expenseAdded', { detail: data }));
  return data;
}

async function deleteExpense(id) {
  const user = getUser();
  let list = JSON.parse(localStorage.getItem(userKey('expenses')) || '[]');
  const item = list.find(e => e.id === id);
  list = list.filter(e => e.id !== id);
  localStorage.setItem(userKey('expenses'), JSON.stringify(list));
  if (isFirebaseActive() && user && !user.isGuest && db && item?.firestoreId) {
    try { await db.collection('users').doc(user.uid).collection('expenses').doc(item.firestoreId).delete(); } catch(e){}
  }
  window.dispatchEvent(new CustomEvent('expenseDeleted', { detail: { id } }));
}

async function updateExpense(id, updates) {
  let list = JSON.parse(localStorage.getItem(userKey('expenses')) || '[]');
  const idx = list.findIndex(e => e.id === id);
  if (idx === -1) return;
  const updatedAt = new Date().toISOString();
  list[idx] = { ...list[idx], ...updates, updatedAt };
  localStorage.setItem(userKey('expenses'), JSON.stringify(list));
  const user = getUser();
  if (isFirebaseActive() && user && !user.isGuest && db && list[idx].firestoreId) {
    try { await db.collection('users').doc(user.uid).collection('expenses').doc(list[idx].firestoreId).update({ ...updates, updatedAt }); } catch(e){}
  }
  window.dispatchEvent(new CustomEvent('expenseUpdated', { detail: list[idx] }));
}

function getExpenses() { return JSON.parse(localStorage.getItem(userKey('expenses')) || '[]'); }

function getExpensesByPeriod(period) {
  const all = getExpenses(); const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return all.filter(e => {
    const d = new Date(e.date || e.createdAt);
    if (period === 'today') return d >= today;
    if (period === 'week') { const w = new Date(today); w.setDate(w.getDate()-7); return d >= w; }
    if (period === 'month') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    return true;
  });
}

function getTotalSpending(period) { return getExpensesByPeriod(period).reduce((s,e) => s + e.amount, 0); }

// ===== FINANCIAL PLAN =====
function getFinancialPlan() {
  return JSON.parse(localStorage.getItem(userKey('financialPlan')) || '{"income":0,"monthlyBudget":0,"savingsGoal":0,"emergencyGoal":0}');
}

async function setFinancialPlan(plan) {
  localStorage.setItem(userKey('financialPlan'), JSON.stringify(plan));
  localStorage.setItem(userKey('budget'), (plan.monthlyBudget || 0).toString());
  const user = getUser();
  if (isFirebaseActive() && user && !user.isGuest && db) {
    try { await db.collection('users').doc(user.uid).update({ financialPlan: plan }); } catch(e){}
  }
  awardXP(20, 'budget_set');
  window.dispatchEvent(new CustomEvent('budgetUpdated', { detail: plan }));
}

function getBudget() { return getFinancialPlan().monthlyBudget || parseFloat(localStorage.getItem(userKey('budget')) || '0'); }
async function setBudget(amount) {
  const plan = getFinancialPlan(); plan.monthlyBudget = amount;
  await setFinancialPlan(plan);
}

// ===== REAL FINANCIAL METRICS (NO CAPS, NO FAKES) =====
function getFinancialMetrics() {
  const plan = getFinancialPlan();
  const monthSpent = getTotalSpending('month');
  const weekSpent = getTotalSpending('week');
  const todaySpent = getTotalSpending('today');
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth()+1, 0).getDate();
  const dayOfMonth = now.getDate();
  const daysLeft = Math.max(1, daysInMonth - dayOfMonth);
  const income = plan.income || 0;
  const budget = plan.monthlyBudget || getBudget();
  const savingsGoal = plan.savingsGoal || 0;

  // REAL remaining - CAN BE NEGATIVE (overspending)
  const remainingBudget = budget - monthSpent;
  // Daily safe limit - 0 if overspent
  const dailySafeLimit = remainingBudget > 0 ? remainingBudget / daysLeft : 0;
  // REAL savings - CAN BE NEGATIVE
  const actualSavings = income > 0 ? income - monthSpent : 0;
  const savingsRate = income > 0 ? (actualSavings / income) * 100 : 0;
  // REAL utilization - NOT CAPPED at 100
  const budgetUtilization = budget > 0 ? (monthSpent / budget) * 100 : 0;
  // Projections
  const projectedMonthEnd = dayOfMonth > 0 ? (monthSpent / dayOfMonth) * daysInMonth : 0;
  const projectedSavings = income > 0 ? income - projectedMonthEnd : 0;
  const savingsGoalProgress = savingsGoal > 0 ? (Math.max(0, actualSavings) / savingsGoal) * 100 : 0;
  // Risk level
  let riskLevel = 'safe';
  if (budget <= 0) riskLevel = 'none';
  else if (budgetUtilization > 100) riskLevel = 'critical';
  else if (budgetUtilization > 90) riskLevel = 'high';
  else if (budgetUtilization > 70) riskLevel = 'medium';
  // Overspending
  const isOverspent = remainingBudget < 0;
  const overspentAmount = isOverspent ? Math.abs(remainingBudget) : 0;
  const dailyAverage = dayOfMonth > 0 ? monthSpent / dayOfMonth : 0;
  const isOverspendingToday = dailySafeLimit > 0 && todaySpent > dailySafeLimit;

  return { income, budget, monthSpent, weekSpent, todaySpent, remainingBudget, dailySafeLimit, actualSavings, savingsRate, budgetUtilization, projectedMonthEnd, projectedSavings, savingsGoal, savingsGoalProgress, riskLevel, daysLeft, dayOfMonth, daysInMonth, dailyAverage, isOverspendingToday, isOverspent, overspentAmount };
}

// ===== REAL HEALTH SCORE (5 FACTORS, NO FAKES) =====
function getFinancialHealthScore() {
  const plan = getFinancialPlan();
  const expenses = getExpenses();
  const metrics = getFinancialMetrics();

  // ZERO STATE: no data = no score
  if (expenses.length === 0 && plan.income === 0 && plan.monthlyBudget === 0) {
    return { score: 0, label: 'No Data', details: 'Set income & budget, then track expenses to get your score' };
  }

  let score = 0;

  // 1. Budget Discipline (30 pts)
  if (metrics.budget > 0) {
    if (metrics.budgetUtilization <= 50) score += 30;
    else if (metrics.budgetUtilization <= 70) score += 24;
    else if (metrics.budgetUtilization <= 90) score += 16;
    else if (metrics.budgetUtilization <= 100) score += 8;
    else score += 0; // Overspent = 0 points
  }

  // 2. Savings Rate (25 pts)
  if (metrics.income > 0) {
    if (metrics.savingsRate >= 30) score += 25;
    else if (metrics.savingsRate >= 20) score += 20;
    else if (metrics.savingsRate >= 10) score += 12;
    else if (metrics.savingsRate > 0) score += 5;
    else score += 0; // Negative savings = 0
  }

  // 3. Tracking Consistency (20 pts)
  const streak = getTrackingStreak();
  if (streak >= 21) score += 20;
  else if (streak >= 14) score += 16;
  else if (streak >= 7) score += 10;
  else if (streak >= 3) score += 5;
  else if (expenses.length > 0) score += 2;

  // 4. Spending Diversity (10 pts)
  const cats = [...new Set(getExpensesByPeriod('month').map(e => e.category))];
  if (cats.length >= 5) score += 10;
  else if (cats.length >= 3) score += 6;
  else if (cats.length >= 1) score += 3;

  // 5. Emotional Control (15 pts)
  const monthExp = getExpensesByPeriod('month');
  const stressSpend = monthExp.filter(e => e.mood === 'Stressed').reduce((s,e) => s+e.amount, 0);
  const stressRatio = metrics.monthSpent > 0 ? stressSpend / metrics.monthSpent : 0;
  if (stressRatio === 0) score += 15;
  else if (stressRatio <= 0.15) score += 12;
  else if (stressRatio <= 0.3) score += 6;
  else score += 0;

  score = Math.round(score);
  let label, details;
  if (score >= 86) { label = 'Excellent'; details = 'Outstanding financial discipline!'; }
  else if (score >= 71) { label = 'Healthy'; details = 'Great habits, keep going!'; }
  else if (score >= 51) { label = 'Stable'; details = 'Room for improvement in savings'; }
  else if (score >= 31) { label = 'Needs Work'; details = 'Focus on staying under budget'; }
  else { label = 'Critical'; details = 'Set budget and reduce overspending'; }

  return { score, label, details };
}

// ===== REAL STREAKS (FROM ACTUAL DATA) =====
function getTrackingStreak() {
  const expenses = getExpenses();
  if (expenses.length === 0) return 0;

  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  const hasToday = expenses.some(e => (e.date || e.createdAt).substring(0, 10) === todayStr);

  // Start from today if there are expenses today, otherwise from yesterday.
  // This prevents a streak from resetting mid-day before the user has logged today's expense.
  let streak = 0;
  const startOffset = hasToday ? 0 : 1;

  for (let i = startOffset; i < 90; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dayStr = d.toISOString().split('T')[0];
    if (expenses.some(e => (e.date || e.createdAt).substring(0, 10) === dayStr)) {
      streak++;
    } else if (i > startOffset) {
      // Gap found — streak ends
      break;
    } else {
      // Day i == startOffset and no expense: streak is 0
      break;
    }
  }
  return streak;
}

function getUnderBudgetStreak() {
  const budget = getBudget();
  if (budget <= 0) return 0;
  const dailyBudget = budget / 30;
  let streak = 0;
  const today = new Date();
  for (let i = 1; i <= 30; i++) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    const dayStr = d.toISOString().split('T')[0];
    const spent = getExpenses().filter(e => (e.date||e.createdAt).substring(0,10) === dayStr).reduce((s,e) => s+e.amount, 0);
    if (spent > 0 && spent <= dailyBudget) streak++;
    else if (spent > dailyBudget) break;
  }
  return streak;
}

function getSavingStreak() { return getTrackingStreak(); }

// ===== REAL XP SYSTEM =====
function getXPData() { return JSON.parse(localStorage.getItem(userKey('xpData')) || '{"totalXP":0,"history":[]}'); }

function awardXP(amount, reason) {
  const data = getXPData();
  const today = new Date().toISOString().split('T')[0];
  if (data.history.some(h => h.reason === reason && h.date === today) && reason !== 'expense_added') return;
  data.totalXP += amount;
  data.history.push({ amount, reason, date: today });
  if (data.history.length > 100) data.history = data.history.slice(-100);
  localStorage.setItem(userKey('xpData'), JSON.stringify(data));
}

function getLevel() {
  const xp = getXPData().totalXP;
  const levels = [[2000,10,'Finance Master'],[1500,9,'Budget Pro'],[1100,8,'Savings Expert'],[800,7,'Money Manager'],[600,6,'Smart Spender'],[450,5,'Budget Keeper'],[300,4,'Tracker'],[200,3,'Beginner+'],[100,2,'Beginner']];
  for (const [req, lvl, title] of levels) { if (xp >= req) return { level: lvl, title, nextXP: req === 2000 ? 999999 : levels[levels.indexOf([req,lvl,title])-1]?.[0] || 999999, currentXP: xp }; }
  return { level: 1, title: 'Starter', nextXP: 100, currentXP: xp };
}

// ===== REAL ACHIEVEMENTS =====
function getAchievements() {
  const exp = getExpenses(); const plan = getFinancialPlan(); const m = getFinancialMetrics();
  const ts = getTrackingStreak(); const bs = getUnderBudgetStreak();
  return [
    { id:'first', emoji:'🚀', label:'First Step', desc:'Track 1 expense', unlocked: exp.length >= 1 },
    { id:'ten', emoji:'📊', label:'10 Tracked', desc:'Track 10 expenses', unlocked: exp.length >= 10 },
    { id:'fifty', emoji:'🏆', label:'50 Club', desc:'Track 50 expenses', unlocked: exp.length >= 50 },
    { id:'planner', emoji:'🎯', label:'Planner', desc:'Set income & budget', unlocked: plan.income > 0 && plan.monthlyBudget > 0 },
    { id:'saver', emoji:'💰', label:'Saver', desc:'10%+ savings rate', unlocked: m.savingsRate >= 10 },
    { id:'supersaver', emoji:'🌟', label:'Super Saver', desc:'30%+ savings rate', unlocked: m.savingsRate >= 30 },
    { id:'disciplined', emoji:'⚖️', label:'Disciplined', desc:'Under budget this month', unlocked: m.budget > 0 && m.budgetUtilization <= 100 },
    { id:'streak7', emoji:'🔥', label:'7-Day Streak', desc:'Track 7 days straight', unlocked: ts >= 7 },
    { id:'streak30', emoji:'💎', label:'30-Day Streak', desc:'Track 30 days straight', unlocked: ts >= 30 },
    { id:'mindful', emoji:'🧘', label:'Mindful', desc:'Stress spending < 10%', unlocked: m.monthSpent > 0 && (getExpensesByPeriod('month').filter(e=>e.mood==='Stressed').reduce((s,e)=>s+e.amount,0)/m.monthSpent) < 0.1 },
    { id:'diverse', emoji:'🌈', label:'Balanced', desc:'5+ categories used', unlocked: [...new Set(exp.map(e=>e.category))].length >= 5 },
    { id:'budgetpro', emoji:'👑', label:'Budget Pro', desc:'7 days under daily limit', unlocked: bs >= 7 }
  ];
}

// ===== REAL DYNAMIC CHALLENGES =====
function getDailyChallenges() {
  const m = getFinancialMetrics();
  const todayExp = getExpensesByPeriod('today');
  const allExp = getExpenses();
  const challenges = [];

  // Daily limit
  if (m.dailySafeLimit > 0) {
    challenges.push({ icon:'🎯', title:'Stay Under Limit', description:'Spend less than \u20B9'+Math.round(m.dailySafeLimit)+' today', xp:30, completed: m.todaySpent <= m.dailySafeLimit });
  } else if (m.budget > 0 && m.isOverspent) {
    challenges.push({ icon:'🛑', title:'No Spending Today', description:'You are overspent. Try a no-spend day', xp:50, completed: m.todaySpent === 0 });
  }

  // Track today
  challenges.push({ icon:'📝', title:'Track Today', description:'Log at least one expense', xp:10, completed: todayExp.length > 0 });

  // Mindful
  challenges.push({ icon:'🧘', title:'Mindful Spending', description:'No stress purchases today', xp:15, completed: todayExp.filter(e=>e.mood==='Stressed').length === 0 });

  // Beat yesterday
  const yDate = new Date(); yDate.setDate(yDate.getDate()-1);
  const yStr = yDate.toISOString().split('T')[0];
  const ySpent = allExp.filter(e=>(e.date||e.createdAt).substring(0,10)===yStr).reduce((s,e)=>s+e.amount,0);
  if (ySpent > 0) {
    challenges.push({ icon:'📉', title:'Beat Yesterday', description:'Spend less than \u20B9'+Math.round(ySpent), xp:20, completed: m.todaySpent < ySpent });
  }

  // Savings
  if (m.income > 0) {
    const dailySaveTarget = Math.round(m.income * 0.1 / m.daysInMonth);
    challenges.push({ icon:'💰', title:'Save Today', description:'Keep spending under \u20B9'+Math.round(m.income/m.daysInMonth - dailySaveTarget), xp:25, completed: m.todaySpent <= (m.income/m.daysInMonth - dailySaveTarget) });
  }

  return challenges;
}

// ===== REAL AI INSIGHTS =====
function generateInsights() {
  const exp = getExpenses(); const m = getFinancialMetrics(); const plan = getFinancialPlan();
  if (exp.length === 0) return ['Track expenses to unlock AI insights'];
  if (exp.length < 3) return ['Add a few more expenses for accurate analysis'];
  const insights = [];

  // Budget status (REAL - shows overspending)
  if (m.budget > 0) {
    if (m.isOverspent) insights.push('\uD83D\uDEA8 Overspent by \u20B9'+Math.round(m.overspentAmount)+' this month!');
    else if (m.budgetUtilization > 90) insights.push('\u26A0\uFE0F '+Math.round(m.budgetUtilization)+'% budget used. Only \u20B9'+Math.round(m.remainingBudget)+' left');
    else if (m.budgetUtilization > 70) insights.push('\uD83D\uDCCA '+Math.round(m.budgetUtilization)+'% used. Safe limit: \u20B9'+Math.round(m.dailySafeLimit)+'/day');
    else insights.push('\u2705 On track! \u20B9'+Math.round(m.remainingBudget)+' remaining ('+m.daysLeft+' days left)');
  } else {
    insights.push('\uD83D\uDCCB Set a monthly budget to unlock budget tracking');
  }

  // Savings (REAL - shows negative)
  if (m.income > 0) {
    if (m.actualSavings > 0) insights.push('\uD83D\uDCB0 Saving '+Math.round(m.savingsRate)+'% of income (\u20B9'+Math.round(m.actualSavings)+')');
    else insights.push('\u26A0\uFE0F Spending exceeds income by \u20B9'+Math.round(Math.abs(m.actualSavings)));
  }

  // Projection
  if (m.budget > 0 && m.projectedMonthEnd > m.budget) {
    insights.push('\uD83D\uDCC8 Projected: \u20B9'+Math.round(m.projectedMonthEnd)+' (\u20B9'+Math.round(m.projectedMonthEnd - m.budget)+' over budget)');
  } else if (m.income > 0 && m.projectedSavings > 0) {
    insights.push('\uD83D\uDCC8 Projected savings: \u20B9'+Math.round(m.projectedSavings)+' this month');
  }

  // Category
  const catTotals = getCategoryTotals();
  const topCat = Object.entries(catTotals).sort((a,b)=>b[1]-a[1])[0];
  if (topCat && m.monthSpent > 0) insights.push('\uD83C\uDFF7\uFE0F '+topCat[0]+' is '+Math.round(topCat[1]/m.monthSpent*100)+'% of spending (\u20B9'+Math.round(topCat[1])+')');

  // Mood
  const moodTotals = getMoodTotals();
  const stressSpend = moodTotals['Stressed'] || 0;
  if (stressSpend > 0 && m.monthSpent > 0) {
    const pct = Math.round(stressSpend/m.monthSpent*100);
    if (pct > 25) insights.push('\uD83D\uDE30 '+pct+'% of spending is stress-driven (\u20B9'+Math.round(stressSpend)+')');
  }

  // Weekend
  const monthExp = getExpensesByPeriod('month');
  const weSpend = monthExp.filter(e=>{const d=new Date(e.date||e.createdAt).getDay();return d===0||d===6;}).reduce((s,e)=>s+e.amount,0);
  const wdSpend = monthExp.filter(e=>{const d=new Date(e.date||e.createdAt).getDay();return d>0&&d<6;}).reduce((s,e)=>s+e.amount,0);
  if (weSpend > 0 && wdSpend > 0) {
    const weAvg = weSpend / 8; const wdAvg = wdSpend / 22;
    if (weAvg > wdAvg * 1.3) insights.push('\uD83D\uDCC5 Weekend spending is '+Math.round((weAvg/wdAvg-1)*100)+'% higher than weekdays');
  }

  // Overspending today
  if (m.isOverspendingToday) insights.push('\uD83D\uDD34 Today (\u20B9'+Math.round(m.todaySpent)+') exceeds safe limit (\u20B9'+Math.round(m.dailySafeLimit)+')');

  return insights.slice(0, 6);
}

// ===== ANALYTICS HELPERS =====
function getCategoryTotals() { const t={}; getExpensesByPeriod('month').forEach(e=>{t[e.category]=(t[e.category]||0)+e.amount;}); return t; }
function getMoodTotals() { const t={}; getExpensesByPeriod('month').forEach(e=>{t[e.mood]=(t[e.mood]||0)+e.amount;}); return t; }

function getWeeklyData() {
  // Use ISO date strings as keys to avoid weekday name collisions across weeks
  const d = {};
  const labels = {};
  for (let i = 6; i >= 0; i--) {
    const x = new Date();
    x.setDate(x.getDate() - i);
    const key = x.toISOString().split('T')[0];
    d[key] = 0;
    labels[key] = x.toLocaleDateString('en-US', { weekday: 'short' });
  }
  getExpensesByPeriod('week').forEach(e => {
    const key = new Date(e.date || e.createdAt).toISOString().split('T')[0];
    if (d[key] !== undefined) d[key] += e.amount;
  });
  // Return with display labels as keys (safe now — 7 unique days in last 7 calendar days)
  const result = {};
  Object.keys(d).forEach(k => { result[labels[k]] = d[k]; });
  return result;
}

function getMonthlyData() {
  // Use YYYY-MM as internal keys to avoid same-month-name collision across years
  const d = {};
  const labels = {};
  const n = new Date();
  for (let i = 5; i >= 0; i--) {
    const x = new Date(n.getFullYear(), n.getMonth() - i, 1);
    const key = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0');
    d[key] = 0;
    labels[key] = x.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
  }
  getExpenses().forEach(e => {
    const dt = new Date(e.date || e.createdAt);
    const key = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
    if (d[key] !== undefined) d[key] += e.amount;
  });
  const result = {};
  Object.keys(d).forEach(k => { result[labels[k]] = d[k]; });
  return result;
}

// ===== SETTINGS =====
function getSettings() { return JSON.parse(localStorage.getItem(userKey('settings')) || '{"currency":"INR","darkMode":true,"notifications":true,"personality":"savage"}'); }
async function saveSettings(s) { localStorage.setItem(userKey('settings'),JSON.stringify(s)); const u=getUser(); if(isFirebaseActive()&&u&&!u.isGuest&&db){try{await db.collection('users').doc(u.uid).update({settings:s});}catch(e){}} window.dispatchEvent(new CustomEvent('settingsUpdated',{detail:s})); }

// ===== REALTIME =====
function setupRealtimeListener() {
  const u = getUser();
  if (!isFirebaseActive() || !u || u.isGuest || !db) return;

  // Unsubscribe any existing listener before creating a new one
  if (window._firestoreUnsub) {
    try { window._firestoreUnsub(); } catch(e) {}
  }

  window._firestoreUnsub = db.collection('users').doc(u.uid)
    .collection('expenses').orderBy('createdAt', 'desc')
    .onSnapshot(
      s => {
        const e = [];
        s.forEach(d => e.push({ id: d.id, firestoreId: d.id, ...d.data() }));
        localStorage.setItem(userKey('expenses'), JSON.stringify(e));
        window.dispatchEvent(new CustomEvent('dataSync'));
      },
      err => {
        // Silently unsubscribe on permission errors (e.g. fired during logout
        // when Firebase revokes access before the page unloads).
        if (window._firestoreUnsub) {
          try { window._firestoreUnsub(); } catch(e) {}
          window._firestoreUnsub = null;
        }
      }
    );

  // Clean up when the page unloads
  window.addEventListener('beforeunload', () => {
    if (window._firestoreUnsub) {
      try { window._firestoreUnsub(); } catch(e) {}
    }
  }, { once: true });
}

// ===== CURRENCY FORMATTING =====
// All amount displays should use formatCurrency() instead of hardcoding ₹
const CURRENCY_SYMBOLS = {
  INR: '₹', USD: '$', EUR: '€', GBP: '£',
  JPY: '¥', CAD: 'C$', AUD: 'A$', SGD: 'S$'
};

function getCurrencySymbol() {
  return CURRENCY_SYMBOLS[getSettings().currency] || '₹';
}

function formatCurrency(amount) {
  const sym = getCurrencySymbol();
  const num = typeof amount === 'number' ? amount : parseFloat(amount) || 0;
  return sym + num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

// ===== HTML ESCAPE UTILITY (prevents XSS in template literals) =====
function escHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ===== FIRESTORE WRITE HELPERS (single point of Firestore access) =====
// All direct db.* calls from other files should go through these functions.

async function firestoreSaveGoal(goal) {
  const user = getUser();
  if (!isFirebaseActive() || !user || user.isGuest || !db) return null;
  try {
    const ref = await db.collection('users').doc(user.uid).collection('goals').add(goal);
    return ref.id;
  } catch(e) { return null; }
}

async function firestoreSaveDiaryEntry(dateKey, entry) {
  const user = getUser();
  if (!isFirebaseActive() || !user || user.isGuest || !db) return;
  try {
    await db.collection('users').doc(user.uid).collection('diary').doc(dateKey).set(entry);
  } catch(e) {}
}


