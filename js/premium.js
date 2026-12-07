// ========================================
// PREMIUM FEATURES ENGINE
// Smart Notifications, AI Coach, Heatmap,
// Category Detection, Sound Effects
// ========================================

// ===== SMART NOTIFICATIONS =====
const NotificationEngine = {
  init() {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') {
      setTimeout(() => this.requestPermission(), 5000);
    }
    this.checkAlerts();
    // Single shared 30-minute timer for ALL background checks.
    // DailyCheckIn.evaluateReminder() is called here so there is only one interval running,
    // not two separate timers (was the original bug).
    setInterval(() => {
      this.checkAlerts();
      if (typeof DailyCheckIn !== 'undefined') DailyCheckIn.evaluateReminder();
    }, 1800000);
  },

  async requestPermission() {
    const settings = getSettings();
    if (!settings.notifications) return;
    try { await Notification.requestPermission(); } catch(e) {}
  },

  checkAlerts() {
    const settings = getSettings();
    if (!settings.notifications) return;
    const m = getFinancialMetrics();
    const plan = getFinancialPlan();
    if (plan.monthlyBudget <= 0) return;

    // Budget warnings
    if (m.budgetUtilization >= 90 && m.budgetUtilization < 100) {
      this.send('🚨 Budget Danger!', 'You\'ve used ' + Math.round(m.budgetUtilization) + '% of your budget. Slow down!');
    } else if (m.budgetUtilization >= 70 && m.budgetUtilization < 90) {
      this.send('⚠️ Budget Warning', Math.round(m.budgetUtilization) + '% used. ₹' + Math.round(m.remainingBudget) + ' remaining.');
    } else if (m.budgetUtilization >= 100) {
      this.send('💀 Budget Exceeded!', 'Overspent by ₹' + Math.round(m.overspentAmount) + '. Financial danger zone!');
    }

    // No tracking today
    const todayExp = getExpensesByPeriod('today');
    const hour = new Date().getHours();
    if (todayExp.length === 0 && hour >= 20) {
      this.send('📝 Track Today!', 'You haven\'t logged any expenses today. Don\'t break your streak!');
    }
  },

  send(title, body) {
    if (Notification.permission !== 'granted') return;
    // Prevent duplicate notifications (max 1 per type per hour)
    const key = 'notif_' + title.substring(0, 10);
    const last = localStorage.getItem(key);
    if (last && Date.now() - parseInt(last) < 3600000) return;
    localStorage.setItem(key, Date.now().toString());
    
    try {
      new Notification(title, { body, icon: '💰', badge: '💰', tag: key });
    } catch(e) {}
    
    // Also show in-app
    showToast(body, 'info');
  }
};

// ===== SMART CATEGORY DETECTION =====
const CategoryDetector = {
  keywords: {
    Food: ['pizza','burger','coffee','tea','lunch','dinner','breakfast','restaurant','cafe','zomato','swiggy','dominos','mcdonalds','kfc','starbucks','food','snack','biryani','chai','milk','grocery','fruit','vegetable','rice','bread','egg','chicken','paneer'],
    Shopping: ['amazon','flipkart','myntra','ajio','shopping','clothes','shoes','shirt','jeans','dress','electronics','gadget','phone','laptop','watch','bag','cosmetics','makeup','skincare'],
    Travel: ['uber','ola','rapido','metro','bus','train','flight','petrol','diesel','fuel','parking','toll','cab','auto','rickshaw','travel','trip','hotel'],
    Entertainment: ['netflix','spotify','hotstar','prime','movie','cinema','game','gaming','concert','show','theatre','youtube','subscription','disney'],
    Education: ['udemy','coursera','book','course','class','tuition','school','college','exam','study','library','notebook','pen','stationery'],
    Bills: ['electricity','water','gas','internet','wifi','phone bill','rent','emi','insurance','tax','maintenance','recharge','postpaid','prepaid'],
    Health: ['gym','medicine','doctor','hospital','pharmacy','medical','health','yoga','fitness','protein','supplement','dental','eye','checkup']
  },

  detect(title) {
    if (!title) return '';
    const lower = title.toLowerCase();
    let bestMatch = '';
    let maxScore = 0;

    for (const [category, words] of Object.entries(this.keywords)) {
      for (const word of words) {
        if (lower.includes(word)) {
          const score = word.length; // Longer match = better
          if (score > maxScore) { maxScore = score; bestMatch = category; }
        }
      }
    }
    return bestMatch;
  }
};

