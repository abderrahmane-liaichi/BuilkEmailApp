# Design Guidelines: Bulk Email Sender Dashboard

## Design Approach
**System Selected:** Material Design with productivity-focused adaptations
**Rationale:** This is a data-intensive dashboard application requiring clear information hierarchy, real-time status updates, and efficient workflows. Material Design provides robust patterns for data tables, forms, status indicators, and live monitoring interfaces.

## Core Design Principles
1. **Information Clarity:** Prioritize readability and scanability of complex data
2. **Status Visibility:** Immediate visual feedback for SMTP account health, campaign progress, and system state
3. **Efficient Workflows:** Streamlined multi-step processes (add accounts, upload lists, configure campaigns)
4. **Real-time Awareness:** Live updates without overwhelming the user

---

## Color Palette

### Dark Mode (Primary)
- **Background Layers:** 220 15% 8% (base), 220 15% 12% (cards), 220 15% 16% (elevated elements)
- **Primary Brand:** 220 85% 62% (blue for actions and emphasis)
- **Success Green:** 142 76% 45% (successful sends, active accounts)
- **Warning Amber:** 38 92% 50% (approaching limits, retry states)
- **Error Red:** 0 84% 60% (failed sends, disabled accounts)
- **Text Primary:** 0 0% 95%
- **Text Secondary:** 0 0% 70%
- **Border/Divider:** 220 15% 20%

### Light Mode (Secondary)
- **Background Layers:** 220 15% 98% (base), 0 0% 100% (cards), 220 15% 96% (elevated)
- **Primary Brand:** 220 90% 56%
- **Success Green:** 142 76% 36%
- **Warning Amber:** 38 92% 45%
- **Error Red:** 0 72% 51%
- **Text Primary:** 220 15% 15%
- **Text Secondary:** 220 10% 40%
- **Border/Divider:** 220 15% 88%

---

## Typography

### Font Families
- **Primary (UI/Data):** "Inter", system-ui, sans-serif
- **Monospace (Logs/Emails):** "JetBrains Mono", "Consolas", monospace

### Hierarchy
- **Page Titles:** 2rem (32px), font-weight 700
- **Section Headers:** 1.5rem (24px), font-weight 600
- **Card Titles:** 1.125rem (18px), font-weight 600
- **Body Text:** 0.875rem (14px), font-weight 400
- **Small/Meta:** 0.75rem (12px), font-weight 400
- **Data Display:** 0.875rem (14px), font-weight 500, tabular-nums

---

## Layout System

### Spacing Scale
Use Tailwind units: **2, 4, 6, 8, 12, 16, 24** for consistent rhythm
- Component padding: p-4 to p-6
- Section spacing: gap-6 to gap-8
- Page margins: p-6 to p-8

### Grid Structure
- **Sidebar Navigation:** 280px fixed width
- **Main Content Area:** Flexible (flex-1)
- **Dashboard Grid:** 2-3 columns on desktop (grid-cols-1 md:grid-cols-2 lg:grid-cols-3)
- **Data Tables:** Full-width with horizontal scroll on mobile

---

## Component Library

### Navigation
- **Sidebar:** Fixed left navigation with icon + label format
  - Dashboard, SMTP Accounts, Recipients, Campaigns, Analytics, Logs, Settings
  - Active state: background accent + border-left indicator
  - Collapsible on mobile (hamburger menu)

### SMTP Account Cards
- **Card Layout:** Grid of cards showing account status
- **Status Indicators:** Colored dot (green=active, amber=near-limit, red=error, gray=disabled)
- **Metrics Display:** Daily count / Daily limit, Hourly count / Hourly limit
- **Progress Bars:** Linear progress showing usage percentage
- **Actions:** Test, Edit, Remove (icon buttons)

### Analytics Dashboard
- **Metrics Cards:** Large number displays with trend indicators
  - Total Sent, Success Rate, Failed Count, Pending Queue
  - Use card background gradients subtly (5% opacity of status color)
- **Charts:** Line chart for send rate over time, Bar chart for per-account distribution
- **Real-time Updates:** Smooth number transitions, pulse animation on updates

### Data Tables
- **Logs Table:** Sticky header, striped rows, status icons, timestamp, account, recipient, status, error message
- **Recipients Table:** Checkbox selection, email validation status, personalization preview
- **Column Sorting:** Interactive headers with sort indicators
- **Pagination:** Bottom controls with items-per-page selector

### Forms & Inputs
- **SMTP Configuration:** Multi-step modal/drawer
  - Step indicators at top
  - Input fields with labels above, helper text below
  - Password visibility toggle
  - Test connection button with loading state
- **CSV Upload:** Drag-and-drop zone with file icon, browse button, upload progress bar
- **Email Template Editor:** Split view (code editor left, live preview right)

### Campaign Controls
- **Start Campaign Button:** Large primary button with loading spinner during send
- **Stop Campaign:** Secondary destructive button (requires confirmation)
- **Progress Indicator:** Linear progress bar + percentage + ETA
- **Live Stats Panel:** Fixed position showing current send rate, active account, queue size

### Status Badges
- **Account Status:** Small rounded pill badges (text-xs px-2 py-1)
- **Email Status:** Icon + text combination (checkmark=sent, x=failed, clock=pending, arrow=retry)
- **Color Coding:** Consistent with palette (green, red, amber, blue)

### Modals & Dialogs
- **Confirmation Dialogs:** Centered, overlay backdrop (bg-black/50), max-w-md
- **Configuration Modals:** Larger (max-w-2xl), with header/body/footer structure
- **Close Button:** Top-right X icon

### Empty States
- **No SMTP Accounts:** Icon + heading + description + "Add First Account" CTA
- **No Recipients:** Upload illustration + "Upload CSV" CTA
- **No Logs:** "No activity yet" message

---

## Animations

Use sparingly and purposefully:
- **Page Transitions:** Fade in (200ms)
- **Card Hover:** Subtle elevation increase (shadow transition 150ms)
- **Number Updates:** CountUp animation for metrics (500ms)
- **Progress Bars:** Smooth width transitions (300ms ease-in-out)
- **Status Changes:** Pulse animation on update (1 cycle)
- **Loading States:** Spinner or skeleton screens (no aggressive pulsing)

---

## Images

**No hero images required** - this is a utility dashboard application.

**Icons:** Use Heroicons (outline style for navigation, solid for status indicators)
- Dashboard: ChartBarIcon
- SMTP: ServerIcon
- Recipients: UserGroupIcon
- Campaigns: PaperAirplaneIcon
- Analytics: ChartPieIcon
- Logs: DocumentTextIcon
- Settings: CogIcon

---

## Key Screens Layout

### Dashboard (Home)
- Top metrics row: 4 stat cards (sent, success rate, failed, pending)
- Middle section: Real-time activity chart + Active campaign status
- Bottom: Recent logs table (last 10 entries)

### SMTP Accounts
- Header with "Add Account" button
- Grid of account cards (3 columns desktop, 1 mobile)
- Each card shows name, email, usage bars, status, actions

### Campaign Manager
- Left panel: Configuration (sender, subject, template selection)
- Right panel: Live preview of email
- Bottom: Recipient count + "Start Campaign" button
- Active campaign: Progress bar + live metrics + Stop button

### Analytics
- Date range selector at top
- Grid of detailed metrics cards
- Charts: Send rate timeline, Account distribution, Success/failure breakdown
- Export button (CSV/JSON)

### Logs
- Filters: Date range, status, account, search
- Full-width data table with pagination
- Row expansion for error details