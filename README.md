# Resume Modifier

A local-first, privacy-respecting **Career Application Studio & Job Tracker** for tailoring honest, ATS-native resumes, cover letters, and outreach briefs.

Built around a **Chatbot-First (Free)** workflow: copy one structured prompt into **Gemini, Claude, or ChatGPT**, paste the JSON reply back, and export clean single-column `.docx` and PDF files with zero API fees, zero accounts, and zero cloud lock-in. Prefer 1-click automation? Plug in your own Gemini, OpenAI, or Anthropic API key anytime.

## Key Features

- **Zero-Key AI Prompt Bridge (Chatbot-First):** One-click copy-and-open workflows for Gemini, Claude, and ChatGPT with editable prompts and resilient JSON extraction. Optional BYOK 1-click API mode and a deterministic 0ms offline engine are built in.
- **Veracity-Guarded JD Truth Check:** Instantly compares a pasted Job Description against your Master Resume and Evidence Vault, separating **Confirmed** skills from **Missing / Verify-Before-Use** items (defaulting to **Skip** so your resume never fabricates experience).
- **Complete 3-Document Application Package:** Generates a synchronized **Tailored ATS Resume** (with live Master-vs-Variant diff highlights), formal **Cover Letter** (`.docx` & PDF), and **Outreach & Interview Brief** (LinkedIn note, cold email, and honest gap talking points).
- **Career Stream Playbooks:** Built-in ATS rules, page budgets, acronym checks, and NDA reminders for **Software & AI**, **Biotech & Pharma**, **Hardware & Silicon**, **Product & Strategy**, and **Custom** streams.
- **2026 ATS Readiness Score & Native OpenXML Export:** Live single-column paper canvas (`Compact` / `Standard` / `Spacious` density), 0-100 ATS audit (Google XYZ metrics, skill backing, date formats), and zero-dependency `.docx`, PDF, Markdown, and JSON export.
- **Offline Job Tracker CRM & Vault:** Table (default) and Kanban Board pipeline stored locally in IndexedDB, plus named Master Resume **Checkpoints** and full `.json` Offline Vault backup/restore.

## Tech Stack

- **Frontend:** React 19, TypeScript (strict), Vite 7, Tailwind CSS v4
- **Offline Storage:** IndexedDB (`idb`) + `localStorage`
- **Client-Side Parsing & Export:** `pdfjs-dist`, `mammoth` (lazy-loaded), `jszip` OpenXML generator (lazy-loaded)
- **Testing:** Vitest

## Getting Started

```bash
pnpm install
pnpm dev
```

Open `http://localhost:5173/` in your browser.

### Scripts

```bash
pnpm test    # Run unit tests (ATS scorer, analyzer, tailoring, OpenXML .docx exporters)
pnpm build   # Type-check and build production bundle into dist/
pnpm preview # Preview the production build locally
```

## Privacy

All Master Profiles, Evidence Vault entries, Checkpoints, Cover Letters, and Job Applications are stored locally in your browser's IndexedDB. Nothing is sent to any backend server.

## License

MIT License. See [LICENSE](LICENSE).
