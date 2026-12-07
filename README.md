# MindBudget AI: Behavioral Finance Platform

**Track your money. Understand your emotions.**

MindBudget AI is a personal finance web app that connects spending with mood. Beyond tracking expenses, it shows *why* you spend: how your emotions influence your choices, and what that means for your budget. It is an installable, offline-capable PWA, designed and built independently.

**[Live demo](https://mindbudgetai-93393.web.app)** (sign up, or continue as a guest)

![Dashboard](screenshots/dashboard.png)

## Features
**Tracking and planning**
- Email/password sign-in with Firebase Authentication, plus guest mode
- Add, edit and delete expenses with category, mood and notes; automatic category suggestion; voice input (Web Speech API)
- Income, monthly budget and savings goal, with overspending alerts

**Insights engine (rule-based, runs in the browser; no external AI API)**
- **Financial health score** from a weighted formula (budget discipline, savings rate, tracking consistency, category diversity, emotional control)
- **Mood vs. spending analysis** to see which emotions drive spending
- **Spending personality** (9 types, e.g. "Silent Saver", "Retail Therapist")
- **Month-end prediction** using a linear projection of spending so far
- **"Can I afford this?"** checker with a risk score

**Engagement and reports**
- Gamification: XP, levels, achievements, daily challenges and streaks
- Chart.js dashboards and analytics
- Export reports to PDF, Excel and CSV
- PWA: installable and usable offline (service worker + localStorage cache)

## Screenshots
| Budget | Expenses |
|---|---|
| ![Budget](screenshots/budget.png) | ![Expenses](screenshots/expenses.png) |

| Challenges | Reports |
|---|---|
| ![Challenges](screenshots/challenges.png) | ![Reports](screenshots/reports.png) |

| Profile | Settings |
|---|---|
| ![Profile](screenshots/profile.png) | ![Settings](screenshots/settings.png) |

## Tech Stack
HTML5, CSS3, JavaScript (ES6+), Firebase Authentication, Cloud Firestore, Firebase Hosting, Chart.js, html2pdf.js, SheetJS (XLSX), Web Speech API, Service Worker

## Architecture
```mermaid
flowchart TD
    UI[UI: 11 HTML pages + CSS] --> Logic[App logic in JavaScript<br/>budget, insights, gamification]
    Logic --> Auth[Firebase Authentication]
    Logic --> DB[(Cloud Firestore<br/>per-user security rules)]
    Logic --> Cache[(localStorage<br/>offline cache)]
    SW[Service Worker] --> Cache
```

## How the insights work
- **Health score:** a weighted sum of five components, each scored from your own data and combined into a score out of 100.
- **Month-end prediction:** `spent so far / days elapsed x days in month`, compared with your budget.
- **Spending personality:** assigned by rules from your spending and mood data.

Full details are in [`docs/PROJECT_DETAILS.md`](docs/PROJECT_DETAILS.md).

## Security
Firestore rules (`firestore.rules`) allow each signed-in user to read and write only their own data. The Firebase web config in `js/firebase.js` is a public client identifier, not a secret; access is controlled by those rules.

## Run Locally
```bash
git clone https://github.com/Mamta0304/MindBudget-AI-portfolio.git
cd MindBudget-AI-portfolio
npx serve -l 5500
```
Open http://localhost:5500. Create your own Firebase project and put its config in `js/firebase.js` to use your own backend.

## Testing
Manual test cases are listed in [`docs/TESTING.md`](docs/TESTING.md).

## Future Improvements
- Connect an LLM API for conversational financial coaching
- Bank/UPI statement import
- Native mobile app

## Author
**Mamatha R**, CSE student (2027), GSSS Institute of Engineering and Technology for Women, Mysuru
[LinkedIn](https://www.linkedin.com/in/mamatha-r-4797422a2) | mamatha0316@gmail.com

Licensed under the MIT License.
