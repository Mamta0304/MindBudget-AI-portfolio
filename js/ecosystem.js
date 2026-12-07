// ========================================
// PREMIUM ECOSYSTEM - Phase 2
// Goals, Subscriptions, Wrapped, Predictions
// ========================================

// ===== 1. SMART GOALS SYSTEM =====
const GoalsEngine = {
  getGoals() {
    return JSON.parse(localStorage.getItem(userKey('financialGoals')) || '[]');
  },

  async addGoal(goal) {
    const goals = this.getGoals();
    const newGoal = {
      id: Date.now().toString(),
      title: goal.title,
      targetAmount: goal.targetAmount,
      savedAmount: 0,
      deadline: goal.deadline || null,
      icon: goal.icon || '🎯',
      createdAt: new Date().toISOString()
    };
    goals.push(newGoal);
    localStorage.setItem(userKey('financialGoals'), JSON.stringify(goals));
    // All Firestore writes go through firestoreService.js
    await firestoreSaveGoal(newGoal);
    if (typeof awardXP === 'function') awardXP(15, 'goal_created');
    return newGoal;
  },

  async updateGoalProgress(goalId, amount) {
    const goals = this.getGoals();
    const idx = goals.findIndex(g => g.id === goalId);
    if (idx === -1) return;
    goals[idx].savedAmount = Math.min(goals[idx].targetAmount, (goals[idx].savedAmount || 0) + amount);
    localStorage.setItem(userKey('financialGoals'), JSON.stringify(goals));
    // Check if completed
    if (goals[idx].savedAmount >= goals[idx].targetAmount) {
      if (typeof showCelebration === 'function') showCelebration('Goal achieved: ' + goals[idx].title + '! 🎉👑');
      if (typeof awardXP === 'function') awardXP(100, 'goal_complete_' + goalId);
    }
  },

  deleteGoal(goalId) {
    const goals = this.getGoals();
    const goal = goals.find(g => g.id === goalId);
    const remaining = goals.filter(g => g.id !== goalId);
    localStorage.setItem(userKey('financialGoals'), JSON.stringify(remaining));
    // Delete from Firestore if goal has a firestoreId
    if (goal && goal.firestoreId) {
      const user = getUser();
      if (isFirebaseActive() && user && !user.isGuest && db) {
        try { db.collection('users').doc(user.uid).collection('goals').doc(goal.firestoreId).delete(); } catch(e) {}
      }
    }
  },

  getProgress(goal) {
    const pct = goal.targetAmount > 0 ? (goal.savedAmount / goal.targetAmount) * 100 : 0;
    const m = typeof getFinancialMetrics === 'function' ? getFinancialMetrics() : {};
    const monthlySavings = m.actualSavings > 0 ? m.actualSavings : 0;
    const remaining = goal.targetAmount - (goal.savedAmount || 0);
    const monthsNeeded = monthlySavings > 0 ? Math.ceil(remaining / monthlySavings) : null;
    return { pct: Math.min(100, Math.round(pct)), remaining, monthsNeeded };
  }
};

