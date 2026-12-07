# MindBudget AI - Test Cases

## Run: `npx -y serve -l 5500` → http://localhost:5500

---

## TEST 1: Splash Screen
- Open http://localhost:5500
- See animated logo + loading bar (3 sec)
- Redirects to login or dashboard

## TEST 2: Guest Login
- http://localhost:5500/login.html → Click "Continue as Guest"
- Lands on dashboard

## TEST 3: Sign Up
- http://localhost:5500/signup.html
- Name: `Rahul`, Email: `rahul@test.com`, Pass: `Test123`
- Redirects to dashboard

## TEST 4: Login
- Email + password → Redirects to dashboard

## TEST 5: Set Financial Plan (Persistent)
- http://localhost:5500/budget.html
- Income: `25000`, Budget: `10000`, Goal: `5000` → Save
- Cards appear showing saved values
- Refresh → values persist
- Click Edit → modify → Save again

## TEST 6: Add Expense + Gen-Z Reaction
- http://localhost:5500/expenses.html → Click "+"
- Title: `Pizza`, Amount: `500`, Category: `Food`, Mood: `Happy`
- Save → Big popup: 🍕 ₹500 + funny reaction
- Popup auto-closes in 3 sec

## TEST 7: Smart Category Detection
- Open add expense → Type "Netflix"
- Category auto-selects "Entertainment"
- Type "Uber" → auto-selects "Travel"

## TEST 8: Description Display
- Add expense with notes: "stressed out today"
- Expense card shows: `"stressed out today"` in italic
- Dashboard recent shows description
- Reports page shows description (not "-")
- PDF/Excel/CSV exports include description

## TEST 9: Bulk Add (10 expenses)
| Title | Amount | Category | Mood | Notes |
|-------|--------|----------|------|-------|
| Pizza | 500 | Food | Happy | friday treat |
| Uber | 180 | Travel | Neutral | office commute |
| Netflix | 499 | Entertainment | Excited | monthly sub |
| Groceries | 1200 | Shopping | Stressed | weekly stock |
| Electricity | 2500 | Bills | Neutral | monthly bill |
| Gym | 800 | Health | Happy | membership |
| Udemy | 1500 | Education | Excited | new course |
| Movie | 350 | Entertainment | Happy | with friends |
| Stress Shop | 3000 | Shopping | Stressed | retail therapy |
| Snack | 45 | Food | Sad | vending machine |

## TEST 10: Budget Overspending (No Caps)
- Set Budget: ₹8000 (with ₹10,574 spent)
- Shows **132%** (not capped at 100)
- Shows "Overspent by ₹2,574" in red
- Daily limit: ₹0
- Red warning card visible

## TEST 11: Real Savings
- Income ₹25000, Spent ₹10574 → Savings: ₹14,426 (58%)
- Label: "Excellent! Saving 58%"
- Set Income ₹8000 → Savings: -₹2,574 (red, negative)

## TEST 12: Zero State
- Clear all data → Visit budget page
- Shows form (not cards), 0%, no warnings
- No fake percentages or scores

## TEST 13: Dashboard
- Stats cards: today/week/month/budget left
- Charts: category + mood + weekly (with safe limit line)
- AI Insights: 4-6 real insights
- Recent expenses with descriptions
- Health score with personality label
- Emergency alerts (if overspent)
- Spending heatmap (90 days)
- AI Coach (ask questions)
- Spending personality card
- "Can I Afford?" checker
- Today's timeline
- Mood insights

## TEST 14: AI Financial Coach
- Dashboard → Type "Can I afford shopping today?" → Click Ask
- Gets real answer based on budget/spending
- Try: "Where am I overspending?" → Shows top category
- Try: "How can I save more?" → Calculates daily limit

## TEST 15: "Can I Afford This?" Checker
- Enter ₹500 → "Safe purchase detected 👑" (if within limit)
- Enter ₹50000 → "Wallet says NO bestie 💀" (if over budget)
- Shows: score, remaining after, daily impact, savings impact

## TEST 16: Spending Personality
- Dashboard shows personality card
- Types: Silent Saver 👑, Retail Therapist 🛒, Chaos Consumer 😭, etc.
- Based on real spending patterns
- Shows improvement tips

## TEST 17: Spending Heatmap
- Dashboard → 90-day calendar grid
- Darker = more spending
- Hover shows date + amount

## TEST 18: Daily Check-In Popup
- If no expenses today + evening (7PM+):
- Popup appears bottom-right with Gen-Z message
- Shows streak count
- "Track Now" → goes to expenses
- "Later" → dismisses
- Only shows once per day

## TEST 19: Smart Reminders (Context-Aware)
- Streak at risk: "7-day streak on the line. Don't fumble now ��"
- Overspent: "Budget already exceeded. Log the damage 💀"
- No expenses evening: "Your wallet requested today's lore 👀"
- Messages never repeat (rotates 60+ messages)

## TEST 20: Personality Modes
- Settings → AI Personality → Change mode
- Add expense → reaction changes tone
- Dashboard greeting changes
- Check-in messages change
- Health labels change

| Mode | Example |
|------|---------|
| Savage 💀 | "Your wallet unfollowed you 💀" |
| Motivational 🌟 | "Every rupee tracked is progress 👑" |
| Supportive 🫂 | "Be gentle with yourself today 💜" |
| Meme Lord 😂 | "POV: You opened Amazon 'just to look' 👀" |