// ===== SPENDING CALENDAR HEATMAP =====
const SpendingHeatmap = {
  render(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const expenses = getExpenses();
    const today = new Date();
    const daysToShow = 90; // Last 3 months
    
    // Build spending map
    const spendingMap = {};
    let maxSpend = 0;
    expenses.forEach(e => {
      const day = (e.date || e.createdAt).substring(0, 10);
      spendingMap[day] = (spendingMap[day] || 0) + e.amount;
      if (spendingMap[day] > maxSpend) maxSpend = spendingMap[day];
    });

    // Generate grid
    let html = '<div class="heatmap-grid">';
    for (let i = daysToShow - 1; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      const amount = spendingMap[key] || 0;
      const intensity = maxSpend > 0 ? Math.min(4, Math.ceil((amount / maxSpend) * 4)) : 0;
      const tooltip = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ': ₹' + Math.round(amount);
      html += '<div class="heatmap-cell level-' + intensity + '" title="' + tooltip + '"></div>';
    }
    html += '</div>';
    
    // Legend
    html += '<div class="heatmap-legend"><span>Less</span>';
    for (let i = 0; i <= 4; i++) html += '<div class="heatmap-cell level-' + i + '" style="width:12px;height:12px;"></div>';
    html += '<span>More</span></div>';

    container.innerHTML = html;
  }
};

// ===== AI FINANCIAL COACH =====
const AICoach = {
  getAdvice(question) {
    const m = getFinancialMetrics();
    const plan = getFinancialPlan();
    const expenses = getExpenses();
    const q = (question || '').toLowerCase();

    // Can I afford?
    if (q.includes('afford') || q.includes('can i spend') || q.includes('can i buy')) {
      if (m.dailySafeLimit > 0) return 'Your safe limit today is ₹' + Math.round(m.dailySafeLimit) + '. If it fits within that, go for it! Otherwise, maybe wait 🤔';
      if (m.isOverspent) return 'Honestly? You\'re already overspent this month. Maybe hold off unless it\'s essential 😬';
      return 'Set a budget first so I can give you accurate advice! 📋';
    }

    // Where am I overspending?
    if (q.includes('overspend') || q.includes('too much') || q.includes('where')) {
      const cats = getCategoryTotals();
      const top = Object.entries(cats).sort((a,b) => b[1]-a[1])[0];
      if (top) return top[0] + ' is eating ' + Math.round(top[1]/m.monthSpent*100) + '% of your budget (₹' + Math.round(top[1]) + '). Try setting a category limit! 🎯';
      return 'Track more expenses and I\'ll tell you exactly where the money goes 📊';
    }

    // How to save?
    if (q.includes('save') || q.includes('saving')) {
      if (m.savingsRate >= 20) return 'You\'re already saving ' + Math.round(m.savingsRate) + '%! That\'s great. To save more, try a no-spend day challenge 💪';
      if (m.income > 0) {
        const target = Math.round(m.income * 0.2);
        const daily = Math.round((m.income - target) / 30);
        return 'To save 20% (₹' + target + '/month), keep daily spending under ₹' + daily + '. Start with small wins! 🌱';
      }
      return 'Set your income first, then I can calculate exactly how much you can save 💰';
    }

    // Budget help
    if (q.includes('budget') || q.includes('plan')) {
      if (plan.monthlyBudget <= 0) return 'Step 1: Set a monthly budget. A good rule is 50% needs, 30% wants, 20% savings of your income 📋';
      return 'Your budget is ₹' + Math.round(plan.monthlyBudget) + ' with ' + Math.round(m.budgetUtilization) + '% used. ' + (m.budgetUtilization > 80 ? 'Careful! Try a no-spend day tomorrow 🎯' : 'You\'re doing well! Keep it up 👑');
    }

    // Stress spending
    if (q.includes('stress') || q.includes('emotional') || q.includes('mood')) {
      const stressAmt = getExpensesByPeriod('month').filter(e => e.mood === 'Stressed').reduce((s,e) => s+e.amount, 0);
      if (stressAmt > 0) return 'Stress spending this month: ₹' + Math.round(stressAmt) + '. Try the 24-hour rule — wait a day before stress purchases 🧘';
      return 'No stress spending detected! Your emotional control is solid 💪';
    }

    // Default
    const tips = [
      'Track every expense, even small ones. Awareness is power 📊',
      'Try the 50/30/20 rule: 50% needs, 30% wants, 20% savings 💡',
      'Set up a no-spend day once a week. Your wallet will thank you 🙏',
      'Review your subscriptions monthly. Cancel what you don\'t use 🔍',
      'Use the 24-hour rule for non-essential purchases over ₹500 ⏰'
    ];
    return tips[Math.floor(Math.random() * tips.length)];
  }
};

