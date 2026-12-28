# IronForge / IronCore Gym Management — Project Audit Report

**Repository:** `Gym-management`  
**Audit Date:** December 28, 2026

---

## 1. Architecture Overview

| Layer | Directory | Tech Stack |
| --- | --- | --- |
| **Frontend** | `gym-system/` | React 19, Vite, Tailwind CSS, Framer Motion, React Router, Axios, `xlsx`, `jspdf`, `recharts`, `lucide-react`, `qrcode.react` |
| **Backend** | `gym-backend/` | Node.js, Express 5, MongoDB (Mongoose), JWT (`jsonwebtoken`), `bcryptjs`, `nodemailer` |

**Current State:**  
The application has a strong, dark-themed **UI prototype** covering public marketing pages, a member portal, and an admin/owner panel, along with a working **authentication API**. However, almost all core gym-management workflows currently rely on **hardcoded frontend mock data** or **incomplete/unmounted backend stubs**.

---

## 2. Features Working End-to-End (Frontend + Backend)

- **User Authentication (`gym-backend/routes/authRoutes.js`, `gym-backend/controllers/authController.js`)**
  - User registration (`POST /api/v1/auth/register`) with `bcryptjs` password hashing and 30-day JWT tokens.
  - User login (`POST /api/v1/auth/login`) returning user info and JWT token.
  - Current user profile lookup (`GET /api/v1/auth/me`) protected by JWT middleware (`protect`).
  - Password reset flow (`POST /api/v1/auth/forgot-password`, `PUT /api/v1/auth/resetpassword/:resettoken`) using SHA-256 hashed tokens and Nodemailer.
    - *Note:* Gmail SMTP requires an App Password in `gym-backend/.env`, and `resetUrl` is currently hardcoded to `http://localhost:5173`.
- **Client-Side Reporting & Exports**
  - Excel financial report export (`xlsx`) in `gym-system/src/views/FinanceView.jsx` and `gym-system/src/pages/owner/Billing.jsx`.
  - PDF payment receipt download (`jspdf`) and copy/share functionality in `gym-system/src/views/FinanceView.jsx`.

---

## 3. Features Built as UI Only (Mock Data / No Backend Persistence)

### Public Website
- **Landing Page (`gym-system/src/pages/LandingPage.jsx`)**: Hero, Features, Diet Section, Programs, Testimonials, Call to Action, Navbar, Footer.
- **About Us (`gym-system/src/pages/AboutUS.jsx`)**: Static informational page.
- **Fitness Blog (`gym-system/src/views/BlogView.jsx`)**: Working category filter and search on 2 hardcoded articles; add-post (`+`) and "Read Full Story" buttons are not wired.

### Member Flow & Dashboard (`gym-system/src/pages/Dashboard.jsx`)
- **Onboarding & Checkout (`MemberOnboarding.jsx`, `PlanDetails.jsx`, `PaymentPage.jsx`)**:
  - Plan selection (Silver / Gold / Platinum) and comparison table work in UI.
  - Payment (Card / UPI / Net Banking tabs) is simulated with a 2-second `setTimeout` and only updates `localStorage` (not persisted to MongoDB, so membership status resets on next login).
- **Dashboard Overview & Tabs**:
  - `StatsGrid.jsx` — static stats.
  - `WorkoutTracker.jsx` — static "Push Day" exercise list; "Start Workout" button is not wired.
  - `DietCard.jsx` — static daily macro bars and next meal preview.
  - `MembershipCard.jsx` — static QR icon and hardcoded Member ID (`8821-X44`).
  - `UserProfile.jsx` — BMI calculator works, but profile edits only update `localStorage`.
  - `BillingHistory.jsx`, `SettingView.jsx`, `HelpView.jsx` — static/local UI views.

