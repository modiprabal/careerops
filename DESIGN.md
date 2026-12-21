# Resume Modifier - Design System (DESIGN.md v2)

## Visual World & Spatial Thesis
- **World:** Architectural Paper Studio. Inspired by precision drafting desks: warm stone canvas, quiet brushed-linen navigation rail, hairline structural dividers, deep slate-teal ink accents, and crisp white paper sheets that carry the only soft elevation in the workspace.
- **Spatial Thesis:**
  - **Navigation Rail (`232px` desktop / compact top bar mobile):** Four clear destinations (`Master Resume`, `Tailor & Apply`, `Job Tracker`, `Vault & AI`) plus live `Saved offline` status pill.
  - **Split-Pane Document Studios (`Master Resume` & `Tailor & Apply`):** Left pane holds structured editing and truth controls (`44%` width); right pane holds the live Document Desk (`56%` width) with document switcher (`Resume` | `Cover Letter` | `Outreach & Prep`), density selector (`Compact` | `Standard` | `Spacious`), ATS Score pill, and export actions.
  - **Full-Canvas CRM (`Job Tracker`):** Pipeline metrics bar + view switcher (`Kanban Board` | `Table View`) with sticky headers and slide-over/modal job editor.

## Token System (`src/styles/tokens.css`)
- **Surfaces:** `--bg-canvas: #f4f3ee`, `--bg-rail: #ebe9e2`, `--bg-surface: #ffffff`, `--bg-subtle: #f9f8f5`
- **Borders:** `--border-subtle: #e2dfd7`, `--border-strong: #cbc6ba`
- **Ink:** `--ink-primary: #171614`, `--ink-secondary: #57534c`, `--ink-tertiary: #827c72`
- **Accent:** `--accent: #184a59`, `--accent-hover: #123844`, `--accent-tint: #e8f1f3`
- **Semantic Status:**
  - OK / Confirmed: `#1d5e42` on `#eaf5ef`
  - Warning / Verify: `#875012` on `#fbf3e6`
  - Error / Critical: `#992929` on `#fceeee`

## Typography & Component Rules
- **UI Type:** System UI sans stack with `text-wrap: balance` on headings, `text-wrap: pretty` on body copy, and `font-variant-numeric: tabular-nums` on all scores, counts, dates, and salaries.
- **Tabs:** `[role="tab"]` styled from `[aria-selected="true"]::after` (2px bottom border pseudo-element) so tab selection never shifts layout dimensions or creates double focus rings.
- **Paper Artifacts:** Calibri / Arial single-column sheets (`0.5in` print margins) supporting three density scales (`compact`, `standard`, `spacious`) and clean `@media print` isolation.
