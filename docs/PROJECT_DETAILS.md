# 💰 MindBudget AI — Complete Project Documentation

## Project Overview

**Name:** MindBudget AI
**Type:** AI-Powered Behavioral Finance Web Application
**Target Users:** Gen-Z (18-30 year olds)
**Live URL:** https://mindbudgetai-93393.web.app
**Local URL:** http://localhost:5500/index.html
**Firebase Project:** mindbudgetai-93393

---

## Technology Stack

### Frontend
- HTML5 — Page structure, 11 pages total, semantic markup
- CSS3 — Glassmorphism (backdrop-filter:blur), neon gradients, keyframe animations, CSS Grid/Flexbox responsive layout
- JavaScript ES6+ — async/await, template literals, destructuring, arrow functions, CustomEvents for cross-page communication
- Google Fonts (Poppins) — Weights 300-800, loaded via CDN link tag
- Font Awesome 6.4.0 — 50+ icons used for sidebar, buttons, cards, categories

### Backend & Database
- Firebase Authentication 9.22.0 (compat SDK) — `createUserWithEmailAndPassword()`, `signInWithEmailAndPassword()`, `signOut()`, `sendPasswordResetEmail()`. Loaded via CDN script tag, no npm install
- Cloud Firestore 9.22.0 (compat SDK) — `collection().doc().set()`, `.get()`, `.add()`, `.update()`, `.delete()`, `.onSnapshot()` for real-time listeners. NoSQL document database
- Firebase Hosting — Static file hosting with CDN, HTTPS, custom domain support. Deployed via `firebase deploy`
- localStorage (Web Storage API) — Used as primary cache for instant offline access. Syncs to Firestore when online. Keys: user, expenses, financialPlan, settings, xpData, etc.

### Libraries (CDN, zero install needed)
- Chart.js 4.4.0 — Bar, pie, line, doughnut charts
- html2pdf.js 0.10.1 — PDF export
- XLSX.js 0.18.5 — Excel export
- Web Speech API — Voice input
- Web Audio API — Sound effects

### AI/Intelligence Layer (No external API — all custom JavaScript)
| AI Feature | File | Function | How It Works |
|-----------|------|----------|--------------|
| AI Insights | `js/firestoreService.js` | `generateInsights()` | Analyzes budget %, mood ratios, weekend patterns, projections using if-else logic on real Firestore data |
| AI Financial Coach | `js/premium.js` | `AICoach.getAdvice()` | Keyword-matches user questions ("afford", "save", "overspend") then runs calculations against live metrics |
| Gen-Z Reactions | `js/personality.js` | `getExpenseReaction()` | Selects from 100+ pre-written messages based on category + amount + mood + budget status + personality mode |
| Spending Personality | `js/advanced.js` | `PersonalityEngine.calculate()` | Calculates ratios (stress%, shopping%, savings rate, weekend%) → maps to 9 personality types |
| Affordability Checker | `js/advanced.js` | `AffordabilityChecker.check()` | Compares input amount vs remaining budget, daily safe limit, savings goal → returns risk score 0-100 |
| Spending Predictions | `js/ecosystem.js` | `SpendingPredictor.predict()` | Linear projection: (totalSpent / daysElapsed) × daysInMonth. Detects category velocity + weekend risk |
| Mood vs Spending | `js/advanced.js` | `MoodEngine.analyze()` | Groups expenses by mood → calculates avg spend per mood → finds highest/lowest → detects night stress patterns |
| Health Score | `js/firestoreService.js` | `getFinancialHealthScore()` | Weighted formula: Budget Discipline(30%) + Savings Rate(25%) + Tracking(20%) + Diversity(10%) + Emotional Control(15%) |
| Smart Category Detection | `js/premium.js` | `CategoryDetector.detect()` | Dictionary of 100+ keywords mapped to 7 categories. Matches longest keyword in user input |
| Daily Reminders | `js/checkin.js` | `DailyCheckIn.generateMessage()` | Checks context (streak, budget status, time of day, mood) → picks from 60+ non-repeating message pools |
| Subscription Detection | `js/ecosystem.js` | `SubscriptionDetector.detect()` | Groups expenses by title → checks amount consistency (±15%) → checks date intervals (25-35 days = monthly) |
| Monthly Wrapped | `js/ecosystem.js` | `MonthlyStory.generate()` | Aggregates monthly data: top category, biggest purchase, stress count, personality → generates slide content |
| Emergency Alerts | `js/premium.js` | `EmergencyAlerts.check()` | Triggers if: budget >150%, negative savings, today >3x average, stress ratio >40% |
| Dynamic Challenges | `js/firestoreService.js` | `getDailyChallenges()` | Generates 5 challenges from: daily safe limit, yesterday's spend, tracking status, mood, savings target |