### Admin Panel (`gym-system/src/pages/AdminPanel.jsx`) & Owner Pages
- **Overview (`DashboardHome.jsx`)**: Hardcoded KPI cards (revenue, active members, dues, live occupancy), static turnstile check-in table, and static urgent tasks.
- **Leads (`LeadsView.jsx`)**: Kanban board (New / Contacted / Trial), Add Lead modal, and Convert to Member action — calls `/api/v1/leads`, which is unmounted on the backend, so it falls back to mock leads.
- **Members (`MembersView.jsx`)**: Filter tabs, search input, and member table with hardcoded rows; search, Add New, and action buttons are not wired.
- **Trainers (`TrainersView.jsx`)**: Static trainer cards; Add Trainer, View Schedule, and Message buttons are not wired.
- **Finance (`FinanceView.jsx`)**: Time-range switcher, revenue bars, transaction search, Excel export, and PDF receipts — all powered by hardcoded transactions.
- **Equipment (`EquipmentView.jsx`)**: Hardcoded machine cards and maintenance log; Add Asset, Contact Tech, and Resolve buttons are not wired.
- **Top Bar & Navigation**: Multi-branch selector, global search input, notifications bell, and Admin Panel logout button are UI placeholders.
- **Owner Pages (`OwnerProfile.jsx`, `Billing.jsx`, `GymSettings.jsx`)**: Complete multi-tab UI (General, Team & Roles, Billing & API, Automation, Hardware & IoT, Security Danger Zone), but no backend persistence.

---

## 4. Missing Features, Bugs & Technical Gaps

### A. Incomplete / Unmounted Backend Code (Critical)
`gym-backend/server.js` currently mounts **only** `/api/v1/auth`. Other backend files are unmounted and have incomplete implementations:

| File | Current Issue |
| --- | --- |
| `gym-backend/models/Member.js` | Missing `require('mongoose')` and `module.exports`. |
| `gym-backend/models/User.js` | Missing `profile` (`age`, `height`, `weight`, `goal`) and `subscription` fields expected by `authController.js` and the frontend. |
| `gym-backend/routes/leadRoutes.js` | Missing `express.Router()`, controller/middleware imports, and `module.exports`. |
| `gym-backend/routes/financeRoutes.js` | Single line; missing `express.Router()`, imports, and `module.exports`. |
| `gym-backend/routes/userRoutes.js` | Empty file. |
| `gym-backend/controllers/userController.js` | Empty file. |
| `gym-backend/controllers/leadController.js` | Only implements `convertLead`; missing `getLeads`, `createLead`, and `module.exports`. |
| `gym-backend/controllers/adminController.js` | Exports undefined `...otherExports`; missing `getSystemStats`, `banUser`, and `getAuditLogs`. |
| `gym-backend/controllers/dashboardController.js` | Imports non-existent `Payment` model and uses `Lead` without importing it. |
| `gym-backend/utils/seeder.js` | Imports non-existent `Role` and `Permission` models. |

### B. Security & Access Control Gaps
- **Unprotected Frontend Routes (`gym-system/src/App.jsx`)**: `/dashboard`, `/admin`, `/payment`, `/plan-details`, and `/owner/*` are not wrapped in auth or role guards. Only `/finance` uses `RoleRoute`.
- **Inconsistent RBAC**:
  - `models/User.js` defines roles as `admin`, `manager`, `receptionist`, `trainer`, `member`.
  - `routes/adminRoutes.js` passes permission strings (`view_dashboard`, `manage_users`, `view_audit_logs`) into `authorize()`, which compares them against `req.user.role`.
  - `config/roles_list.js` defines a third naming scheme (`SuperAdmin`, `Moderator`, `Editor`, `User`).
- **Committed Secrets**: `gym-backend/.env` is tracked in git with credentials (`EMAIL_USER`, `EMAIL_PASS`, `JWT_SECRET`). These should be rotated and removed from git tracking.

