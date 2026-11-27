# HireFlow — Modern HR & Recruitment Management System

HireFlow is a complete, modern, professional SaaS frontend prototype connecting an internal **HR team** with independent **recruitment broker partners**.

Built entirely from scratch using clean **HTML5, CSS3, and Vanilla JavaScript (ES6+)**, with zero frontend frameworks or external database dependencies. All state is persisted across page refreshes using browser `localStorage` and managed via a centralized data access layer designed for seamless future backend integration.

---

## 🌟 Key Highlights & Roles

### 1. 🛡️ HR Admin Experience
- **Consolidated Dashboard**: 8 real-time KPI statistics cards, 4 interactive Chart.js visualizations (Status breakdown, Velocity over time, Demand per job, Broker performance), and recent applicant audit feed.
- **Candidates Roster**: Global candidate repository with multi-attribute search (name, email, phone), column sorting, pagination, experience filters, resume simulation, and full application history.
- **Requisition Management**: Post new jobs, edit salary bands/vacancies/requirements, toggle positions between open and closed, and review applicant rosters per job.
- **Application Pipeline**: Advance applications through all 9 industry-standard milestones (`Submitted` → `Under Review` → `Shortlisted` → `Interview Scheduled` → `Accepted` → `Training` → `Hired` / `Rejected` / `Withdrawn`) with custom audit notes.
- **Agency Partner Management**: Onboard new broker agencies, audit placement rates, view represented candidates, and suspend/reactivate partner access.
- **Strategic Analytics**: Visual recruitment funnel modeling stage dropoff, agency leaderboard rankings with medal tiers, monthly velocity curves, and one-click CSV report export.

### 2. 🤝 Broker Partner Experience
- **Dedicated Partner Portal**: Filtered strictly to candidates and applications represented by the logged-in broker agency.
- **Performance Scorecard**: Live placement rate, candidate acceptance percentage, and milestone progression tracking.
- **Job Requisition Discovery**: Browse active open requisitions with salary ranges and qualification criteria. Closed jobs are locked to prevent stale submissions.
- **Direct Candidate Submission**: Select candidates from agency roster, attach covering remarks for HR, and submit directly to the hiring pipeline with duplicate submission safeguards.
- **Read-Only Audit Trail**: View real-time timestamped status timelines as HR evaluates each candidate.

---

## 🔑 Demo Accounts & Credentials

Pre-loaded with 10 accounts, 8 broker partner agencies, 30 candidates, 10 job requisitions, and 45 linked applications.

| Role | Account Name | Email Address | Password | Sample Access |
|---|---|---|---|---|
| **HR Administrator** | Sarah Mitchell | `admin@hireflow.com` | `demo123` | Full system access, all brokers, jobs CRUD, status management |
| **HR Administrator** | James Wilson | `hr2@hireflow.com` | `demo123` | Secondary HR administrator account |
| **Broker Partner** | Ahmed Al-Rashid | `broker1@hireflow.com` | `demo123` | Talent Bridge Recruitment (isolated to agency data) |
| **Broker Partner** | Maria Santos | `broker2@hireflow.com` | `demo123` | Global Staffing Solutions |
| **Broker Partner** | David Chen | `broker3@hireflow.com` | `demo123` | Premier Hiring Co. |
| **Broker Partner** | Emma Thompson | `broker4@hireflow.com` | `demo123` | Elite Recruiters |
| **Broker Partner** | Omar Farouk | `broker5@hireflow.com` | `demo123` | Nexus Talent Agency |
| **Broker Partner** | Lisa Park | `broker6@hireflow.com` | `demo123` | Pacific Recruitment |
| **Broker Partner** | Robert Johnson | `broker7@hireflow.com` | `demo123` | Apex Staffing Group |
| **Broker Partner** | Fatima Al-Zahra | `broker8@hireflow.com` | `demo123` | Diamond HR Solutions |

> 💡 **Tip:** On the login page (`index.html`), click either of the **Demo Account Quick-Fill Cards** to automatically populate credentials and sign in with one click.

---

## 📁 Project Architecture & Directory Layout