**Summary:** All "AI" is rule-based JavaScript logic — no machine learning, no API calls, no costs. Runs entirely client-side using real user data from localStorage/Firestore.

---

## Installation & Setup

### Run Locally
```
cd C:\Users\mamat\OneDrive\mindbudget
npx -y http-server -p 5500 -c-1 --cors
```
Or double-click START_SERVER.bat
Open: http://localhost:5500/index.html

### Deploy
```
firebase login
firebase deploy --only hosting
```

### Firebase Console (one-time)
1. Enable Auth: Email/Password
2. Create Firestore: Production mode
3. Set security rules (users access own data only)

---

## All Features (Detailed)

### Authentication (js/auth.js + js/firebase.js)
| Feature | How It Works |
|---------|-------------|
| Email/Password Signup | Firebase `createUserWithEmailAndPassword()` → creates user doc in Firestore → stores session in localStorage → redirects to dashboard |
| Email/Password Login | Firebase `signInWithEmailAndPassword()` → loads user data from Firestore → caches in localStorage |
| Guest Mode | Creates local user object with uid `guest_[timestamp]` → stores in localStorage → no Firestore sync |
| Auth Guard | `requireAuth()` runs on every page load → checks localStorage for user → redirects to login.html if missing |
| Password Strength | Real-time check: length, uppercase, lowercase, numbers, symbols → shows weak/medium/strong bar |
| Session Persistence | User object in localStorage survives refresh. Firebase `onAuthStateChanged()` restores session |

### Expense System (js/expenses.js + js/firestoreService.js)
| Feature | How It Works |
|---------|-------------|
| Add Expense | Modal form → validates fields → creates object with id/timestamp → saves to localStorage array → async saves to Firestore subcollection → dispatches `expenseAdded` CustomEvent → shows Gen-Z popup |
| Edit Expense | Click pencil → modal pre-fills from existing data → on save calls `updateExpense()` → updates localStorage + Firestore → dispatches `expenseUpdated` |
| Delete Expense | Click trash → `confirm()` dialog → removes from localStorage array → deletes Firestore document → dispatches `expenseDeleted` |
| Voice Input | `window.SpeechRecognition` → listens → extracts number with regex `/(\d+)/` → matches category keywords → fills form fields |
| Auto Category | `CategoryDetector.detect()` → 100+ keyword dictionary → fires on title `input` event → sets category dropdown if empty |
| Search | Filters expense array where title OR notes OR category includes search string (case-insensitive) |
| Period Filter | Compares expense date against today/week-ago/month-start using `Date` objects |
| Reaction Popup | `getExpenseReaction()` picks message → creates fixed overlay div → emoji + amount + message → auto-removes after 3 seconds |

### Budget Engine (js/firestoreService.js → getFinancialMetrics())
| Calculation | Formula | Behavior |
|------------|---------|----------|
| Remaining Budget | `budget - monthSpent` | CAN BE NEGATIVE (shows "Overspent by ₹X") |
| Budget Utilization | `(monthSpent / budget) × 100` | NOT CAPPED at 100% (shows 120%, 200%, etc.) |
| Daily Safe Limit | `remainingBudget / daysLeftInMonth` | Returns 0 if overspent |
| Actual Savings | `income - monthSpent` | CAN BE NEGATIVE |
| Savings Rate | `(savings / income) × 100` | Negative if overspending income |
| Projected Month-End | `(monthSpent / dayOfMonth) × daysInMonth` | Linear extrapolation |
| Risk Level | Utilization <70%=safe, 70-90%=medium, 90-100%=high, >100%=critical | |

