// ========================================
// GEN-Z PERSONALITY ENGINE
// MindBudget AI - Smart Reactions & Roasts
// ========================================

// ===== PERSONALITY MODES =====
function getPersonality() {
  const settings = getSettings();
  return settings.personality || 'savage';
}

// ===== EXPENSE REACTIONS =====
function getExpenseReaction(expense) {
  const mode = getPersonality();
  const { category, amount, mood } = expense;
  const budget = typeof getBudget === 'function' ? getBudget() : 0;
  let isOverBudget = false;
  try {
    const metrics = getFinancialMetrics();
    isOverBudget = budget > 0 && metrics.budgetUtilization > 100;
  } catch(e) {}
  const isHighSpend = amount > 1000;
  const isLowSpend = amount < 100;

  const reactions = {
    savage: getSavageReaction(category, amount, mood, isHighSpend, isLowSpend, isOverBudget),
    motivational: getMotivationalReaction(category, amount, mood, isHighSpend, isLowSpend),
    supportive: getSupportiveReaction(category, amount, mood, isHighSpend, isLowSpend),
    memelord: getMemeLordReaction(category, amount, mood, isHighSpend, isLowSpend, isOverBudget)
  };

  return reactions[mode] || reactions.savage;
}

function getSavageReaction(cat, amount, mood, high, low, overBudget) {
  if (overBudget) {
    const r = ['Budget is crying in the corner rn 💀', 'Your budget just filed a missing report 🚨', 'Budget said: "I quit" 💀', 'Financial crimes detected 🚔'];
    return r[Math.floor(Math.random() * r.length)];
  }
  if (mood === 'Stressed') {
    const r = ['Emotional damage detected 💳', 'Stress shopping arc activated 😭', 'Your feelings are expensive bestie 💀', 'Therapy might be cheaper ngl 🫠'];
    return r[Math.floor(Math.random() * r.length)];
  }
  if (cat === 'Food') {
    if (high) return pick(['Bro opened a restaurant or what 💀', 'Gordon Ramsay would be proud... of the bill 😭', 'Your stomach has expensive taste 🍽️']);
    if (low) return pick(['Snack attack detected 🍟', 'Tiny hunger, tiny damage ✅', 'Acceptable munch 🫡']);
    return pick(['Feed acquired 🍕', 'Tummy happy, wallet... surviving 😅', 'Foodie mode: ON 🔥']);
  }
  if (cat === 'Shopping') {
    if (high) return pick(['Your cart won. Again. 😭', 'Retail therapy hitting different 💀', 'Amazon CEO just smiled somewhere 📦', 'Your wallet unfollowed you 💀']);
    return pick(['Retail therapy activated 🛒', 'Shopping spree? More like shopping sprint 🏃', 'Add to cart energy 🛍️']);
  }
  if (cat === 'Travel') {
    if (high) return pick(['Main character energy ✈️', 'Wanderlust is expensive bestie 🌍', 'GPS says: wallet left behind 💀']);
    return pick(['On the move 🚗', 'Travel logged, memories loading ✈️', 'Adventure tax paid 🗺️']);
  }
  if (cat === 'Entertainment') {
    if (high) return pick(['Living your best life... expensively 🎬', 'Entertainment budget said goodbye 👋', 'Fun isn\'t free apparently 💀']);
    return pick(['Vibes acquired 🎵', 'Entertainment unlocked 🎮', 'Fun fund deployed 🎉']);
  }
  if (cat === 'Bills') {
    return pick(['Adulting tax collected 📄', 'Bills don\'t care about your feelings 💀', 'Responsibility hits hard 😤', 'The boring but necessary kind 📋']);
  }
  if (cat === 'Education') {
    return pick(['Investing in that brain 🧠', 'Knowledge isn\'t free but it\'s worth it 📚', 'Future you says thanks 🎓']);
  }
  if (cat === 'Health') {
    return pick(['Health is wealth fr fr 💪', 'Body maintenance mode 🏥', 'Self-care isn\'t selfish 🧘']);
  }
  if (high) return pick(['Big spender energy 💸', 'Your wallet felt that 💀', 'Money said bye-bye 👋']);
  if (low) return pick(['Micro transaction 🤏', 'Barely a scratch 😌', 'Pocket change vibes ✅']);
  return pick(['Noted 📝', 'Tracked and logged 📊', 'Another one for the records 🗂️']);
}

