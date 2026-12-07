// ========================================
// DAILY CHECK-IN & SMART REMINDERS
// Emotionally intelligent finance companion
// ========================================

const DailyCheckIn = {

  // ===== INIT =====
  init() {
    this.scheduleReminders();
    this.checkStreak();
    // Show check-in prompt if evening and no expenses today
    const hour = new Date().getHours();
    if (hour >= 19 && getExpensesByPeriod('today').length === 0) {
      setTimeout(() => this.showCheckInPrompt(), 3000);
    }
  },

  // ===== SMART REMINDER SCHEDULING =====
  scheduleReminders() {
    // No separate timer — NotificationEngine in premium.js runs every 30 min
    // and calls window._checkInEvaluate if defined. See premium.js init.
    // We still evaluate once on page load.
    this.evaluateReminder();
  },

  evaluateReminder() {
    const settings = getSettings();
    if (!settings.notifications) return;

    const hour = new Date().getHours();
    const todayExpenses = getExpensesByPeriod('today');
    const lastReminder = localStorage.getItem(userKey('lastReminderTime'));
    const now = Date.now();

    // Don't remind more than once every 4 hours
    if (lastReminder && now - parseInt(lastReminder) < 14400000) return;

    // Evening reminder (7-9 PM) - no expenses today
    if (hour >= 19 && hour <= 21 && todayExpenses.length === 0) {
      this.sendReminder('evening');
      localStorage.setItem(userKey('lastReminderTime'), now.toString());
    }
    // Night reminder (10 PM+) - no expenses today
    else if (hour >= 22 && todayExpenses.length === 0) {
      this.sendReminder('night');
      localStorage.setItem(userKey('lastReminderTime'), now.toString());
    }
    // Afternoon check (2-4 PM) - if user usually tracks by now
    else if (hour >= 14 && hour <= 16 && todayExpenses.length === 0) {
      const streak = getTrackingStreak();
      if (streak >= 3) { // Only remind if they have a streak to protect
        this.sendReminder('afternoon');
        localStorage.setItem(userKey('lastReminderTime'), now.toString());
      }
    }
  },

  // ===== CONTEXT-AWARE MESSAGE GENERATION =====
  sendReminder(timeSlot) {
    const message = this.generateMessage(timeSlot);
    
    // Browser notification
    if (Notification.permission === 'granted') {
      try { new Notification('MindBudget AI 💰', { body: message, tag: 'daily-checkin' }); } catch(e) {}
    }
    
    // In-app toast
    showToast(message, 'info');
  },

  generateMessage(timeSlot) {
    const mode = typeof getPersonality === 'function' ? getPersonality() : 'savage';
    const streak = getTrackingStreak();
    const m = typeof getFinancialMetrics === 'function' ? getFinancialMetrics() : {};
    const todayCount = getExpensesByPeriod('today').length;

    // Avoid repeats - track last 5 messages
    const history = JSON.parse(localStorage.getItem(userKey('reminderHistory')) || '[]');

    let pool = [];

    // Context-aware pools
    if (todayCount === 0 && streak >= 3) {
      // Streak at risk
      pool = this.getStreakMessages(mode, streak);
    } else if (m.isOverspent) {
      pool = this.getOverspentMessages(mode);
    } else if (m.budgetUtilization > 80) {
      pool = this.getBudgetWarningMessages(mode);
    } else if (todayCount === 0) {
      pool = this.getNoExpenseMessages(mode, timeSlot);
    } else {
      pool = this.getGeneralMessages(mode, timeSlot);
    }

    // Filter out recently used messages
    let available = pool.filter(msg => !history.includes(msg));
    if (available.length === 0) available = pool; // Reset if all used

    const chosen = available[Math.floor(Math.random() * available.length)];

    // Save to history (keep last 10)
    history.push(chosen);
    if (history.length > 10) history.shift();
    localStorage.setItem(userKey('reminderHistory'), JSON.stringify(history));

    return chosen;
  },

  // ===== MESSAGE POOLS BY CONTEXT =====

  getStreakMessages(mode, streak) {
    const msgs = {
      savage: [
        `${streak}-day streak on the line. Don't fumble now 💀`,
        `Your streak is watching you... disapprovingly 👁️`,
        `${streak} days of discipline. One skip and it's gone 🪦`,
        `The streak gods demand an offering (expense) 🔥`
      ],
      motivational: [
        `${streak} days strong! Don't break the chain 🔥`,
        `Your streak is proof you're built different 👑`,
        `Day ${streak}! One quick log keeps the momentum 💪`,
        `Champions track daily. You're on day ${streak} 🏆`
      ],
      supportive: [
        `Hey! ${streak}-day streak going strong 💜 Quick log?`,
        `Your consistency is beautiful. Day ${streak} awaits 🌸`,
        `Just a gentle nudge — your streak is ${streak} days ��`,
        `No pressure, but your streak would love a check-in 💜`
      ],
      memelord: [
        `Streak: ${streak} days. Status: about to be ruined 💀`,
        `Your streak rn: "Am I a joke to you?" 🤡`,
        `${streak} days. The streak is literally begging 😭`,
        `POV: You're about to lose a ${streak}-day streak 📉`
      ]
    };
    return msgs[mode] || msgs.savage;
  },

  getOverspentMessages(mode) {
    const msgs = {
      savage: [
        'Budget already exceeded. Log the damage at least 💀',
        'Your wallet filed a complaint. Document the evidence 📋',
        'Overspent era. At least track it for the plot 😭'
      ],
      motivational: [
        'Tough month, but awareness is power. Track today 💪',
        'Even over budget, tracking helps you recover faster 🎯',
        'Every logged expense is a step toward control 📊'
      ],
      supportive: [
        'It\'s okay to overspend sometimes. Tracking helps heal 🫂',
        'No judgment here. Just log what you can 💜',
        'Tomorrow is a fresh start. Today, just track 🌱'
      ],
      memelord: [
        'Budget: deceased 💀 But track it for the memes',
        'Financial crime scene. Document the evidence 🔍',
        'Wallet on life support. Nurse (you) please log vitals 🏥'
      ]
    };
    return msgs[mode] || msgs.savage;
  },

  getBudgetWarningMessages(mode) {
    const msgs = {
      savage: [
        'Budget getting thin. Track before it flatlines 💀',
        '80%+ budget used. Every rupee counts now 😤',
        'Budget survival mode activated. Log everything 🚨'
      ],
      motivational: [
        'Budget awareness = budget control. Quick check-in? 🎯',
        'Tracking now prevents overspending later 💡',
        'Stay sharp! Your budget needs attention today 📊'
      ],
      supportive: [
        'Budget getting tight — tracking helps you stay aware 💜',
        'A quick log can help you plan the rest of the month 🌸',
        'You\'re doing great. Just stay mindful of spending 🫶'
      ],
      memelord: [
        'Budget HP: low. Track expenses to stop the bleeding 🎮',
        'Budget is in the red zone. Document the chaos 📝',
        'Your budget watching you not track: 👁️👄👁️'
      ]
    };
    return msgs[mode] || msgs.savage;
  },

  getNoExpenseMessages(mode, timeSlot) {
    const evening = {
      savage: [
        'Your wallet requested today\'s lore 👀',
        'Financial damage report pending 💸',
        'Day almost over. Expenses won\'t track themselves 💀',
        'The spreadsheet is lonely tonight 📊',
        'Zero expenses logged? Sus 🧐'
      ],
      motivational: [
        'End of day check-in! Any expenses to log? 🌟',
        'Small tracking habits create big savings 👑',
        'A 30-second log now = better decisions tomorrow 💪',
        'Winners track daily. Your turn! 🏆'
      ],
      supportive: [
        'How was today bestie? Any tiny expenses to log? 🫂',
        'Just checking in 💜 Anything to track today?',
        'No pressure — even one expense logged helps 🌸',
        'Your future self will thank you for tracking 🫶'
      ],
      memelord: [
        'Expenses: *exist* You: *ignores* 💀',
        'MindBudget AI: "Notice me senpai" 👉👈',
        'Your expenses are in the DMs. Open them 📩',
        'Track or the streak gets it 🔫🐶'
      ]
    };

    const night = {
      savage: [
        'Before sleeping... any suspicious transactions? 🌚',
        'Midnight confession time: what did you spend today? 💀',
        'Your wallet wants closure before bed 🛏️',
        'Last chance to log before the day resets ⏰'
      ],
      motivational: [
        'Quick bedtime log? Tomorrow starts fresh 🌙',
        'End the day with awareness. Quick track? ✨',
        '2 minutes now = financial clarity tomorrow 🧠'
      ],
      supportive: [
        'Winding down? A quick log before sleep helps 🌙💜',
        'Rest well! Just a gentle reminder to track 🫂',
        'Sweet dreams are made of tracked expenses 🌸'
      ],
      memelord: [
        'It\'s 2 AM and your expenses are untracked 🌚',
        'Sleep is temporary. Financial awareness is forever 💀',
        'Your budget can\'t sleep either. Log something 😭'
      ]
    };

    const afternoon = {
      savage: ['Afternoon check: wallet status? 👀', 'Half the day gone. Any spending to report? 💸'],
      motivational: ['Midday check-in! Staying on track? ��', 'Quick afternoon log keeps you aware 💡'],
      supportive: ['Hey! How\'s the day going financially? 💜', 'Gentle afternoon nudge 🌸'],
      memelord: ['Your expenses are ghosting you rn 👻', 'Afternoon vibe check: wallet edition 💰']
    };

    const pools = { evening, night, afternoon };
    const pool = pools[timeSlot] || pools.evening;
    return pool[mode] || pool.savage;
  },

  getGeneralMessages(mode, timeSlot) {
    const msgs = {
      savage: ['Any more financial crimes today? 💀', 'Tracking complete or still in denial? 😭'],
      motivational: ['Great job tracking today! Any more? 🌟', 'Consistency is your superpower ⚡'],
      supportive: ['You\'re doing amazing with tracking 💜', 'Every entry counts. Proud of you 🫶'],
      memelord: ['Expense tracker go brrr 📊', 'Another day, another tracked expense 🗿']
    };
    return msgs[mode] || msgs.savage;
  },

  // ===== CHECK-IN PROMPT (IN-APP) =====
  showCheckInPrompt() {
    const mode = typeof getPersonality === 'function' ? getPersonality() : 'savage';
    const streak = getTrackingStreak();
    const message = this.generateMessage('evening');

    // Don't show if already shown today
    const lastShown = localStorage.getItem(userKey('checkInShownDate'));
    const today = new Date().toISOString().split('T')[0];
    if (lastShown === today) return;
    localStorage.setItem(userKey('checkInShownDate'), today);

    const popup = document.createElement('div');
    popup.id = 'checkInPopup';
    popup.style.cssText = 'position:fixed;bottom:2rem;right:2rem;max-width:340px;background:rgba(26,26,36,0.95);backdrop-filter:blur(20px);border:1px solid rgba(139,92,246,0.3);border-radius:16px;padding:1.5rem;box-shadow:0 20px 60px rgba(0,0,0,0.5);z-index:9998;animation:slideUp .4s ease;font-family:Poppins,sans-serif;';
    popup.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:0.75rem;">
        <span style="font-size:1.5rem;">💰</span>
        <button onclick="this.parentElement.parentElement.remove()" style="background:none;border:none;color:#64748b;cursor:pointer;font-size:1.2rem;">✕</button>
      </div>
      <p style="color:#f1f5f9;font-size:0.95rem;font-weight:600;margin-bottom:0.5rem;">${message}</p>
      ${streak > 0 ? `<p style="color:#f59e0b;font-size:0.8rem;">🔥 ${streak}-day streak active</p>` : ''}
      <div style="display:flex;gap:0.5rem;margin-top:1rem;">
        <button onclick="window.location.href='expenses.html'" style="flex:1;padding:0.6rem;border-radius:8px;border:none;background:linear-gradient(135deg,#8b5cf6,#ec4899);color:#fff;font-weight:600;cursor:pointer;font-family:inherit;font-size:0.85rem;">Track Now</button>
        <button onclick="document.getElementById('checkInPopup').remove()" style="padding:0.6rem 1rem;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:none;color:#94a3b8;cursor:pointer;font-family:inherit;font-size:0.85rem;">Later</button>
      </div>
    `;

    // Add animation
    if (!document.getElementById('checkInStyles')) {
      const style = document.createElement('style');
      style.id = 'checkInStyles';
      style.textContent = '@keyframes slideUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}';
      document.head.appendChild(style);
    }

    document.body.appendChild(popup);

    // Auto-dismiss after 15 seconds
    setTimeout(() => { if (popup.parentNode) popup.remove(); }, 15000);
  },

  // ===== DAILY DIARY =====
  async saveDiaryEntry(mood, note) {
    const diary = JSON.parse(localStorage.getItem(userKey('financialDiary')) || '[]');
    const today = new Date().toISOString().split('T')[0];
    
    // Update or add today's entry
    const existing = diary.findIndex(d => d.date === today);
    const entry = { date: today, mood, note, createdAt: new Date().toISOString() };
    
    if (existing >= 0) diary[existing] = entry;
    else diary.unshift(entry);
    
    // Keep last 90 days
    if (diary.length > 90) diary.pop();
    localStorage.setItem(userKey('financialDiary'), JSON.stringify(diary));

    // Sync to Firestore — via service layer
    await firestoreSaveDiaryEntry(today, entry);

    // Award XP for journaling
    if (typeof awardXP === 'function') awardXP(15, 'diary_entry');
  },

  getDiary() {
    return JSON.parse(localStorage.getItem(userKey('financialDiary')) || '[]');
  },

  // ===== STREAK CHECK =====
  checkStreak() {
    const streak = getTrackingStreak();
    const lastCelebrated = parseInt(localStorage.getItem(userKey('lastStreakCelebrated')) || '0');
    
    // Celebrate milestones
    if (streak >= 7 && lastCelebrated < 7) {
      this.celebrateStreak(7);
      localStorage.setItem(userKey('lastStreakCelebrated'), '7');
    } else if (streak >= 14 && lastCelebrated < 14) {
      this.celebrateStreak(14);
      localStorage.setItem(userKey('lastStreakCelebrated'), '14');
    } else if (streak >= 30 && lastCelebrated < 30) {
      this.celebrateStreak(30);
      localStorage.setItem(userKey('lastStreakCelebrated'), '30');
    }
  },

  celebrateStreak(days) {
    const messages = {
      7: 'ONE WEEK STREAK! You\'re officially consistent 🔥',
      14: 'TWO WEEKS! Financial discipline is your thing now 💎',
      30: 'THIRTY DAYS! You\'re a tracking legend 👑🎉'
    };
    if (typeof showCelebration === 'function') {
      showCelebration(messages[days] || `${days}-day streak! 🔥`);
    } else {
      showToast(messages[days] || `${days}-day streak! 🔥`, 'success');
    }
    if (typeof awardXP === 'function') awardXP(days >= 30 ? 100 : days >= 14 ? 50 : 30, 'streak_' + days);
  },

  // ===== DAILY INSIGHTS =====
  getDailyInsight() {
    const expenses = getExpenses();
    if (expenses.length < 5) return null;

    const insights = [];
    const moodData = typeof MoodEngine !== 'undefined' ? MoodEngine.analyze() : null;

    if (moodData) {
      if (moodData.highestMood === 'Stressed') insights.push('You spend most when stressed. Try a 5-minute pause before purchases 🧘');
      if (moodData.nightStressCount > 2) insights.push('Late-night stress spending detected. Set a 9 PM wallet freeze 🌙');
      if (moodData.weekendHigher) insights.push('Weekends trigger higher spending. Plan free activities 📅');
    }

    const m = typeof getFinancialMetrics === 'function' ? getFinancialMetrics() : {};
    if (m.savingsRate >= 20) insights.push('Your savings rate is strong! Keep this energy 💪');
    if (m.isOverspendingToday) insights.push('Today\'s spending is above average. Slow down if possible 🎯');

    return insights.length > 0 ? insights[Math.floor(Math.random() * insights.length)] : null;
  }
};

// ===== INITIALIZE ON PAGE LOAD =====
document.addEventListener('DOMContentLoaded', () => {
  DailyCheckIn.init();
});

