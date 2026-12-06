# Working on Life Guru

- Owner: Jakes (founder). He gives direction; Claude does the build. Keep replies short: what changed, how to check it, what you need from him.
- No build step and no dependencies. `index.html` must keep working from any static host (GitHub Pages from `main`).
- Facts live in `data/`, never hard-coded in the page. Run `npm test` before every commit.
- Personal data stays in the browser (`localStorage`, key `life-guru/v1`). No accounts, analytics or network calls beyond the page's own files; the test checks `app.js` for outside URLs.
- Knowledge entries: every one has an evidence class (`core.js` `EVIDENCE`). Research, professional, emerging and disputed entries must cite a source in `data/sources.json` with `read: true` and `readOn`; only mark a source read after actually reading it. Never invent a source or a figure.
- The LIFE loop (Look, Imagine, Focus, Evaluate) is a draft until the founding RFC decides; say so on screen.
- Licence (decided 6 Dec 2026): code PolyForm Noncommercial 1.0.0, content all rights reserved (`LICENSE`, `LICENSE-CONTENT.md`). Do not call it open source; say "source-available" or "public to read".
- Founding decisions (governance, legal home, AI provider) are Jakes's: list them in `docs/decisions.md`, never commit to one in code or docs.
- Safety: the footer says it is not professional advice and points people in danger to local emergency services. Keep it.
- Openly made with AI tools.

## Commits

- Do not add Claude session links (`Claude-Session:` lines) to commit messages or PRs. Owner's request.
