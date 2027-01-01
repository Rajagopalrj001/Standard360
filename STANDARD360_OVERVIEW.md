# Standard360 (S360) — Product & Views Overview

**Standard360 (`S360`)** is a full-stack **Personal Life & Business Execution OS** built with **MERN + TypeScript** in a **Monorepo Modular Monolith** architecture. It helps you design long-term strategies visually, break big initiatives into phases and tasks, schedule work day-by-day and week-by-week, and measure real-world results across every area of your life.

---

## 1. Core Hierarchy (How S360 Organizes Your Work)

Standard360 maps software lifecycle (SDLC) discipline into a clean 5-level personal tracker:

```text
Standard360 (S360 OS)
 └── Pillar                 (e.g., Business, Job & Career, Personal Health, Learning, Finance)
      └── Business Model    (Big project/epic — e.g., SVC-01 Direct Freelancing, PRD-02 Micro-SaaS)
           ├── Flow Diagram (Visual step-by-step execution blueprint derived from What / Which / How)
           ├── Phase        (Milestone / story — e.g., Phase 1: Research, Phase 2: MVP, Phase 3: Launch)
           │    └── Task    (Weekly or Day-Wise action item with start/end time, deadline & priority)
           │         └── Sub-tasks (Lightweight checklist items inside each task)
           └── Results Log  (Measurable real-world outcomes: revenue, clients, traction, learnings)
```

---

## 2. Pages & Views Included

### A. Global Views (Accessible Anywhere)

#### 1. Your Pillars — Landing Page (`ProjectsLandingPage.tsx`)
- **Purpose:** Your 360° entry hub for all life and work pillars (e.g., *Business*, *Job & Career*, *Personal Health*, *Learning*, *Finance*, or custom pillars).
- **What's inside:**
  - Cross-pillar KPI strip (`Total Pillars`, `Active Pillars`, `Tasks Completed`, `Logged Results`).
  - Pillar bento cards showing domain badge, live progress ring (`%`), project/task/result counts, and `Open Dashboard →`.
  - Quick-create cards (`+ Job & Career`, `+ Personal Health`, `+ Custom Pillar`) with optional starter blueprints.

#### 2. Global Calendar View (`CalendarViewPage.tsx`)
- **Purpose:** Unified time-blocked schedule across **all Pillars and Models** (or filtered to a single Pillar/Category).
- **Views included:**
  - **Day View:** Single-day hourly timeline (`8 AM – 8 PM`).
  - **Week View (Default):** 7-day hourly timeline with a live current-time indicator line and pastel category-coded schedule cards.
  - **Month View:** Full 7-column monthly calendar grid with color-coded task pills.
- **Controls:** Interactive left-side mini month picker, **My Pillars** filter checkboxes, **Categories** filter checkboxes, search bar, and click-any-hour-slot to open the **Create Schedule** drawer.

---

### B. Pillar-Scoped Workspace Views (Inside Any Opened Pillar)

#### 3. Pillar Dashboard & Insights (`DashboardPage.tsx`)
- **Purpose:** Executive overview of both the **overall Pillar** (e.g., *Software Business Models & Growth Plan*) and **every individual model's progress**.
- **What's inside:**
  - **Progress Card:** Overall completion `%`, active models count, and logged results.
  - **Velocity Chart:** Rounded capsule bar chart comparing weekly activity and category momentum.
  - **This Week Checklist:** Live checkable list of current tasks right on the dashboard.
  - **Vision + Progress Donut Ring:** Pillar vision card with quick links to **Open Flow** and **Kanban**.
  - **Focus Now:** Overdue deadline alert, smart focus recommendation, and `M T W T F S S` daily activity bars.
  - **Results Breakdown:** Task completion bar + category progress percentages.
  - **Monthly Progress & Results Chart (Last 6 Months)** + **Category-Wise Progress Breakdown** (`Services`, `Products`, `Ecosystem`, `Foundations`).
  - **All Models Progress Matrix:** Filterable between **All Models (20)**, **Active**, and **Parked**, with 1-click **Activate** or **Plan →** on every model.

