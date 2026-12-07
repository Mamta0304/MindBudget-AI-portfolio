// ========================================
// ADVANCED AI FEATURES
// Mood Engine, Personality, Wrapped,
// Affordability Checker, Timeline
// ========================================

// ===== 1. MOOD VS SPENDING ENGINE =====
const MoodEngine = {
  analyze() {
    const expenses = getExpensesByPeriod('month');
    if (expenses.length < 3) return null;

    const moodSpending = {};
    const moodCount = {};
    expenses.forEach(e => {
      moodSpending[e.mood] = (moodSpending[e.mood] || 0) + e.amount;
      moodCount[e.mood] = (moodCount[e.mood] || 0) + 1;
    });

    const moodAvg = {};
    for (const mood in moodSpending) {
      moodAvg[mood] = moodSpending[mood] / moodCount[mood];
    }

    // Find highest spending mood
    const sorted = Object.entries(moodAvg).sort((a,b) => b[1] - a[1]);
    const highest = sorted[0];
    const lowest = sorted[sorted.length - 1];

    // Time analysis
    const nightStress = expenses.filter(e => {
      const h = new Date(e.date || e.createdAt).getHours();
      return h >= 21 && e.mood === 'Stressed';
    });

    // Weekend mood
    const weekendExp = expenses.filter(e => {
      const d = new Date(e.date || e.createdAt).getDay();
      return d === 0 || d === 6;
    });
    const weekendTotal = weekendExp.reduce((s,e) => s+e.amount, 0);
    const weekdayTotal = expenses.reduce((s,e) => s+e.amount, 0) - weekendTotal;

    return {
      moodSpending, moodCount, moodAvg, sorted,
      highestMood: highest ? highest[0] : null,
      highestAvg: highest ? highest[1] : 0,
      lowestMood: lowest ? lowest[0] : null,
      nightStressCount: nightStress.length,
      weekendHigher: weekendExp.length > 0 && (weekendTotal / Math.max(1, weekendExp.length)) > (weekdayTotal / Math.max(1, expenses.length - weekendExp.length))
    };
  },

  getInsights() {
    const data = this.analyze();
    if (!data) return [];
    const insights = [];
    const totalSpend = Object.values(data.moodSpending).reduce((s,v) => s+v, 0);

    if (data.highestMood) {
      const pct = Math.round(data.moodSpending[data.highestMood] / totalSpend * 100);
      insights.push('You spend ' + pct + '% more while ' + data.highestMood.toLowerCase() + ' (avg ₹' + Math.round(data.highestAvg) + '/purchase)');
    }
    if (data.moodSpending['Stressed'] && totalSpend > 0) {
      const stressPct = Math.round(data.moodSpending['Stressed'] / totalSpend * 100);
      if (stressPct > 20) insights.push('Stress drives ' + stressPct + '% of your spending. Try the 24-hour rule 🧘');
    }
    if (data.nightStressCount > 2) {
      insights.push('Most emotional spending happens at night (' + data.nightStressCount + ' purchases). Set a 9 PM spending freeze 🌙');
    }
    if (data.weekendHigher) {
      insights.push('Weekend moods cause higher spending. Plan free activities 📅');
    }
    if (data.lowestMood && data.moodAvg[data.lowestMood] < data.highestAvg * 0.5) {
      insights.push(data.lowestMood + ' mood = lowest spending. Channel that energy! 💪');
    }
    return insights;
  }
};

