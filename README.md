# CyberQuest Academy · Cybersecurity & Ethical Hacking

An offline-first, zero-backend Progressive Web App (PWA) for learning **Cybersecurity & Ethical Hacking** through interactive lessons, **Red Team / Blue Team** dual-perspective callouts, a **simulated Linux & Network Security Terminal**, live **Python 3.14 (Pyodide)** security scripting exercises, quizzes, cheat sheets, and **Cyber Lab** challenges.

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