// ===== 2. SUBSCRIPTION DETECTOR =====
const SubscriptionDetector = {
  detect() {
    const expenses = getExpenses();
    if (expenses.length < 10) return [];

    // Group by title (normalized)
    const groups = {};
    expenses.forEach(e => {
      const key = e.title.toLowerCase().trim();
      if (!groups[key]) groups[key] = [];
      groups[key].push(e);
    });

    const subscriptions = [];
    for (const [title, items] of Object.entries(groups)) {
      if (items.length < 2) continue;
      // Check if amounts are similar (within 10%)
      const amounts = items.map(i => i.amount);
      const avg = amounts.reduce((s,a) => s+a, 0) / amounts.length;
      const consistent = amounts.every(a => Math.abs(a - avg) / avg < 0.15);
      if (!consistent) continue;

      // Check if roughly monthly (25-35 day gaps)
      const dates = items.map(i => new Date(i.date || i.createdAt)).sort((a,b) => a-b);
      if (dates.length >= 2) {
        const gaps = [];
        for (let i = 1; i < dates.length; i++) {
          gaps.push((dates[i] - dates[i-1]) / 86400000);
        }
        const avgGap = gaps.reduce((s,g) => s+g, 0) / gaps.length;
        const isMonthly = avgGap >= 25 && avgGap <= 35;
        const isWeekly = avgGap >= 5 && avgGap <= 9;

        if (isMonthly || isWeekly) {
          subscriptions.push({
            title: items[0].title,
            amount: Math.round(avg),
            frequency: isMonthly ? 'monthly' : 'weekly',
            category: items[0].category,
            count: items.length,
            lastDate: dates[dates.length - 1].toISOString()
          });
        }
      }
    }

    return subscriptions;
  },

  getMonthlyTotal() {
    const subs = this.detect();
    return subs.reduce((total, s) => {
      return total + (s.frequency === 'monthly' ? s.amount : s.amount * 4);
    }, 0);
  },

  getInsights() {
    const subs = this.detect();
    if (subs.length === 0) return [];
    const total = this.getMonthlyTotal();
    const insights = [];
    insights.push('📋 ' + subs.length + ' recurring payment' + (subs.length > 1 ? 's' : '') + ' detected (₹' + total + '/month)');
    const m = typeof getFinancialMetrics === 'function' ? getFinancialMetrics() : {};
    if (m.budget > 0) {
      const pct = Math.round(total / m.budget * 100);
      insights.push('🔄 Subscriptions use ' + pct + '% of your monthly budget');
    }
    if (total > 2000) insights.push('💡 Review subscriptions — could save ₹' + Math.round(total * 0.3) + '/month by cutting unused ones');
    return insights;
  }
};

// ===== 3. OVERSPENDING PREDICTOR =====
const SpendingPredictor = {
  predict() {
    const m = typeof getFinancialMetrics === 'function' ? getFinancialMetrics() : {};
    const expenses = getExpensesByPeriod('month');
    if (expenses.length < 3 || m.budget <= 0) return null;

    const dailyRate = m.monthSpent / Math.max(1, m.dayOfMonth);
    const projected = dailyRate * m.daysInMonth;
    const daysToExceed = m.remainingBudget > 0 ? Math.round(m.remainingBudget / dailyRate) : 0;

    // Category velocity (which category is growing fastest)
    const catByWeek = {};
    const now = new Date();
    expenses.forEach(e => {
      const daysAgo = Math.floor((now - new Date(e.date || e.createdAt)) / 86400000);
      const week = daysAgo < 7 ? 'recent' : 'older';
      const key = e.category + '_' + week;
      catByWeek[key] = (catByWeek[key] || 0) + e.amount;
    });

    let fastestGrowing = null;
    let maxGrowth = 0;
    const categories = [...new Set(expenses.map(e => e.category))];
    categories.forEach(cat => {
      const recent = catByWeek[cat + '_recent'] || 0;
      const older = catByWeek[cat + '_older'] || 0;
      if (older > 0) {
        const growth = (recent - older) / older;
        if (growth > maxGrowth) { maxGrowth = growth; fastestGrowing = cat; }
      }
    });

    // Weekend risk
    const weekendSpend = expenses.filter(e => { const d = new Date(e.date||e.createdAt).getDay(); return d===0||d===6; }).reduce((s,e)=>s+e.amount,0);
    const weekdaySpend = m.monthSpent - weekendSpend;
    const weekendRisk = weekendSpend > weekdaySpend * 0.6;

    return {
      projectedTotal: Math.round(projected),
      willExceed: projected > m.budget,
      daysToExceed: daysToExceed > 0 ? daysToExceed : null,
      overBy: Math.round(Math.max(0, projected - m.budget)),
      fastestGrowing,
      growthRate: Math.round(maxGrowth * 100),
      weekendRisk,
      dailyRate: Math.round(dailyRate),
      riskLevel: projected > m.budget * 1.3 ? 'high' : projected > m.budget ? 'medium' : 'low'
    };
  },

  getWarnings() {
    const pred = this.predict();
    if (!pred) return [];
    const warnings = [];
    const mode = typeof getPersonality === 'function' ? getPersonality() : 'savage';

    if (pred.willExceed && pred.daysToExceed) {
      const msgs = {
        savage: '💀 At this pace, budget dies in ' + pred.daysToExceed + ' days',
        motivational: '⚠️ ' + pred.daysToExceed + ' days until budget limit. You can adjust! 💪',
        supportive: '💜 Budget may be tight in ' + pred.daysToExceed + ' days. Let\'s plan ahead',
        memelord: '🎮 Budget HP: ' + pred.daysToExceed + ' days remaining. Boss fight incoming 💀'
      };
      warnings.push(msgs[mode] || msgs.savage);
    }

    if (pred.fastestGrowing && pred.growthRate > 30) {
      warnings.push('📈 ' + pred.fastestGrowing + ' spending growing ' + pred.growthRate + '% faster than last week');
    }

    if (pred.weekendRisk) {
      warnings.push('📅 Weekend spending is disproportionately high. Plan free activities!');
    }

    if (pred.overBy > 0) {
      warnings.push('📊 Projected overspend: ₹' + pred.overBy + ' over budget by month-end');
    }

    return warnings;
  }
};