// ===== 2. SPENDING PERSONALITY =====
const PersonalityEngine = {
  calculate() {
    const expenses = getExpenses();
    const m = getFinancialMetrics();
    const plan = getFinancialPlan();
    if (expenses.length < 5) return { type: 'New Explorer', emoji: '🌱', desc: 'Just getting started! Keep tracking to discover your spending personality.', tips: ['Track daily for 7 days', 'Set a budget', 'Try different categories'] };

    const catTotals = getCategoryTotals();
    const moodData = MoodEngine.analyze();
    const topCat = Object.entries(catTotals).sort((a,b) => b[1]-a[1])[0];
    const stressRatio = moodData && m.monthSpent > 0 ? (moodData.moodSpending['Stressed'] || 0) / m.monthSpent : 0;
    const shoppingRatio = (catTotals['Shopping'] || 0) / Math.max(1, m.monthSpent);
    const foodRatio = (catTotals['Food'] || 0) / Math.max(1, m.monthSpent);
    const entertainRatio = (catTotals['Entertainment'] || 0) / Math.max(1, m.monthSpent);

    // Determine personality
    if (m.savingsRate >= 30 && m.budgetUtilization <= 70) return { type: 'Silent Saver', emoji: '👑', desc: 'You save like a pro and barely touch your budget. Financial royalty.', tips: ['Invest your savings', 'Set bigger goals', 'You\'re an inspiration'] };
    if (m.budgetUtilization <= 50 && plan.monthlyBudget > 0) return { type: 'Budget Monk', emoji: '🧘', desc: 'Disciplined, minimal, intentional. You spend with purpose.', tips: ['Maintain this discipline', 'Reward yourself occasionally', 'Share your wisdom'] };
    if (stressRatio > 0.3) return { type: 'Retail Therapist', emoji: '🛒', desc: 'Stress = shopping for you. Your cart is your coping mechanism.', tips: ['Try the 24-hour rule', 'Find free stress relief', 'Set a stress-spending limit'] };
    if (shoppingRatio > 0.4) return { type: 'Impulse Spender', emoji: '💀', desc: 'Add to cart is your love language. Your wallet lives in fear.', tips: ['Uninstall shopping apps for a week', 'Use a wishlist with 48hr wait', 'Set a weekly shopping cap'] };
    if (moodData && moodData.weekendHigher) return { type: 'Weekend Warrior', emoji: '🍕', desc: 'Weekdays = disciplined. Weekends = chaos. The duality of you.', tips: ['Plan free weekend activities', 'Set a weekend-only budget', 'Meal prep to reduce food spending'] };
    if (foodRatio > 0.35) return { type: 'Foodie Finance', emoji: '🍔', desc: 'Your stomach runs your budget. Every meal is an experience.', tips: ['Meal prep 3 days a week', 'Set a daily food budget', 'Cook more, order less'] };
    if (entertainRatio > 0.3) return { type: 'Experience Collector', emoji: '🎬', desc: 'Movies, music, games — you invest in experiences over things.', tips: ['Find free entertainment', 'Share subscriptions', 'Set an entertainment cap'] };
    if (m.budgetUtilization > 120) return { type: 'Chaos Consumer', emoji: '😭', desc: 'Budget? What budget? You live on the financial edge.', tips: ['Start with a realistic budget', 'Track every single expense', 'Try a no-spend week challenge'] };

    return { type: 'Balanced Spender', emoji: '⚖️', desc: 'You\'re fairly balanced across categories. Steady and aware.', tips: ['Keep tracking consistently', 'Set savings goals', 'Try to increase savings rate'] };
  }
};