function getMotivationalReaction(cat, amount, mood, high, low) {
  if (mood === 'Stressed') return pick(['Take a breath. You\'re doing great 🌟', 'Tough day? Tomorrow is a fresh start 💪', 'Progress, not perfection 🌈']);
  if (low) return pick(['Small wins matter! 🌟', 'Every rupee tracked is a step forward 📈', 'Discipline in the details 💎']);
  if (high) return pick(['Big expense, bigger awareness 💡', 'Knowing is half the battle 🎯', 'Track it, learn from it, grow 🌱']);
  if (cat === 'Education') return pick(['Investing in yourself = best ROI 🚀', 'Knowledge compounds like interest 📚', 'Future millionaire moves 🧠']);
  if (cat === 'Health') return pick(['Your body is your greatest asset 💪', 'Health first, wealth follows 🌟', 'Self-investment at its finest ✨']);
  return pick(['Every expense tracked = more control 📊', 'Awareness is the first step to mastery 🎯', 'You\'re building great habits 🔥', 'Keep going, you\'re doing amazing 💫']);
}

function getSupportiveReaction(cat, amount, mood, high, low) {
  if (mood === 'Stressed') return pick(['Hey, it\'s okay. We all have those days 🫂', 'Be gentle with yourself today 💜', 'You\'re doing your best, and that\'s enough 🌸']);
  if (mood === 'Sad') return pick(['Sending virtual hugs 🤗', 'It\'s okay to not be okay 💙', 'Tomorrow will be better 🌅']);
  if (mood === 'Happy') return pick(['Love to see you happy! 😊', 'Joy is priceless 🌈', 'Happy spending = no regrets ✨']);
  if (high) return pick(['No judgment here 💜', 'Sometimes we need to spend, and that\'s okay ��', 'You\'re aware of it, that\'s what matters 💫']);
  return pick(['Tracked! You\'re doing great ��', 'One step at a time 🌱', 'Proud of you for tracking 🫶', 'Every entry counts 📝']);
}

function getMemeLordReaction(cat, amount, mood, high, low, overBudget) {
  if (overBudget) return pick(['Budget: "Am I a joke to you?" 🤡', 'Me: I\'ll save money. Also me: 🛒💸', 'Budget left the chat 💀', 'Financial advisor resigned 📝']);
  if (mood === 'Stressed') return pick(['Me: I\'m stressed. Bank account: same 💀', 'Stress + Shopping = Serotonin (temporary) 🧪', 'Coping mechanism: activated 🎮']);
  if (cat === 'Food') {
    if (high) return pick(['Food > Savings. I said what I said 🍕', 'Calories don\'t count if you don\'t track them. Wait— 😂', 'Mukbang budget unlocked 🍜']);
    return pick(['Tummy: 1, Wallet: 0 🍟', 'Snack acquired. Mission complete 🫡', 'Food is not an expense, it\'s an investment in happiness 🧠']);
  }
  if (cat === 'Shopping') return pick(['POV: You opened Amazon "just to look" 👀', 'Cart: 0 → Cart: 47 items. How?? 🛒', '"I deserve this" — you, every time 💅', 'Shopaholic? No. Retail researcher 🧐']);
  if (cat === 'Entertainment') return pick(['Touch grass? Nah, touch Netflix 📺', 'Entertainment is self-care. I will not elaborate 🎬', 'Subscription #47 added ✅']);
  if (high) return pick(['Money printer go brrr... in reverse 💸', 'Wallet: *chuckles* I\'m in danger 😅', 'Bank notification: 👁️👄👁️']);
  return pick(['Expense: tracked. Serotonin: received 🧠', 'Another day, another expense 📊', 'Adulting speedrun any% 🏃']);
}