// ===== 4. MONTHLY STORY GENERATOR =====
const MonthlyStory = {
  generate() {
    const expenses = getExpensesByPeriod('month');
    if (expenses.length < 5) return null;

    const m = typeof getFinancialMetrics === 'function' ? getFinancialMetrics() : {};
    const catTotals = typeof getCategoryTotals === 'function' ? getCategoryTotals() : {};
    const topCat = Object.entries(catTotals).sort((a,b) => b[1]-a[1])[0];
    const biggest = expenses.reduce((max, e) => e.amount > max.amount ? e : max, expenses[0]);
    const smallest = expenses.reduce((min, e) => e.amount < min.amount ? e : min, expenses[0]);
    const stressExp = expenses.filter(e => e.mood === 'Stressed');
    const happyExp = expenses.filter(e => e.mood === 'Happy');
    const nightExp = expenses.filter(e => new Date(e.date||e.createdAt).getHours() >= 21);
    const personality = typeof PersonalityEngine !== 'undefined' ? PersonalityEngine.calculate() : { type: 'Explorer', emoji: '🌱' };
    const month = new Date().toLocaleDateString('en-US', { month: 'long' });

    return {
      month,
      totalSpent: m.monthSpent,
      totalSaved: Math.max(0, m.actualSavings),
      expenseCount: expenses.length,
      topCategory: topCat ? topCat[0] : '-',
      topCategoryAmount: topCat ? topCat[1] : 0,
      biggestPurchase: { title: biggest.title, amount: biggest.amount },
      smallestPurchase: { title: smallest.title, amount: smallest.amount },
      stressSpending: stressExp.reduce((s,e) => s+e.amount, 0),
      stressCount: stressExp.length,
      happyCount: happyExp.length,
      nightCount: nightExp.length,
      personality,
      budgetUsed: Math.round(m.budgetUtilization),
      savingsRate: Math.round(m.savingsRate)
    };
  },

  getSlides() {
    const d = this.generate();
    if (!d) return [{ emoji: '📊', title: 'Not Enough Data', sub: 'Track 5+ expenses this month to unlock your story!' }];

    const mode = typeof getPersonality === 'function' ? getPersonality() : 'savage';
    const slides = [
      { emoji: '📖', title: d.month + ' Financial Story', sub: 'Let\'s see how you did...' },
      { emoji: '💸', title: '₹' + Math.round(d.totalSpent).toLocaleString('en-IN') + ' Spent', sub: d.expenseCount + ' transactions this month' },
    ];

    if (d.totalSaved > 0) slides.push({ emoji: '💰', title: '₹' + Math.round(d.totalSaved).toLocaleString('en-IN') + ' Saved!', sub: 'Savings rate: ' + d.savingsRate + '% 👑' });
    else slides.push({ emoji: '😬', title: 'No Savings This Month', sub: 'Spending exceeded income. Reset next month! 💪' });

    slides.push({ emoji: '🏷️', title: 'Top Category: ' + d.topCategory, sub: '₹' + Math.round(d.topCategoryAmount).toLocaleString('en-IN') + ' spent here' });
    slides.push({ emoji: '😱', title: 'Biggest: ' + d.biggestPurchase.title, sub: '₹' + d.biggestPurchase.amount + ' — worth it?' });

    if (d.stressCount > 0) slides.push({ emoji: '😰', title: d.stressCount + ' Stress Purchases', sub: '₹' + Math.round(d.stressSpending) + ' spent while stressed' });
    if (d.nightCount > 2) slides.push({ emoji: '🌙', title: d.nightCount + ' Late-Night Purchases', sub: 'The midnight shopping villain strikes again 💀' });

    slides.push({ emoji: d.personality.emoji, title: 'Personality: ' + d.personality.type, sub: d.personality.desc });

    const verdict = d.budgetUsed <= 80 ? '✅ Budget survived! Well done 👑' : d.budgetUsed <= 100 ? '⚠️ Close call! Budget barely made it' : '💀 Budget didn\'t survive. RIP.';
    slides.push({ emoji: '🎬', title: 'The Verdict', sub: verdict });
    slides.push({ emoji: '🎉', title: 'That\'s ' + d.month + '!', sub: 'New month, new budget, new you 🚀' });

    return slides;
  },

  // Show wrapped-style fullscreen experience
  showWrapped() {
    const slides = this.getSlides();
    let current = 0;

    const overlay = document.createElement('div');
    overlay.id = 'wrappedOverlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#0f0f14;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Poppins,sans-serif;cursor:pointer;';

    function renderSlide(idx) {
      const s = slides[idx];
      overlay.innerHTML = `
        <div style="text-align:center;padding:2rem;animation:fadeSlide .5s ease;max-width:400px;">
          <div style="font-size:5rem;margin-bottom:1.5rem;">${s.emoji}</div>
          <h1 style="font-size:1.8rem;font-weight:800;color:#f1f5f9;margin-bottom:0.75rem;background:linear-gradient(135deg,#8b5cf6,#ec4899);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">${s.title}</h1>
          <p style="color:#94a3b8;font-size:1rem;line-height:1.6;">${s.sub}</p>
          <div style="margin-top:2rem;display:flex;gap:4px;justify-content:center;">
            ${slides.map((_,i) => '<div style="width:' + (i===idx?'24px':'8px') + ';height:4px;border-radius:2px;background:' + (i===idx?'#8b5cf6':'rgba(255,255,255,0.2)') + ';transition:all .3s;"></div>').join('')}
          </div>
          <p style="color:#64748b;font-size:0.75rem;margin-top:1.5rem;">${idx < slides.length-1 ? 'Tap to continue →' : 'Tap to close'}</p>
        </div>
      `;
    }

    overlay.addEventListener('click', () => {
      current++;
      if (current >= slides.length) { overlay.remove(); return; }
      renderSlide(current);
      if (typeof SoundFX !== 'undefined') SoundFX.play('success');
    });

    // Add animation
    const style = document.createElement('style');
    style.textContent = '@keyframes fadeSlide{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}';
    overlay.appendChild(style);

    renderSlide(0);
    document.body.appendChild(overlay);
  }
};