### C. Missing Core Product Features
- [ ] **Subscription & Payment Persistence**: Save active membership plans, billing dates, and payment records in MongoDB (with optional Razorpay/Stripe gateway integration).
- [ ] **Member Profile & Admin Member CRUD**: Persist profile edits (`PUT /api/v1/users/profile`) and support adding, editing, renewing, and banning members from the Admin Panel.
- [ ] **Attendance & QR Check-In System**: Generate unique QR codes per member and store check-in logs to drive real live occupancy and floor activity.
- [ ] **Workout & Diet Logging**: Persist workout sessions, exercise progress, meal/macro logs, and trainer-assigned plans.
- [ ] **Class Scheduling & Bookings**: Listed in `README.md`, not yet implemented in UI or backend.
- [ ] **Trainer Management CRUD**: Add/edit trainers, assign clients, track PT sessions and commissions.
- [ ] **Equipment & Maintenance CRUD**: Add/edit machines, log repair tickets, and update operational status.
- [ ] **Blog CMS**: Full article detail view and create/edit/delete endpoints backed by the existing `Post` model.
- [ ] **Notifications & Audit Logs**: Automated expiry reminders, payment receipts, working admin global search, and audit log viewer.

### D. Minor Frontend Inconsistencies
- **Currency mismatch**: `PlanDetails.jsx` and `FinanceView.jsx` use `₹` (INR), while `MemberOnboarding.jsx` fallbacks and `PaymentPage.jsx` use `$` (USD).
- **Admin Logout**: The "Logout System" button in `AdminPanel.jsx` has no `onClick` handler.
- **Duplicate/Unused Admin Components**: `gym-system/src/components/features/admin/` (`AdminMembers.jsx`, `AdminOverview.jsx`, `AdminEquipment.jsx`, `AuditLogs.jsx`, etc.) duplicates views in `gym-system/src/views/` and is largely unused.

---

## 5. Recommended Next Steps (Prioritized Roadmap)

1. **Phase 1 — Core Member MVP & Security** *(Completed)*
   - [x] Add `ProtectedRoute` and `RoleRoute` guards in `App.jsx` for `/dashboard`, `/plan-details`, `/payment`, `/admin`, and `/owner/*`.
   - [x] Extend `User` schema with `profile` and `subscription` fields + create `Payment` model.
   - [x] Build `GET/PUT /api/v1/users/profile` and `POST /api/v1/payments/subscribe` + `GET /api/v1/payments/my` so plan selection, billing history, and profile edits persist in MongoDB across sessions.
   - [x] Fix currency consistency (`₹` across all pages) and wire Admin Panel logout.
2. **Phase 2 — Admin Backend & Real CRUD** *(Completed)*
   - [x] Fix and mount `/api/v1/admin`, `/api/v1/leads`, `/api/v1/members`, `/api/v1/finance`, `/api/v1/trainers`, and `/api/v1/equipment`.
   - [x] Connect `DashboardHome`, `LeadsView`, `MembersView`, `FinanceView`, `TrainersView`, `EquipmentView`, and `AdminPanel` global search to real APIs.
3. **Phase 3 — Engagement & Operations Features** *(Completed)*
   - [x] Real scannable QR membership card (`QRCodeSVG`) + attendance check-in tracking (`/api/v1/attendance`) with front-desk QR input & member self check-in.
   - [x] Interactive workout & meal/macro logging (`/api/v1/fitness`) wired to `WorkoutTracker`, `DietCard`, and `StatsGrid`.
   - [x] Class scheduling & member bookings (`/api/v1/classes`) wired to both Member Dashboard and Admin Panel (`ClassesView`).
   - [x] Blog CMS (`/api/v1/posts`) with full article reader and admin/trainer publishing in `BlogView`.
4. **Phase 4 — Production Hardening** *(Completed)*
   - [x] Added `helmet()` security headers, configurable `CORS_ORIGINS`, request body limit, and global error handler in `gym-backend/server.js`.
   - [x] Replaced hardcoded password-reset URL with environment-driven `FRONTEND_URL` in `authController.js`.
   - [x] Added `.env.example` templates for both `gym-backend` and `gym-system` and cleaned up legacy `dashboardController.js`.
   - *Manual action for owner:* Untrack `gym-backend/.env` from git (`git rm --cached gym-backend/.env`) and rotate `JWT_SECRET` & `EMAIL_PASS` before pushing publicly.