#### 4. Per-Model Flow Diagrams (`FlowPlannerPage.tsx` + `ModelFlowCanvas.tsx`)
- **Purpose:** Interactive visual flow diagram builder where **each business model has its own separate, pre-connected flow diagram** generated from its *Target Audience (Which)* → *Execution Steps (How)* → *Model Outcome (What)*.
- **Capabilities:**
  - Model switcher dropdown at the top (one model's flow at a time — never crowded).
  - Drag any step node freely (auto-saved to MongoDB).
  - **Direct Drag-from-Port Arrow Connections:** Grab any node's left/right port dot and drag to another node with a live rubber-band arrow.
  - Direct top-right **Edit** and **Delete** icons on every node, plus click-any-arrow to edit its label or remove it.
  - **1-click `+ Create Task`** on any flow step to push it straight into Kanban & Weekly planning.
  - **Reset Blueprint**, Zoom (`- 100% +`), and Recenter controls.

#### 5. Kanban Board + Weekly & Day-Wise Execution (`KanbanPlannerPage.tsx`)
- **Purpose:** Unified daily and weekly execution board defaulting to **Active Models Only** (with dropdown filter for `All Models` or any specific model, plus Priority filter).
- **3 Switchable Views:**
  - **Kanban Board:** 5 drag-and-drop columns (**Task Backlog → This Week → In Progress → Review → Done**). Every card shows its Model (Epic), Phase (Story), Priority, Cadence, Deadline, and an expandable inline **Sub-tasks Checklist**.
  - **Weekly (Mon–Sun):** 7-day execution board with 1-click task completion.
  - **Day-Wise Focus:** Focused single-day checklist with inline stage selector.

#### 6. Categories View (`CategoriesPage.tsx`)
- **Purpose:** Dedicated view displaying all categories (**Services**, **Products**, **Ecosystem**, **Foundations**, and **Custom**) and every model organized sequentially underneath each category (`SVC-01..04`, `PRD-01..08`, `ECO-01..02`, `FND-01..06`).
- **Features:** Category summary cards with average progress %, click-to-focus a single category, and 1-click **Activate** for Parked models.

#### 7. Models Catalogue (`ModelsHubPage.tsx`)
- **Purpose:** Ultra-clean, scannable directory of all models in the active Pillar.
- **Features:** Search bar, Status filter, 5 minimalist KPI cards (`Active`, `Tasks`, `This Week`, `Overdue`, `Results`), Category filter pills, and crisp minimal cards showing only `Code · Category Heading` and `Model Title` (click any card to open its full Planning View).

---

### C. Deep-Dive Per-Model View

#### 8. Dedicated Model Project Planning View (`ModelPlanningPage.tsx`)
- **Purpose:** Full-page project workspace for a single Business Model / Initiative (since each model is a complete project).
- **Header & Stats:** `← Back` navigation, `Active` / `Parked` status toggle, `Edit Model`, live Progress Ring (`%`), and 4 model-wise stat cards (`Model Progress %`, `Tasks Completed`, `Sub-tasks Completed`, `Logged Results`).
- **5 Internal Tabs:**
  1. **Flow Diagram:** That model's dedicated interactive `ModelFlowCanvas`.
  2. **Phases & Project Plan:** Organize tasks into custom project phases (*Phase 1: Research & Validation*, *Phase 2: Architecture & MVP*, *Phase 3: Launch*, *Phase 4: Growth*) with per-phase progress bars + the model's full **What / Which / How** charter.
  3. **Project Kanban:** 5-column drag-and-drop Kanban board scoped exclusively to that model.
  4. **Weekly & Day-Wise:** Scoped weekly/daily schedule & deadlines for that model.
  5. **Results:** Log and track concrete milestones, revenue, users, and learnings for that model.

---

### D. Right-Side Slide-Over Drawers
All creation and editing forms open as smooth **Right-Side Slide-Over Drawers**:
- **Create New Pillar Drawer** (`PlanFormModal.tsx`)
- **Create / Edit Model Drawer** (`ModelFormModal.tsx`) — auto-calculates the next sequential category code (`SVC-05`, `PRD-09`, `ECO-03`, `FND-07`, `CST-01`)
- **Assign Weekly / Day-Wise Task Drawer** (`QuickTaskModal.tsx`)
- **Create Schedule Drawer** (inside `CalendarViewPage.tsx`)

---

## 3. Technical Architecture Summary
- **Monorepo (`npm workspaces`):**
  - `packages/shared` — Shared TypeScript types, Zod schemas, ISO date/week helpers, 20 verbatim seed models, and the idea-to-flow blueprint generator.
  - `apps/api` — Express + TypeScript + Mongoose **Modular Monolith** (`modules/plans`, `modules/models`, `modules/tasks`, `modules/results`, `modules/analytics`, `modules/workflow`).
  - `apps/web` — React 19 + TypeScript + Vite + Tailwind CSS v4 (Full-screen bright light theme, monochrome + minimal royal blue accent, liquid responsive with mobile bottom dock).
- **Quality & CI:** ESLint 9 flat config + TypeScript strict checks + GitHub Actions CI workflow (`.github/workflows/lint.yml`).