// ===== 5. EXPANDED PERSONALITY MODES =====
const ExpandedPersonality = {
  getModes() {
    return [
      { id: 'savage', label: 'Savage 💀', desc: 'Roasts your spending lovingly' },
      { id: 'motivational', label: 'Motivational 🌟', desc: 'Hypes you up constantly' },
      { id: 'supportive', label: 'Supportive 🫂', desc: 'Gentle and caring' },
      { id: 'memelord', label: 'Meme Lord 😂', desc: 'Internet humor energy' },
      { id: 'therapist', label: 'Therapist 🧠', desc: 'Mindful and analytical' },
      { id: 'bigsister', label: 'Big Sister 👑', desc: 'Protective and wise' },
      { id: 'corporate', label: 'Corporate 📊', desc: 'Professional and data-driven' }
    ];
  },

  getResponse(context, mode) {
    const extra = {
      therapist: {
        overspent: 'Let\'s understand what triggered this spending. Was it emotional or planned? 🧠',
        underBudget: 'Your financial boundaries are healthy. This reflects good self-regulation 🌱',
        expense: 'Notice how this purchase made you feel. Awareness is the first step 🧘'
      },
      bigsister: {
        overspent: 'Okay listen, we need to talk about this budget situation 👑',
        underBudget: 'That\'s my financially responsible bestie right there 💅',
        expense: 'Did you actually need this or was it a want? Be honest with me 👀'
      },
      corporate: {
        overspent: 'Budget deviation: ' + (context.pct || 0) + '%. Corrective action recommended 📊',
        underBudget: 'Budget compliance: satisfactory. Continue current trajectory 📈',
        expense: 'Transaction logged. Category allocation updated. Proceed 📋'
      }
    };
    return extra[mode]?.[context.type] || null;
  }
};