// ===== SOUND EFFECTS =====
const SoundFX = {
  play(type) {
    const settings = getSettings();
    if (!settings.notifications) return; // Use notification setting for sounds too
    
    // Use Web Audio API for lightweight sounds
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      gain.gain.value = 0.1;

      if (type === 'success') { osc.frequency.value = 800; osc.type = 'sine'; }
      else if (type === 'xp') { osc.frequency.value = 1200; osc.type = 'triangle'; }
      else if (type === 'warning') { osc.frequency.value = 400; osc.type = 'square'; }
      else if (type === 'celebration') { osc.frequency.value = 1000; osc.type = 'sine'; }

      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.stop(ctx.currentTime + 0.3);
    } catch(e) {}
  }
};

// ===== MONTHLY HISTORY =====
const MonthlyHistory = {
  archiveMonth() {
    const now = new Date();
    // Use 1-indexed month (getMonth() is 0-indexed, so add 1) for human-readable keys
    const key = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const history = JSON.parse(localStorage.getItem(userKey('monthlyHistory')) || '{}');
    
    // Don't re-archive
    if (history[key]) return;

    const monthExpenses = getExpensesByPeriod('month');
    if (monthExpenses.length === 0) return;

    history[key] = {
      totalSpent: monthExpenses.reduce((s,e) => s+e.amount, 0),
      expenseCount: monthExpenses.length,
      topCategory: Object.entries(getCategoryTotals()).sort((a,b) => b[1]-a[1])[0]?.[0] || '-',
      avgPerDay: monthExpenses.reduce((s,e) => s+e.amount, 0) / new Date().getDate(),
      savedAt: new Date().toISOString()
    };

    localStorage.setItem(userKey('monthlyHistory'), JSON.stringify(history));
  },

  getHistory() {
    return JSON.parse(localStorage.getItem(userKey('monthlyHistory')) || '{}');
  },

  getComparison() {
    const history = this.getHistory();
    const keys = Object.keys(history).sort().reverse();
    if (keys.length < 2) return null;
    const current = history[keys[0]];
    const previous = history[keys[1]];
    const change = ((current.totalSpent - previous.totalSpent) / previous.totalSpent * 100).toFixed(0);
    return { current, previous, change, increased: change > 0 };
  }
};

// ===== EMERGENCY ALERTS =====
const EmergencyAlerts = {
  check() {
    const m = getFinancialMetrics();
    const alerts = [];

    if (m.budgetUtilization > 150) {
      alerts.push({ level: 'critical', icon: '🚨', message: 'Spending at ' + Math.round(m.budgetUtilization) + '% of budget! Financial emergency!' });
    }
    if (m.actualSavings < 0 && m.income > 0) {
      alerts.push({ level: 'danger', icon: '💀', message: 'Negative savings! Spending exceeds income by ₹' + Math.round(Math.abs(m.actualSavings)) });
    }

    // Rapid spending spike (today > 3x daily average)
    if (m.dailyAverage > 0 && m.todaySpent > m.dailyAverage * 3) {
      alerts.push({ level: 'warning', icon: '📈', message: 'Spending spike! Today is ' + Math.round(m.todaySpent/m.dailyAverage) + 'x your daily average' });
    }

    // High stress ratio
    const stressSpend = getExpensesByPeriod('month').filter(e => e.mood === 'Stressed').reduce((s,e) => s+e.amount, 0);
    if (m.monthSpent > 0 && stressSpend / m.monthSpent > 0.4) {
      alerts.push({ level: 'warning', icon: '😰', message: Math.round(stressSpend/m.monthSpent*100) + '% of spending is stress-driven. Take care of yourself 🫂' });
    }

    return alerts;
  }
};

// ===== PREMIUM EMPTY STATES =====
const EmptyStates = {
  get(page) {
    const messages = {
      expenses: { emoji: '📊', title: 'No expenses yet', subtitle: 'Suspiciously responsible... or just getting started? 👀', cta: 'Track your first expense →' },
      analytics: { emoji: '📈', title: 'Charts need data', subtitle: 'Add 3+ expenses to unlock beautiful analytics 🎨', cta: 'Add expenses first →' },
      budget: { emoji: '🎯', title: 'No financial plan', subtitle: 'Your wallet needs a game plan bestie 📋', cta: 'Set up your budget →' },
      challenges: { emoji: '🏆', title: 'Challenges await', subtitle: 'Start tracking to unlock daily challenges ��', cta: 'Begin your journey →' },
      reports: { emoji: '📄', title: 'Nothing to export', subtitle: 'Track expenses first, flex reports later 💅', cta: 'Start tracking →' }
    };
    return messages[page] || messages.expenses;
  }
};

// ===== INIT PREMIUM FEATURES =====
document.addEventListener('DOMContentLoaded', () => {
  NotificationEngine.init();
  MonthlyHistory.archiveMonth();
});