### Persistent Budget Plan (js/budget.js)
| Feature | How It Works |
|---------|-------------|
| Save Plan | Stores {income, monthlyBudget, savingsGoal} in localStorage key `financialPlan` + syncs to Firestore user document |
| Auto-Load | On page load, reads `financialPlan` from localStorage → shows cards if values exist, shows form if empty |
| Edit Mode | Click "Edit" → hides cards → shows form pre-filled → "Cancel" reverts, "Save" updates |
| Zero State | If no plan set → shows form, 0% progress, no warnings, "Set income & budget" prompts |

### Charts (js/analytics.js + js/dashboard.js)
| Chart | Type | Data Source |
|-------|------|-------------|
| Category Breakdown | Bar/Doughnut | `getCategoryTotals()` — groups monthly expenses by category |
| Mood Distribution | Pie | `getMoodTotals()` — groups monthly expenses by mood |
| Weekly Trend | Line | `getWeeklyData()` — sums expenses per day for last 7 days |
| Monthly Overview | Bar | `getMonthlyData()` — sums expenses per month for last 6 months |

### Gamification (js/firestoreService.js + js/challenges.js)
| Feature | How It Works |
|---------|-------------|
| XP System | `awardXP(amount, reason)` → adds to `xpData.totalXP` in localStorage → prevents same-day duplicates (except expenses) |
| Levels | `getLevel()` → maps totalXP to level 1-10 with titles (Starter → Finance Master) |
| Achievements | `getAchievements()` → 12 badges, each with boolean `unlocked` condition checked against real data |
| Daily Challenges | `getDailyChallenges()` → generates 5 challenges from: daily limit, yesterday comparison, tracking, mood, savings |
| Tracking Streak | `getTrackingStreak()` → counts consecutive days (backward from today) that have at least 1 expense |
| Budget Streak | `getUnderBudgetStreak()` → counts consecutive days where spending ≤ dailyBudget (budget/30) |

### Daily Check-In (js/checkin.js)
| Feature | How It Works |
|---------|-------------|
| Timing | `setInterval(30min)` checks: evening (7-9 PM) + night (10 PM+) + afternoon (if streak ≥3) |
| Context Detection | Checks: streak at risk? overspent? budget warning? no expenses today? → picks appropriate message pool |
| Non-Repetition | Tracks last 10 messages in `reminderHistory` localStorage → filters them out before picking |
| Popup | Creates DOM element with slide-up animation → "Track Now" button → auto-dismisses 15 seconds |
| Notifications | Uses `Notification` API → checks permission → sends with `tag` to prevent duplicates |
| Streak Celebrations | Checks milestones (7/14/30) → shows confetti via `showCelebration()` → awards XP |

### Reports (js/reports.js)
| Export | How It Works |
|--------|-------------|
| PDF | Creates hidden div with formatted HTML → `html2pdf().set(options).from(element).save()` → downloads .pdf |
| Excel | `XLSX.utils.json_to_sheet()` for expenses + summary → `XLSX.writeFile()` → downloads .xlsx |
| CSV | Manually builds CSV string with headers → creates Blob → creates download link → clicks it |

### PWA (manifest.json + sw.js)
| Feature | How It Works |
|---------|-------------|
| Installable | `manifest.json` with name, icons, display:standalone → Chrome shows install prompt |
| Offline | Service Worker intercepts fetch → tries network first → falls back to cache if offline |
| Caching | On install, pre-caches all HTML/CSS/JS files listed in ASSETS array |

### Notifications (js/premium.js → NotificationEngine)
| Feature | How It Works |
|---------|-------------|
| Permission | Requests `Notification.requestPermission()` after 5-second delay |
| Budget Alerts | Checks utilization every 30 min → sends at 70%, 90%, 100%+ thresholds |
| Deduplication | Stores `notif_[type]` timestamp in localStorage → blocks same type within 1 hour |