// ===== DYNAMIC GREETINGS =====
function getSmartGreeting() {
  const h = new Date().getHours();
  const day = new Date().getDay();
  const name = getUser()?.displayName || 'Guest';
  const mode = getPersonality();
  const metrics = getFinancialMetrics();

  let timeGreet = '';
  if (h < 6) {
    timeGreet = pick(['Up this early? Respect 🌅', 'Night owl or early bird? 🦉', 'Midnight finance check? Dedicated 💪']);
  } else if (h < 12) {
    timeGreet = pick(['Rise and grind… financially 💸', 'Morning! Let\'s make smart money moves ☀️', 'New day, new budget energy 🔥']);
  } else if (h < 17) {
    timeGreet = pick(['Afternoon check-in 📊', 'Midday money review 💰', 'How\'s the spending going? 👀']);
  } else if (h < 21) {
    timeGreet = pick(['Evening vibes 🌆', 'Wrapping up the day\'s finances 📋', 'End-of-day money check ✨']);
  } else {
    timeGreet = pick(['Late-night spending hits different 🌚', 'Night mode: activated 🌙', 'Careful with those midnight purchases 👀']);
  }

  if (day === 0 || day === 6) {
    timeGreet = pick(['Weekend detected. Wallet nervous 😰', 'Weekend vibes! Budget: *sweating* 💦', 'Saturday/Sunday = danger zone for wallets 🚨', timeGreet]);
  }

  // Add financial context
  let context = '';
  if (metrics.isOverspendingToday) context = ' • ⚠️ Over daily limit today';
  else if (metrics.budget > 0 && metrics.budgetUtilization > 90) context = ' • 🚨 Budget almost gone!';
  else if (metrics.savingsRate >= 20) context = ' • 💰 Great savings streak!';

  return `${timeGreet}${context}`;
}

// ===== HEALTH SCORE LABELS =====
function getHealthLabel(score) {
  const mode = getPersonality();
  if (mode === 'savage') {
    if (score >= 90) return 'Finance Guru 🧠';
    if (score >= 71) return 'Budget Boss 👑';
    if (score >= 51) return 'Trying Your Best 😭';
    if (score >= 31) return 'Needs CPR 🏥';
    return 'Wallet on Life Support 💀';
  }
  if (mode === 'motivational') {
    if (score >= 90) return 'Financial Champion 🏆';
    if (score >= 71) return 'Strong & Growing 🌱';
    if (score >= 51) return 'Building Momentum 🚀';
    if (score >= 31) return 'Room to Grow 🌟';
    return 'Every Journey Starts Here 💫';
  }
  if (mode === 'supportive') {
    if (score >= 90) return 'Amazing Progress 💜';
    if (score >= 71) return 'Doing Wonderful 🌈';
    if (score >= 51) return 'You\'re Getting There 🫶';
    if (score >= 31) return 'One Step at a Time 🌸';
    return 'It\'s Okay, We\'ll Get There 💙';
  }
  // memelord
  if (score >= 90) return 'Sigma Finance Grindset 🗿';
  if (score >= 71) return 'Financially Literate Arc 📈';
  if (score >= 51) return 'Mid but Improving 😂';
  if (score >= 31) return 'Broke Era 💀';
  return 'Down Bad Financially 🤡';
}

// ===== CELEBRATION MESSAGES =====
function getCelebrationMessage(type) {
  const mode = getPersonality();
  const messages = {
    challenge_complete: {
      savage: ['Challenge destroyed 💀🔥', 'Too easy for you 😤', 'Built different fr 🏆'],
      motivational: ['Challenge complete! You\'re unstoppable 🚀', 'Another win in the books! 🌟', 'Discipline pays off! 💪'],
      supportive: ['You did it! So proud of you 🫶', 'Amazing work! 💜', 'One more step forward 🌈'],
      memelord: ['Achievement unlocked: Not Broke 🎮', 'W moment detected 🏆', 'Speedrun: financial responsibility 🏃']
    },
    savings_goal: {
      savage: ['WHO IS THIS RESPONSIBLE HUMAN?? 👏', 'Savings goal hit. Flex on them 💪', 'Your future self just high-fived you 🙌'],
      motivational: ['SAVINGS GOAL ACHIEVED! 🎉🎉🎉', 'Your discipline is inspiring! 🌟', 'This is what success looks like! 🏆'],
      supportive: ['You reached your goal! So proud! 🥹💜', 'All that effort paid off! 🌸', 'You deserve to celebrate! 🎉'],
      memelord: ['Savings goal: ✅ Broke: ❌ 🗿', 'POV: You actually saved money 😱', 'Impossible challenge completed 🎮']
    },
    streak: {
      savage: ['Streak on fire! Don\'t mess it up 🔥', 'Consistency king/queen 👑', 'Can\'t stop won\'t stop 💪'],
      motivational: ['Streak growing! You\'re building something great 🔥', 'Consistency is your superpower! ⚡', 'Keep this energy going! 🚀'],
      supportive: ['Look at that streak! You\'re amazing 🌟', 'Day by day, you\'re getting stronger 💜', 'So consistent! Love to see it 🫶'],
      memelord: ['Streak: exists. You: can\'t be stopped 🗿', 'Duolingo owl energy but for money 🦉', 'Streak so long it needs its own zip code 📍']
    },
    under_budget: {
      savage: ['Under budget? Financial discipline unlocked 👑', 'Budget survived another day 😮‍💨', 'Wallet breathing a sigh of relief 💨'],
      motivational: ['Under budget! That\'s the way! 🎯', 'Smart spending = smart living 🧠', 'You\'re proving it can be done! 💪'],
      supportive: ['Stayed under budget! You\'re doing great 💜', 'Balance achieved 🌈', 'Proud of your self-control 🫶'],
      memelord: ['Budget: "I lived bitch" 💅', 'Spending: controlled. Vibes: immaculate 🗿', 'Plot twist: you DIDN\'T overspend 😱']
    }
  };

  const typeMessages = messages[type] || messages.challenge_complete;
  const modeMessages = typeMessages[mode] || typeMessages.savage;
  return pick(modeMessages);
}

