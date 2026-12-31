# UI/UX Design Brief — Personal Business Models Planner & Execution Tracker

## 1. Product Overview
A **Personal Planner & Execution Tracker** built for an independent software founder/developer who is exploring and executing **12+ software business models** (spanning Services, Software Products, Ecosystem/Community models, and Skill-Building Foundations) toward building an independent software company.

**Core User Journey:**
1. **Plan & Organize** multiple personal plans/projects (e.g., *"My 12 Business Models Plan"*).
2. **Design Strategy Visually** via an interactive, movable **Flow Planner** (create nodes, arrange them freely, and draw directional connections between models/milestones).
3. **Execute Daily & Weekly** via a **Kanban Board** + **Weekly (Mon–Sun)** + **Day-Wise Focus** planner with deadlines and priorities.
4. **Track Results & Progress** on an **Executive Dashboard** showing model-by-model completion %, weekly/monthly velocity charts, logged real-world results, and smart focus insights.

---

## 2. Visual Direction & Theme Rules
- **Theme:** **Strictly Bright Light Theme (NO dark mode / no dark surfaces).**
- **Aesthetic Reference:** Clean, calm, high-craft productivity & architecture tools (think **Linear Light**, **Notion**, **FigJam**, **Raycast Light**).
- **Avoid:** Heavy stacked "FAQ / questionnaire" boxes, cluttered borders, or overly dense tables. Keep information scannable, airy, and visual.
- **Color Coding (Category System):**
  - **Part 1 — Service-Based Models:** Blue (`#2563eb`)
  - **Part 2 — Software Product Models:** Violet (`#7c3aed`)
  - **Part 3 — Ecosystem & Community Models:** Emerald (`#059669`)
  - **Part 4 — Skill & Foundation Paths:** Amber (`#d97706`)
  - **Custom Models:** Rose (`#db2777`)
  - **Surfaces:** Crisp white cards (`#ffffff`) on soft light canvas (`#f8fafc`), subtle borders (`#e2e8f0`), deep slate typography (`#0f172a` / `#475569`).

---

## 3. Core Screens to Design (4 Main Views)

### Screen 1: Executive Dashboard & Insights (Default Home)
- **Plan Header Banner:** Plan switcher dropdown, `+ New Plan`, vision statement, target model count (e.g., `12 Models`), quick CTA buttons to Flow Planner & Kanban.
- **KPI Summary Strip (6 Cards):** Overall Progress %, Pinned Focus Models (`12/20`), Active Models, Weekly Completion (`Done/Total` + `%`), Overdue Deadlines, Logged Results.
- **Smart Insights Row (3 Cards):**
  1. *Weekly Focus Insight* + *Top Momentum Model*
  2. *Needs Attention / Stalled Models* (overdue or inactive)
  3. *Upcoming & Overdue Deadlines* (next 72 hours)
- **All-Models Progress Matrix:** Filterable between *Pinned Focus (12)* and *All (20)*. Each card shows category color accent, model code & title, star/pin toggle, status badge, progress bar %, task count, and results count.
- **Velocity Charts:** 8-Week Execution Velocity (Assigned vs. Done) & 6-Month Progress + Results chart.

### Screen 2: Visual Flow Planner (Movable Node Canvas)
- **Infinite Blueprint Canvas:** Subtle dot-grid light background with smooth pan/zoom feel.
- **Toolbar:** `+ Add Flow Node`, `Connect Nodes` toggle (click source → target to draw arrow), `Reset Layout`.
- **Movable Flow Nodes:** Clean engineering-style cards with left/right connection ports, category accent strip, model code, title, live progress bar %, and task count.
- **Connections:** Smooth curved Bezier arrows (subtle dashed defaults + bold purple user-created custom arrows, hover-to-delete state).

### Screen 3: Kanban Board + Weekly / Day-Wise Planner
- **Unified Top Bar:** View switcher (**Kanban Board** | **Weekly Mon–Sun** | **Day-Wise Focus**), Model filter, Priority filter, Date/Week navigator, `+ New Task`.
- **Kanban Board (5 Columns):** `Backlog` → `This Week` → `In Progress` → `Review` → `Done`.
  - Draggable task cards showing title, parent model badge (color-coded), priority pill (`High/Medium/Low`), cadence tag (`Weekly/Daily`), and deadline date (red if overdue).
  - Quick `+` button in every column header.
- **Weekly View:** 7-column Mon–Sun calendar board with today highlighted and 1-click task checkboxes.
- **Day-Wise Focus View:** Clean focused checklist for any selected day with inline stage dropdowns.

### Screen 4: Models Catalogue
- Searchable, filterable directory of all business models (by Part & Status) with quick inline status switcher, progress bar, task/result counts, and `Edit` / `Open` actions.

---

## 4. Key Modals & Interactive States
1. **Model Workspace Modal (Opened by clicking any Model/Node):**
   - Header with category badge, title, `Edit` button, and live Progress Bar.
   - 3 Sub-tabs:
     - **Tasks:** Inline form to assign Weekly/Day-Wise tasks with deadlines + checkable task list.
     - **Results:** Inline form to log measurable outcomes (Metric, Date, Outcome notes) + timeline list.
     - **Details:** Clean editorial presentation of **What**, **Which**, **How**, and **Personal Goal Notes** (not FAQ-boxy).
2. **Create / Edit Model Modal** (Title, Code, Part, Status, What, Which, How, Goal Note, Delete).
3. **Quick Assign Task Modal** (Model selector, Task title, Kanban Column, Cadence, Priority, Plan Date, Deadline).
4. **Create New Plan Modal** (Plan Title, Target Model Count, Description, Vision).

---

## 5. UX Priorities & Deliverables Requested
- **UX Priorities:**
  - Make **progress and momentum** feel rewarding and immediately scannable.
  - Keep **Flow → Kanban → Dashboard** visually cohesive so it feels like one unified operating system.
  - Ensure smooth **drag-and-drop visual affordances** (hover, grabbing, drop-zone highlight, connecting-port state).
  - Design clean **empty states** (e.g., when a new Plan has 0 models or 0 tasks) and **overdue alert states**.
- **Requested Deliverables (Figma):**
  1. Light-mode Design System (typography scale, color tokens, spacing, radius, shadows, badges, progress bars, buttons, inputs).
  2. Desktop frames (`1440px`) for all 4 main screens + all 4 modals.
  3. Responsive mobile frames (`390px`) for Dashboard, Kanban/Day-Wise view, and Model Workspace.
  4. Interactive state specs for Flow node dragging/connecting and Kanban drag-and-drop.
