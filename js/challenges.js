// ========================================
// CHALLENGES PAGE - Gamification
// ========================================

document.addEventListener('DOMContentLoaded', () => {
  loadChallengesData();
});

window.addEventListener('dataSync', loadChallengesData);
window.addEventListener('expenseAdded', loadChallengesData);

function loadChallengesData() {
  renderBadges();
  renderStreak();
  renderDailyChallenges();
  renderXP();
}

function renderBadges() {
  const container = document.getElementById('badgesGrid');
  if (!container) return;

  const achievements = getAchievements();

  container.innerHTML = achievements.map(badge => `
    <div class="badge-card ${badge.unlocked ? 'unlocked' : 'locked'}">
      <div class="badge-emoji">${badge.emoji}</div>
      <div class="badge-label">${badge.label}</div>
      <div class="badge-desc">${badge.desc}</div>
      <div class="badge-status ${badge.unlocked ? 'done' : 'pending'}">
        ${badge.unlocked ? '✓ Unlocked' : '🔒 Locked'}
      </div>
    </div>
  `).join('');
}

function renderStreak() {
  const streak = getSavingStreak();
  const streakEl = document.getElementById('streakCount');
  if (streakEl) {
    animateCounter(streakEl, streak);
  }
}

function renderXP() {
  // Use the real XP system from firestoreService.js (getXPData + getLevel)
  const xpData = getXPData();
  const levelInfo = getLevel();

  const xpDisplay = document.getElementById('xpDisplay');
  const levelDisplay = document.getElementById('levelDisplay');
  const levelProgress = document.getElementById('levelProgress');

  if (xpDisplay) animateCounter(xpDisplay, xpData.totalXP);
  if (levelDisplay) levelDisplay.textContent = `Level ${levelInfo.level} — ${levelInfo.title}`;
  if (levelProgress) {
    const xpNeeded = levelInfo.nextXP - xpData.totalXP;
    if (xpNeeded < 999999) {
      levelProgress.textContent = `${xpData.totalXP} XP · ${xpNeeded} XP to next level`;
    } else {
      levelProgress.textContent = `${xpData.totalXP} XP · Max level reached 🏆`;
    }
  }
}

function renderDailyChallenges() {
  const container = document.getElementById('challengesList');
  if (!container) return;

  // Use the real budget-aware challenges from firestoreService.js
  const challenges = getDailyChallenges();

  if (challenges.length === 0) {
    container.innerHTML = '<p style="color:#64748b;text-align:center;padding:1rem;">Set a budget to unlock daily challenges 🎯</p>';
    return;
  }

  container.innerHTML = challenges.map(challenge => `
    <div class="challenge-item ${challenge.completed ? 'completed' : ''}">
      <div class="challenge-icon">${challenge.icon}</div>
      <div class="challenge-info">
        <h4>${escHtml(challenge.title)}</h4>
        <p>${escHtml(challenge.description)}</p>
      </div>
      <div class="challenge-xp${challenge.completed ? ' done' : ''}">
        ${challenge.completed ? '✅' : '+' + challenge.xp + ' XP'}
      </div>
    </div>
  `).join('');
}
