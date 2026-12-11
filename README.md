# CyberQuest Academy · Cybersecurity & Ethical Hacking

An offline-first, zero-backend Progressive Web App (PWA) for learning **Cybersecurity & Ethical Hacking** through interactive lessons, **Red Team / Blue Team** dual-perspective callouts, a **simulated Linux & Network Security Terminal**, live **Python 3.14 (Pyodide)** security scripting exercises, quizzes, cheat sheets, and **Cyber Lab** challenges.

## The course

The course is written for complete beginners and told as one story. Over a fortnight in March 2026, TundeMart, an online grocery shop in Lagos, suffers a data leak, a forged price change, an outage and finally a break-in at its web server. The learner joins as a trainee tester with a signed letter of permission, and each module explains one area of security by solving part of that story, until the capstone turns the whole fortnight into a professional report and a retest of the fixes.

Every lesson explains ideas in plain language before any jargon, then lets the learner try them: Python examples that run in the browser, commands in a simulated lab (an analyst workstation and the shop's web server), exercises with automatic tests and hints, and short questions. Python is explained briefly where it first appears, not taught from scratch. Every module ends with a quiz, a cheat sheet and a coding game. The story's fixed dates, names, addresses and findings are recorded in `docs/CYBER-CURRICULUM.md`, so new material can stay consistent with it.

## Quick Start

Serve the folder with any static HTTP server (browsers require `http://localhost` or `https://` for ES modules and WebAssembly):

```bash
node tools/serve.mjs 8080
# or
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Curriculum (15 Modules · 5 Learning Lines · 60 Lessons)

1. **Foundations:** `01-security-mindset`, `02-linux-command-line`, `03-networking-essentials`
2. **Web & Cryptography:** `04-http-and-web-anatomy`, `05-python-for-security`, `06-cryptography-basics`
3. **Assessment & Injection:** `07-recon-and-osint`, `08-vulnerability-analysis`, `09-web-injection-and-sqli`
4. **Defensive Engineering:** `10-client-side-web-attacks`, `11-auth-and-access-control`, `12-network-defense-and-traffic`
5. **Operations & Capstone:** `13-system-hardening-and-privesc`, `14-soc-logging-and-incident-response`, `15-capstone-engagement`

## Rebuilding the Content Bundle

If you edit any Markdown or JSON file under `content/`, regenerate `js/content-bundle.js`:

```bash
node tools/build-content.mjs
```

## Checking your changes

```bash
npm run build                                                   # rebuild the bundle, check structure, run unit tests
node tools/validate.mjs cybersecurity/<module> --fail-on-warn   # run every example, exercise, question and game level in real Python
node tools/check-game.mjs content/cybersecurity/<module>/game.md
node tools/try-game.mjs content/cybersecurity/<module>/game.md --variants variants.txt
npm run lint
```

`tools/smoke-lessons.mjs` and `tools/smoke-games.mjs` play the lessons and games in a real browser and need Playwright. `docs/ARCHITECTURE.md` lists every checker.