// ===== BUDGET STATUS REACTIONS =====
function getBudgetReaction() {
  const metrics = getFinancialMetrics();
  const mode = getPersonality();
  if (metrics.budget <= 0) return '';

  const pct = metrics.budgetUtilization;
  if (pct >= 100) {
    const r = { savage: 'Budget has left the chat 💀', motivational: 'Time to reset and refocus 💪', supportive: 'It\'s okay, tomorrow is a new day 💜', memelord: 'Budget: "I don\'t even know who you are" 🤡' };
    return r[mode] || r.savage;
  }
  if (pct >= 90) {
    const r = { savage: 'Budget fighting for its life rn 💀', motivational: 'Final stretch! Stay strong 🎯', supportive: 'Almost there, be mindful 🫂', memelord: 'Budget HP: ████░░░░░░ 15% 🎮' };
    return r[mode] || r.savage;
  }
  if (pct >= 70) {
    const r = { savage: 'Budget getting nervous 😰', motivational: 'Good awareness! Adjust if needed 📊', supportive: 'You\'re tracking well, stay aware 💜', memelord: 'Budget: *chuckles* I\'m in danger 😅' };
    return r[mode] || r.savage;
  }
  if (pct <= 30) {
    const r = { savage: 'Budget barely touched. Respect 👑', motivational: 'Excellent discipline! 🌟', supportive: 'Wonderful self-control! 🌈', memelord: 'Budget: "Is anyone even here?" 👀' };
    return r[mode] || r.savage;
  }
  return '';
}

// ===== UTILITY =====
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// ===== CONFETTI CELEBRATION =====
function showCelebration(message) {
  // Create overlay
  const overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.7);backdrop-filter:blur(5px);animation:fadeIn .3s ease';
  overlay.innerHTML = `
    <div style="text-align:center;animation:scaleIn .4s ease;padding:2rem;">
      <div style="font-size:4rem;margin-bottom:1rem;">🎉</div>
      <p style="font-size:1.5rem;font-weight:700;color:#f1f5f9;margin-bottom:0.5rem;">${message}</p>
      <p style="color:#94a3b8;font-size:0.9rem;">Tap anywhere to close</p>
    </div>
  `;
  overlay.addEventListener('click', () => overlay.remove());
  document.body.appendChild(overlay);

  // Auto-remove after 3s
  setTimeout(() => { if (overlay.parentNode) overlay.remove(); }, 3000);

  // Confetti particles
  for (let i = 0; i < 50; i++) {
    const particle = document.createElement('div');
    const colors = ['#8b5cf6','#ec4899','#06b6d4','#10b981','#f59e0b','#ef4444'];
    particle.style.cssText = `position:fixed;width:10px;height:10px;background:${colors[i%6]};border-radius:50%;top:-10px;left:${Math.random()*100}%;z-index:10000;pointer-events:none;animation:confettiFall ${1.5+Math.random()*2}s ease-out forwards;animation-delay:${Math.random()*0.5}s`;
    document.body.appendChild(particle);
    setTimeout(() => particle.remove(), 4000);
  }

  // Add confetti animation if not exists
  if (!document.getElementById('confettiStyle')) {
    const style = document.createElement('style');
    style.id = 'confettiStyle';
    style.textContent = `
      @keyframes confettiFall { 0%{transform:translateY(0) rotate(0deg);opacity:1} 100%{transform:translateY(100vh) rotate(720deg);opacity:0} }
      @keyframes scaleIn { from{transform:scale(0.5);opacity:0} to{transform:scale(1);opacity:1} }
      @keyframes fadeIn { from{opacity:0} to{opacity:1} }
    `;
    document.head.appendChild(style);
  }
}