// ===== 3. "CAN I AFFORD THIS?" CHECKER =====
const AffordabilityChecker = {
  check(amount) {
    const m = getFinancialMetrics();
    const plan = getFinancialPlan();
    if (!amount || amount <= 0) return { affordable: false, message: 'Enter a valid amount', score: 0 };

    if (plan.monthlyBudget <= 0 && plan.income <= 0) {
      return { affordable: false, message: 'Set your budget first so I can help! 📋', score: 0, risk: 'unknown' };
    }

    const afterPurchase = m.remainingBudget - amount;
    const daysLeft = m.daysLeft;
    const dailyAfter = afterPurchase > 0 ? afterPurchase / daysLeft : 0;
    const impactOnSavings = plan.savingsGoal > 0 ? Math.round(amount / plan.savingsGoal * 100) : 0;

    let score = 100;
    let risk = 'safe';
    let message = '';
    const mode = typeof getPersonality === 'function' ? getPersonality() : 'savage';

    // Already overspent
    if (m.isOverspent) {
      score = 0; risk = 'critical';
      message = mode === 'savage' ? 'Wallet says NO bestie. You\'re already overspent 💀' :
                mode === 'supportive' ? 'Maybe not right now. You\'re over budget already 🫂' :
                'Budget already exceeded. This would make it worse 📉';
    }
    // Would cause overspending
    else if (afterPurchase < 0) {
      score = 10; risk = 'high';
      message = mode === 'savage' ? 'Technically possible... financially disastrous 💀' :
                mode === 'supportive' ? 'This would push you over budget. Maybe wait? 💜' :
                'This exceeds your remaining budget by ₹' + Math.round(Math.abs(afterPurchase));
    }
    // Would leave very little
    else if (dailyAfter < m.dailyAverage * 0.3) {
      score = 35; risk = 'medium';
      message = mode === 'savage' ? 'Technically yes… emotionally risky 💀 Only ₹' + Math.round(dailyAfter) + '/day left after' :
                mode === 'supportive' ? 'You can, but it\'ll be tight. ₹' + Math.round(dailyAfter) + '/day remaining 🤔' :
                'Affordable but leaves only ₹' + Math.round(dailyAfter) + '/day for ' + daysLeft + ' days';
    }
    // Affordable
    else if (amount <= m.dailySafeLimit) {
      score = 90; risk = 'safe';
      message = mode === 'savage' ? 'Safe purchase detected �� Go for it!' :
                mode === 'supportive' ? 'Yes! This fits comfortably in your budget ��' :
                'Well within your daily limit. Smart purchase! ✅';
    }
    // Moderate
    else {
      score = 60; risk = 'low';
      message = mode === 'savage' ? 'Affordable but not free money. Spend wisely 🧠' :
                mode === 'supportive' ? 'You can afford this! Just be mindful of the rest of the month 💜' :
                'Fits in budget. ₹' + Math.round(afterPurchase) + ' remaining after.';
    }

    return { affordable: score > 30, message, score, risk, afterPurchase: Math.round(afterPurchase), dailyAfter: Math.round(dailyAfter), impactOnSavings, daysLeft };
  }
};