### Spending Heatmap (js/premium.js → SpendingHeatmap)
| Feature | How It Works |
|---------|-------------|
| Grid | Loops 90 days backward → creates div per day → maps spending to 5 intensity levels (0-4) |
| Colors | level-0=transparent, level-1=25% purple, level-2=50%, level-3=75%, level-4=solid purple |
| Tooltips | HTML `title` attribute on each cell showing date + amount |

### Goals (js/ecosystem.js → GoalsEngine)
| Feature | How It Works |
|---------|-------------|
| Create | `prompt()` for title/amount/icon → stores in `financialGoals` localStorage array + Firestore |
| Progress | `getProgress()` calculates: pct = savedAmount/targetAmount, monthsNeeded = remaining/monthlySavings |
| Completion | When savedAmount ≥ targetAmount → triggers `showCelebration()` + awards 100 XP |

### Subscription Detector (js/ecosystem.js → SubscriptionDetector)
| Feature | How It Works |
|---------|-------------|
| Detection | Groups expenses by normalized title → checks if amounts within 15% → checks date gaps (25-35 days = monthly, 5-9 days = weekly) |
| Display | Shows detected subscriptions with frequency + monthly total |

### Monthly Wrapped (js/ecosystem.js → MonthlyStory)
| Feature | How It Works |
|---------|-------------|
| Generation | Aggregates monthly data: totals, top category, biggest/smallest, stress count, night count, personality |
| Slides | Array of {emoji, title, sub} objects → renders one at a time in full-screen overlay |
| Navigation | Click/tap advances to next slide → last slide closes overlay |

---

## File Structure (37 files)

### Pages (11)
- index.html — Splash screen
- login.html — Login
- signup.html — Register
- dashboard.html — Main hub
- expenses.html — Expense management
- analytics.html — Charts
- budget.html — Financial planning
- challenges.html — Gamification
- reports.html — Export
- profile.html — User stats
- settings.html — Preferences

### JavaScript (16 files, 166 KB total)
- firebase.js — Config + init
- firestoreService.js — Core engine (19.8 KB)
- personality.js — Gen-Z reactions (16 KB)
- premium.js — Notifications, heatmap, coach (13.5 KB)
- advanced.js — Mood, affordability, wrapped (14.4 KB)
- ecosystem.js — Goals, subscriptions, predictions (15.6 KB)
- checkin.js — Daily reminders + diary (16.1 KB)
- navigation.js — Sidebar, auth, toast
- auth.js — Login/signup handlers
- dashboard.js — Dashboard rendering (14.9 KB)
- expenses.js — Expense CRUD + voice
- analytics.js — Chart rendering
- budget.js — Budget calculations (10.8 KB)
- challenges.js — Badges + XP
- reports.js — PDF/Excel/CSV
- profile.js — Health score
- settings.js — Preferences

### CSS (3 files)
- style.css — Base reset
- auth.css — Login/signup styles
- dashboard.css — App layout + all components

### Other
- manifest.json — PWA config
- sw.js — Service worker
- firebase.json — Hosting config
- START_SERVER.bat — Local server launcher

---

## How the App Works

1. User opens app → Splash screen (3 sec)
2. Redirects to login (or dashboard if logged in)
3. Login with email/password or guest mode
4. Dashboard loads with real-time data
5. Add expenses → data saves to localStorage + Firestore
6. All pages auto-update via CustomEvents
7. AI generates insights from actual spending patterns
8. Challenges/XP/streaks track real behavior
9. Monthly Wrapped generates from accumulated data
10. Export anytime as PDF/Excel/CSV

---

## Design
- Dark theme with glassmorphism
- Colors: Purple #8b5cf6, Pink #ec4899, Cyan #06b6d4
- Font: Poppins (Google Fonts)
- Responsive: mobile-first
- Animations: smooth transitions, confetti, pulse

---

## Live URL
https://mindbudgetai-93393.web.app