## TEST 21: Challenges & XP
- http://localhost:5500/challenges.html
- Level + XP display
- Tracking streak + under-budget streak
- 12 badges (locked/unlocked)
- 5 daily challenges (dynamic, based on spending)
- XP: +10 expense, +20 budget, +30 under limit

## TEST 22: Streak Celebrations
- Track 7 days → Confetti + "ONE WEEK STREAK!" + 30 XP
- Track 14 days → "TWO WEEKS!" + 50 XP
- Track 30 days → "THIRTY DAYS! Legend 👑" + 100 XP

## TEST 23: Financial Health Score (5 Factors)
- Budget Discipline (30pts): under budget = high
- Savings Rate (25pts): 20%+ = high
- Tracking Consistency (20pts): 7+ day streak = high
- Spending Diversity (10pts): 5+ categories = max
- Emotional Control (15pts): low stress spending = max
- Score 0-100 with labels: Excellent/Healthy/Stable/Needs Work/Critical

## TEST 24: Emergency Alerts
- Overspend >150% → Red pulsing "Financial emergency!" card
- Negative savings → "Spending exceeds income" alert
- Today > 3x average → "Spending spike!" alert
- Stress > 40% → Emotional spending alert

## TEST 25: Export PDF
- http://localhost:5500/reports.html → Export PDF
- Downloads formatted report with descriptions

## TEST 26: Export Excel
- Export Excel → .xlsx with Expenses + Summary sheets
- Description column shows actual notes

## TEST 27: Export CSV
- Export CSV → .csv with Description column populated

## TEST 28: Profile
- http://localhost:5500/profile.html
- Avatar, name, email, join date
- Stats: total, spent, avg, top category, mood, streak
- Health score circle with color
- Spending summary with level + XP

## TEST 29: Theme Toggle
- Settings → Dark Mode OFF → light theme
- Persists across pages and refresh

## TEST 30: Logout + Auth Protection
- Logout → login page
- Try dashboard.html directly → redirects to login

## TEST 31: Mobile Responsive
- DevTools → phone view
- Sidebar hidden, hamburger works
- Cards stack, charts resize

## TEST 32: Scrolling
- All pages scroll when content overflows
- Sidebar fixed, FAB fixed

## TEST 33: Search Expenses
- Search "stress" → finds expenses with "stress" in title OR notes
- Search "food" → finds food category expenses

## TEST 34: Edit/Delete Expense
- Edit: pencil icon → modal pre-fills → save updates
- Delete: trash icon → confirm → removed from list + Firestore

## TEST 35: Voice Input (Chrome/Edge)
- Add expense → 🎤 Voice Input → "Spent 500 on food"
- Auto-fills amount + category + title

## TEST 36: PWA Install
- Chrome address bar shows install icon
- Click → installs as standalone app
- Works offline after first load

## TEST 37: Mood Insights
- Dashboard → "Emotional Spending Insights" card
- Shows: "You spend X% more while stressed"
- Shows: "Weekend moods cause higher spending"

## TEST 38: Daily Timeline
- Dashboard → "Today's Activity" section
- Shows chronological list of today's expenses
- Includes milestones and alerts

## TEST 39: Budget Plan Persistence
- Set plan → refresh → values still shown as cards
- Logout → login → plan persists (Firestore)
- Edit → cancel → original restored

## TEST 40: Notifications
- Allow browser notifications when prompted
- Evening (no expenses) → push notification
- Budget 90%+ → warning notification
- Respects notification toggle in settings

---

## Firestore Security Rules
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      match /expenses/{expenseId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
      match /diary/{date} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}
```

---

## Checklist

| # | Test | Pass |
|---|------|------|
| 1 | Splash screen | ⬜ |
| 2 | Guest login | ⬜ |
| 3 | Sign up | ⬜ |
| 4 | Login | ⬜ |
| 5 | Persistent financial plan | ⬜ |
| 6 | Expense + Gen-Z reaction | ⬜ |
| 7 | Smart category detection | ⬜ |
| 8 | Description display everywhere | ⬜ |
| 9 | Bulk add 10 expenses | ⬜ |
| 10 | Overspending (no cap) | ⬜ |
| 11 | Real savings (+ negative) | ⬜ |
| 12 | Zero state handling | ⬜ |
| 13 | Dashboard (all sections) | ⬜ |
| 14 | AI Coach | ⬜ |
| 15 | Affordability checker | ⬜ |
| 16 | Spending personality | ⬜ |
| 17 | Spending heatmap | ⬜ |
| 18 | Daily check-in popup | ⬜ |
| 19 | Smart reminders (context) | ⬜ |
| 20 | Personality modes | ⬜ |
| 21 | Challenges & XP | ⬜ |
| 22 | Streak celebrations | ⬜ |
| 23 | Health score (5 factors) | ⬜ |
| 24 | Emergency alerts | ⬜ |
| 25 | Export PDF | ⬜ |
| 26 | Export Excel | ⬜ |
| 27 | Export CSV | ⬜ |
| 28 | Profile | ⬜ |
| 29 | Theme toggle | ⬜ |
| 30 | Logout + auth | ⬜ |
| 31 | Mobile responsive | ⬜ |
| 32 | Scrolling | ⬜ |
| 33 | Search (title + notes) | ⬜ |
| 34 | Edit/Delete expense | ⬜ |
| 35 | Voice input | ⬜ |
| 36 | PWA install | ⬜ |
| 37 | Mood insights | ⬜ |
| 38 | Daily timeline | ⬜ |
| 39 | Budget persistence | ⬜ |
| 40 | Notifications | ⬜ |