// ===== 4. DAILY TIMELINE =====
const Timeline = {
  generate() {
    const today = getExpensesByPeriod('today');
    const items = [];

    today.forEach(e => {
      const time = new Date(e.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
      const emoji = {Food:'🍕',Shopping:'🛍️',Travel:'✈️',Education:'📚',Entertainment:'🎬',Bills:'📄',Health:'❤️'}[e.category] || '💰';
      const moodEmoji = {Happy:'😊',Neutral:'😐',Stressed:'😰',Excited:'🤩',Sad:'😢'}[e.mood] || '';
      items.push({ time, text: '₹' + e.amount + ' on ' + e.category + ' ' + moodEmoji, emoji, type: 'expense' });
    });

    // Add milestones
    const streak = getTrackingStreak();
    if (streak > 0 && today.length > 0) {
      items.push({ time: 'Today', text: streak + '-day tracking streak 🔥', emoji: '🔥', type: 'milestone' });
    }

    const m = getFinancialMetrics();
    if (m.isOverspendingToday) {
      items.push({ time: 'Alert', text: 'Over daily safe limit! ⚠️', emoji: '⚠️', type: 'alert' });
    }

    return items;
  }
};

// ===== 5. FINANCE WRAPPED (YEARLY SUMMARY) =====
const FinanceWrapped = {
  generate() {
    const expenses = getExpenses();
    if (expenses.length < 10) return null;

    const totalSpent = expenses.reduce((s,e) => s+e.amount, 0);
    const catTotals = {};
    const moodTotals = {};
    expenses.forEach(e => {
      catTotals[e.category] = (catTotals[e.category] || 0) + e.amount;
      moodTotals[e.mood] = (moodTotals[e.mood] || 0) + e.amount;
    });

    const topCategory = Object.entries(catTotals).sort((a,b) => b[1]-a[1])[0];
    const topMood = Object.entries(moodTotals).sort((a,b) => b[1]-a[1])[0];
    const biggestExpense = expenses.reduce((max, e) => e.amount > max.amount ? e : max, expenses[0]);
    const smallestExpense = expenses.reduce((min, e) => e.amount < min.amount ? e : min, expenses[0]);
    const personality = PersonalityEngine.calculate();

    // Monthly breakdown
    const monthlyTotals = {};
    expenses.forEach(e => {
      const key = new Date(e.date || e.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      monthlyTotals[key] = (monthlyTotals[key] || 0) + e.amount;
    });
    const highestMonth = Object.entries(monthlyTotals).sort((a,b) => b[1]-a[1])[0];

    return {
      totalSpent, expenseCount: expenses.length,
      topCategory: topCategory ? topCategory[0] : '-',
      topCategoryAmount: topCategory ? topCategory[1] : 0,
      topMood: topMood ? topMood[0] : '-',
      biggestExpense: { title: biggestExpense.title, amount: biggestExpense.amount, category: biggestExpense.category },
      smallestExpense: { title: smallestExpense.title, amount: smallestExpense.amount },
      personality,
      highestMonth: highestMonth ? highestMonth[0] : '-',
      highestMonthAmount: highestMonth ? highestMonth[1] : 0,
      avgPerExpense: Math.round(totalSpent / expenses.length),
      streak: getTrackingStreak(),
      level: getLevel()
    };
  },

  getSlides() {
    const data = this.generate();
    if (!data) return [{ emoji: '📊', title: 'Not Enough Data', subtitle: 'Track 10+ expenses to unlock your Finance Wrapped!' }];

    return [
      { emoji: '💰', title: 'Your Finance Wrapped', subtitle: 'Let\'s see how you spent this year...' },
      { emoji: '📊', title: data.expenseCount + ' Expenses Tracked', subtitle: 'Total: ₹' + data.totalSpent.toLocaleString('en-IN') },
      { emoji: '🏷️', title: 'Top Category: ' + data.topCategory, subtitle: '₹' + data.topCategoryAmount.toLocaleString('en-IN') + ' spent here' },
      { emoji: '😱', title: 'Biggest Purchase', subtitle: data.biggestExpense.title + ' — ₹' + data.biggestExpense.amount },
      { emoji: '🤏', title: 'Smallest Purchase', subtitle: data.smallestExpense.title + ' — ₹' + data.smallestExpense.amount },
      { emoji: data.personality.emoji, title: 'Your Personality', subtitle: data.personality.type + ' — ' + data.personality.desc },
      { emoji: '📅', title: 'Highest Month: ' + data.highestMonth, subtitle: '₹' + data.highestMonthAmount.toLocaleString('en-IN') + ' spent' },
      { emoji: '🔥', title: data.streak + '-Day Streak', subtitle: 'Level ' + data.level.level + ' — ' + data.level.title },
      { emoji: '🎉', title: 'That\'s a Wrap!', subtitle: 'Keep tracking. Keep growing. 👑' }
    ];
  }
};

// ===== 6. SOCIAL SHARING =====
const SocialShare = {
  generateCard(type, data) {
    const card = document.createElement('div');
    card.style.cssText = 'width:400px;padding:2rem;background:linear-gradient(135deg,#0f0f14,#1a1a2e);border-radius:20px;border:1px solid rgba(139,92,246,0.3);text-align:center;font-family:Poppins,sans-serif;';
    card.innerHTML = '<div style="font-size:3rem;margin-bottom:1rem;">' + (data.emoji || '💰') + '</div><h2 style="color:#f1f5f9;font-size:1.3rem;margin-bottom:0.5rem;">' + (data.title || '') + '</h2><p style="color:#94a3b8;font-size:0.9rem;">' + (data.subtitle || '') + '</p><p style="color:#8b5cf6;font-size:0.75rem;margin-top:1.5rem;">MindBudget AI 💰</p>';
    return card;
  }
};