```
/Hire Flow
├── index.html                  # Professional login portal with demo account quick-fill
├── README.md                   # Documentation, setup guide & integration spec
├── /assets
│   ├── /images                 # Static brand assets and graphics
│   └── /icons                  # SVG icon assets
├── /css
│   ├── style.css               # Comprehensive SaaS design system & all UI component styles
│   └── responsive.css          # Responsive media queries (Desktop, Tablet ≤1024px, Mobile ≤768px, Small ≤480px)
├── /js
│   ├── data.js                 # Initial seed dataset (10 users, 8 brokers, 30 candidates, 10 jobs, 45 apps)
│   ├── utils.js                # Shared utilities: formatting, badges, pagination, currency, debouncing
│   ├── services.js             # Centralized Data Access Layer (Future Google Apps Script swap point)
│   ├── auth.js                 # Authentication, role verification, and session management
│   ├── navigation.js           # Dynamic role-based sidebar rendering & active link states
│   ├── app.js                  # Global application lifecycle: modals, toast alerts, confirmation dialogs
│   ├── dashboard.js            # HR Dashboard controller & 4 Chart.js charts
│   ├── broker-dashboard.js     # Broker Portal controller, scorecard & candidate submission
│   ├── candidates.js           # Candidates management (search, multi-filter, sort, pagination, CRUD)
│   ├── jobs.js                 # Jobs management (cards/table toggle, HR CRUD, open/closed toggle)
│   ├── applications.js         # Applications pipeline (9 statuses, milestone audit timeline, HR updates)
│   ├── brokers.js              # HR-only broker agency management & performance dossiers
│   ├── reports.js              # Analytics reports, recruitment funnel, leaderboard, CSV export
│   └── profile.js              # Account profile editing, agency synchronization & password management
└── /pages
    ├── hr-dashboard.html       # HR Admin executive dashboard
    ├── broker-dashboard.html   # Broker partner dashboard
    ├── candidates.html         # Candidate roster & profile inspector
    ├── jobs.html               # Job vacancy listings & requisition editor
    ├── applications.html       # Candidate pipeline & status timeline auditor
    ├── brokers.html            # Broker agency directory & performance scorecards
    ├── reports.html            # Analytics, funnel diagrams, and conversion reports
    ├── profile.html            # Personal profile & security settings
    └── settings.html           # System preferences, factory data reset & JSON backup export
```

---

## 🎨 Design System Specifications

The visual identity follows modern enterprise SaaS standards:

- **Sidebar Background**: Dark Navy (`#1e293b`) with slate hover states (`#334155`)
- **Primary Brand Accent**: Royal Blue (`#3b82f6` / `#2563eb`)
- **Success / Hired**: Emerald Green (`#22c55e` / `#15803d`)
- **Pending / In Review**: Amber Orange (`#f59e0b` / `#d97706`)
- **Danger / Rejected**: Coral Red (`#ef4444`)
- **Card Backgrounds**: Crisp White (`#ffffff`) with subtle drop shadows (`0 1px 3px rgba(0,0,0,0.08)`) and `12px` rounded corners
- **Typography**: Inter (Google Fonts) with system sans-serif fallback
- **Icons**: Font Awesome 6
- **Charts**: Chart.js 4 (Doughnut, Area/Line, Horizontal & Vertical Bar)

---

## 🚀 How to Run Locally

Because HireFlow uses pure HTML5, CSS3, and standard ES6 JavaScript, **no build step or `npm install` is required**.

### Option 1: Python HTTP Server (Recommended)
Open a terminal in the project directory and run:
```bash
# Python 3
python -m http.server 8000
```
Then visit: `http://localhost:8000`

### Option 2: Node.js `serve` or `http-server`
```bash
npx serve .
# or
npx http-server -p 8000
```

### Option 3: VS Code Live Server
Right-click `index.html` inside VS Code and choose **"Open with Live Server"**.

---

## 🔌 Future Backend Integration: Google Apps Script + Google Sheets

HireFlow was engineered specifically with future backend integration in mind. 

### Architecture Isolation
Pages **never** access `localStorage` or mock arrays directly. Instead, all CRUD operations and queries flow strictly through `js/services.js`:

```mermaid
graph LR
    UI[Pages / Controllers] --> SVC[js/services.js<br/>DataService API]
    SVC -->|Prototype Stage| LS[(Browser localStorage)]
    SVC -.->|Production Stage| GAS[Google Apps Script API]
    GAS --> GS[(Google Sheets DB)]
    GAS --> GD[(Google Drive Resumes)]
```

### Swapping Mock Data for Google Apps Script
When connecting Google Apps Script, you only need to modify `js/services.js`:

1. **For Google Apps Script HTML Service (`HtmlService` embedded)**:
   Replace the internal body of each `DataService` method to call `google.script.run`:
   ```javascript
   // Example in js/services.js
   getCandidates(filters) {
       return new Promise((resolve, reject) => {
           google.script.run
               .withSuccessHandler(resolve)
               .withFailureHandler(reject)
               .apiGetCandidates(filters);
       });
   }
   ```

2. **For Google Apps Script Deployed as Web App (`doGet` / `doPost`)**:
   Configure standard `fetch()` calls to your Apps Script Web App URL:
   ```javascript
   const SCRIPT_URL = 'https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec';

   async function apiRequest(action, payload) {
       const res = await fetch(`${SCRIPT_URL}?action=${action}`, {
           method: 'POST',
           body: JSON.stringify(payload)
       });
       return await res.json();
   }
   ```

3. **Google Drive CV Storage**:
   The candidate form in `candidates.html` already supports standard file input. In Apps Script, read the `File` blob in `doPost` and save it directly to a dedicated Google Drive folder using `DriveApp.createFile(blob)`.

---

## 🧪 Browser Compatibility & Verification

Tested and fully operational across all modern browsers:
- Google Chrome & Chromium (v100+)
- Mozilla Firefox (v100+)
- Apple Safari (v15+)
- Microsoft Edge (v100+)
- Responsive layouts tested at `1440px` (Desktop), `1024px` (Tablet), `768px` (Mobile), and `375px` (Small Mobile).

---

## 📄 License
HireFlow is released under the MIT License.
