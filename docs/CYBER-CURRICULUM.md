# Curriculum map: Cybersecurity from zero

This is the plan for the cybersecurity course: who the learner is, the story that runs through all fifteen modules, the lab they practise in, and what each module teaches. Read it with [`AUTHORING.md`](AUTHORING.md) (file formats), [`AUTHOR-BRIEF.md`](AUTHOR-BRIEF.md) (method and quality bar) and [`GAMES.md`](GAMES.md) (games). Where those guides talk about the Python course, the rules for style, questions, exercises and games still apply here.

## 1. Who it is for

A complete beginner: an adult with no technical background, or a curious teenager. They can use a phone and a web browser. They have never opened a terminal. By the end they can think like a defender, use the Linux command line, read network and web traffic, automate checks with Python, find and explain common weaknesses, and run a small, authorised security assessment from plan to report.

**Python.** CyberQuest has a separate Python course. This course does not teach Python from zero. It uses small, readable Python and explains each new piece in one or two plain sentences the first time it appears ("`for line in lines:` repeats the indented lines once for every line of the log"). When a lesson needs more than that, it says that the Python course covers it properly. Keep code short, use clear names, and prefer the standard library. `course.json` sets `"conceptGate": false`, so the Python course's teaching-order check is off for this course.

## 2. The story

**TundeMart Ltd** is Tunde Bakare's grocery business in Lagos. It began as a market stall and now takes orders online and delivers across the city. Tunde has hired the learner as a trainee security analyst, with written permission to assess TundeMart's systems for one week (12 to 16 March 2026).

The cast:

| Person | Role |
| --- | --- |
| **Tunde Bakare** | Managing director. Not technical. Cares about customers, money and reputation. Signs the permission letter. |
| **Zainab Yusuf** | Operations and project lead. Organised, the learner's day-to-day contact and emergency stop. |
| **Chidi Okafor** | TundeMart's only developer. Clever, busy, takes shortcuts. Built the shop and the servers. |
| **Amara** | A computer science student doing the same trainee programme. She asks the questions a beginner asks and makes the mistakes a beginner makes. |
| **Emeka Eze** | A former TundeMart employee who left in January 2026. His account was never closed. |

**The week before.** Module 1 opens on Saturday 7 March, with Tunde describing three problems from the past week. Later modules explain each one:

- Monday 2 March (confidentiality): a customer received a text from a stranger listing her last order and her delivery address. Module 11 (access control) explains it as an **IDOR**: the shop's order API (`/api/orders/N`) gives any order to any signed-in customer. `evidence/orders-api.log` shows account `5127`, created at 22:31:40 on Sunday 1 March from `203.0.113.62`, reading orders 10463 to 10485 every two seconds from 22:34:10: 20 orders from 19 customers, then three `404`s. They include Mrs Funke Adebayo's order 10471 (owner `3388`) and order 10467 (owner `1207`), Chidi's own grocery order with his name and mobile number, which is how Wednesday's phishing text knew to say "Hi Chidi". The same log shows user `9`, Emeka's staff account, reading three orders from the dispatch tablet (`10.10.0.14`) that evening. That `203.0.113.62` sits in the same range as Thursday's attacker and the phishing site is worth noting in the capstone, but it is not proof that one person did both.
- Wednesday 4 March (integrity): for about an hour the shop sold 50 kg bags of rice for ₦7,800 instead of ₦78,000. Module 10 explains it as **cross-site request forgery**. At 14:20 Zainab, signed in to the shop's admin pages on her Android phone (Firefox, which sends cookies without a `SameSite` flag on cross-site requests), opened a link in a WhatsApp message. The page at `rice-prices-ng.example` submitted a hidden form to `/admin/products/7/price`. `evidence/admin-2026-03-04.log` shows the forged `POST` at 14:21:07 with that site as the referer, and Zainab's fix at 15:20:12. Whoever built the page knew the form's address and field name, which narrows down who could have done it.
- Saturday 7 March (availability): the website would not load during the morning rush. Module 12 (network defence) explains it. From 08:12:30 to 09:38:29 a scanner at `203.0.113.52` (user agent `python-requests/2.31.0`) asked for pages that do not exist, 28 a second, about 144,000 in all. The shop's "Did you mean...?" not-found page ran a 400 ms product search, at most 10 at once, so the shop could answer only about 25 of them a second; requests queued, and about two in three customer requests failed with `502` or `504` for an hour and a half. `evidence/web-0307.csv` (ten-minute summaries, 07:30 to 10:00) and `evidence/access-0307.log` (an 18-line sample) show it; the scan's request for `/.env` at 08:21:08 got a `502`, so the monitoring's "Sensitive file served" rule stayed quiet and nothing alerted that day. Afterwards Chidi made nginx answer unknown paths itself, which is why Thursday's not-found pages are 162 bytes. `203.0.113.52` is the third address in the intel bulletin, which dates the campaign from 10 March, so this earlier sighting is worth reporting back to the bulletin's authors.

**The incident.** The course slowly uncovers one realistic attack on TundeMart's web server on the morning of 12 March. Each module finds a piece of it; the capstone puts it together:

1. 09:02 to 09:04: an address in `203.0.113.0/24` guesses SSH passwords, probes web paths, downloads the exposed `.env` file (which contains the database password) and tries SQL injection with an automated tool.
2. 09:05: someone at `198.51.100.77` logs in over SSH as **emeka** with a password. The account should have been closed in January. They try `sudo` and are refused.
3. 09:07: the same address tests the search page for cross-site scripting.
4. 09:09: they edit `/tmp/.cache/update.sh`, a world-writable script that a cron job runs as `www-data` every five minutes. Chidi wrote it as a cache cleaner; it now downloads and runs a program from `198.51.100.23`.
5. 09:10 onwards: the server talks to `198.51.100.23` (port 80, then port 4444) and sends out about 48 KB.

**A side thread, the day before.** On Wednesday 11 March a phishing text reached Chidi (`evidence/suspicious-sms.txt`). He forwarded it to the staff group chat at 15:14 as a warning, link and all. The router's DNS log (`evidence/dns.log`) shows the shared **dispatch tablet** (`10.10.0.14`, found through `evidence/dhcp-leases.csv`) looking up `tundemart-staff-login.example` at 15:20 and 16:05. The domain was registered on 9 March. Module 11 Lesson 4 reveals what happened. Since Emeka left, the riders have used his account on the tablet, with his user name and password on tape on the back. A rider, Musa, tapped the link in the group chat and typed that password at 15:20, was told "wrong password", and tried again at 16:05. Emeka had used the same password for his SSH account, so on Thursday the attacker tried both captures: the failure at 09:05:40 (one of Musa's attempts had a typing mistake) and the success at 09:05:44. `last` on `web01` shows no other `emeka` logins since its records began on 2 March. Module 14 (incident response) closes the thread with password resets, MFA and a DNS block. Lesson point: warn with defanged links (`hxxp://tundemart-staff-login[.]example`).

The weaknesses behind it, and others the learner finds on the way: an exposed `.env`, an SQL error on the product API, reflected input on `/search`, a former employee's live account, SSH open to the whole internet and allowing root and passwords, a world-writable cron script and backup script, an unusual SUID program (`/opt/tools/logviewer`, which Chidi installed in November so staff could read logs without sudo), MySQL and a forgotten Python web server open to everyone, outdated packages, old TLS versions (the shop accepts TLS 1.0 and 1.1 and lacks 1.3) and a certificate that expires on 28 March, missing security headers, weak cookie flags (short session IDs, no `HttpOnly`, `Secure` or `SameSite`) and a product API whose CORS settings let any website read it with the visitor's cookies. The **staging** server (`10.10.0.22`) is the "good" copy: hardened headers, safe cookies, input validation. Learners compare the two.

## 3. The lab

`js/lib/labshell.js` is a simulated Linux lab, offline and deterministic. Lessons open it with a fence:

````
```shell sim label="Analyst workstation"
cat scope.txt
grep -c "Failed password" evidence/auth.log
```
````

Every line is a suggested command (the first is typed in for the learner; each becomes a button). The lab's `curl` understands `-i`, `-I`, `-v`, `-s`, `-L`, `-X METHOD`, `-d DATA`, `-A AGENT`, `-H "Name: value"`, `-b "name=value"` and `-o /dev/null`, and the shop and staging answer methods, `Origin` headers, preflights and cookies the way real servers would. `openssl` covers `version`, `rand -hex|-base64 N`, `dgst -sha256 [-hmac KEY]` and `s_client -connect HOST:443` with `-brief`, `-showcerts`, `-servername`, `-tls1`, `-tls1_1`, `-tls1_2`, `-tls1_3` and `-cipher "DEFAULT:@SECLEVEL=0"` (needed, as with real OpenSSL 3, before the client will even try TLS 1.0 or 1.1). The shop (TLS 1.0 to 1.2, certificate from TundeMart Internal CA expiring Mar 28 2026), staging (TLS 1.2 and 1.3) and `www.tundemart.example` (TLS 1.2 and 1.3, Let's Encrypt R11) each present their own chain. For recon, `whois` knows `tundemart.example`, the look-alike `tundemart-staff-login.example` and the documentation addresses; `dig` answers `A`, `MX`, `NS` and `TXT` queries (with `+short`, `@10.10.0.1`, and `axfr`, which fails the way a well-run DNS server should); `nslookup` takes `-type=A|MX|NS|TXT` and reverse look-ups of lab addresses; `host` does quick look-ups. The public site `www.tundemart.example` serves `/`, `/about` (the founders' names and roles), `/careers` (a job advert that reveals the technology stack) and `/contact` (the staff email pattern). `evidence/ct-search.txt` is a certificate transparency search of 22 certificates, newest first, with three header lines and the columns `logged expires names issuer`: the apex, `www`, `mail` and `vpn` renew every two months, `test` had one certificate in March 2025 and is no longer in DNS, and `staging-old` had one in January 2025 but still resolves to `192.0.2.30`. Add `host="web01"` to start on the shop's web server. The validator runs every suggested command and rejects ones the lab cannot do or that hit a missing file or an unknown host. Type `help` in any terminal for the command list.

| Machine | Address | What is there |
| --- | --- | --- |
| `lab-ws` (start here) | `10.10.0.5` | `~/scope.txt`, `~/roe.txt`, `~/notes.txt`, `~/evidence/` (`auth.log`, `access.log`, `alerts.json`, `flows.csv`, `inventory.csv`, `ct-search.txt`, `suspicious-sms.txt`, `dns.log`, `dhcp-leases.csv`, `intel-bulletin.txt`, `admin-2026-03-04.log`, `orders-api.log`, and Saturday's `web-0307.csv` and `access-0307.log`), `~/test-accounts.txt` (Zainab's two test accounts for access-control tests, with their shop and staging session cookies), `/var/lib/dhcp/dhclient.leases`, `~/downloads/` (`pos-update.bin`, its `.sha256`, and a tampered `pos-update-mirror.bin`) |
| `web01` / `shop.tundemart.internal` | `10.10.0.21` | The shop server. Reach it with `ssh web01`, leave with `exit`. Planted findings: see section 2. `/etc/nginx/sites-enabled/shop` holds the `ssl_protocols TLSv1 TLSv1.1 TLSv1.2;` line; `/etc/ssl/certs/shop.crt` is a real certificate chain matching what `s_client` shows, and `/etc/ssl/private` is locked (`root:ssl-cert`, mode 710), the model for how a key should be kept. `sudo` is allowed for `ufw`, `tcpdump` and `systemctl status` only. The firewall starts with 22, 80, 443, 3306 and 8080 open to everyone, default deny incoming and allow outgoing. `ufw` understands `status`, `status verbose` (which shows the default policies) and `status numbered`; `allow`, `deny` and `limit` with `PORT[/PROTO]`, `from ADDR`, `from ADDR to any port N [proto P]` and `out to ADDR [port N [proto P]]`; `insert N RULE`; `delete RULE`; and `default allow|deny|reject incoming|outgoing`. Each terminal block starts from those first rules, so a lesson's changes do not carry over to its next block. `apt list --upgradable` shows four security updates whose versions match Ubuntu's real notices: `openssh-server` `1:8.9p1-3ubuntu0.1` to `0.10` (USN-6859-1, CVE-2024-6387, regreSSHion) and `sudo` `1.9.9-1ubuntu2.1` to `2.4` (includes USN-5811-1, CVE-2023-22809); `nmap -sV` shows staging already on `3ubuntu0.10` and the database server on `3ubuntu0.1`. `id USER` works for the accounts in `/etc/passwd` (`chidi` is in the `sudo` group). `find / -perm -4000 -type f` lists Ubuntu's usual SUID programs plus `/opt/tools/logviewer`, which the lab does not run (rule 5: it would open `/etc/shadow` as readily as a log); `find / -perm -o+w` lists `/tmp/.cache`, its `update.sh`, `/usr/local/bin/backup.sh` and `/var/www/html/uploads`. The order API `/api/orders/N` (Module 11) answers `401` without a session cookie and gives either test order (10561, 10562) to either test account: the IDOR, shown safely. Real orders 10001 to 10560 stop the request under rule 5, and other numbers give `404`. Staging gives each test account only its own order and `404` for the other. Test data uses invented names and the phone numbers `0800 555 0101` and `0800 555 0102`; never put real-looking customer details in the lab. |
| `staging.tundemart.internal` | `10.10.0.22` | Hardened copy of the shop (for `curl`, `nmap`): HTTP redirects to HTTPS, full security headers, safe cookies, an exact CORS allowlist (`https://www.tundemart.example`) and `400` instead of SQL errors. Staging's `/login` form carries a hidden `csrf_token` field (`HQBD-Qak9acSs4dQoL5rY7Mp56wtZ1gL`): a `POST` without that token and the matching cookie (`-b "session=7c1f9e04a2b86d35f0e1c7a9b4d25e68"`) gets `403 CSRF check failed`, and one with both gets the normal wrong-password page. The live shop's login has no token. Both sites' `/api/products?id=N` know products 1 to 7 (5 is `Mama's Kitchen palm oil (1 L)`, with an apostrophe; 7 is `Long grain rice (50 kg)` at ₦78,000, the price forged on 4 March); any other number is a `404`. On the live shop, a non-number id gives a `500` with a MySQL syntax error, except an always-true test such as `3%20OR%201=1`, which returns product 1 (the first row, as the shop's `fetchone()` would), while `3%20OR%201=2` returns product 3. Query values may contain `=`; only the first `=` separates the name from the value. |
| `db.tundemart.internal` | `10.10.0.31` | Database server (ports 22 and 3306) |
| `files.tundemart.internal` | `10.10.0.41` | Old Windows file server (FTP, SMB, remote desktop) |
| `pos`, `gw` | `10.10.0.50`, `10.10.0.1` | **Out of scope.** Active tools refuse them, and say why. |
| `tundemart.example` | `192.0.2.x` | Public DNS and WHOIS (passive look-ups are fine). `www` (`.10`) answers `curl`; `mail` (`.20`) and `vpn` (`.40`) exist; `staging-old` (`.30`) is the forgotten server, outside the scope, so active tools refuse it and say to report it. |

Addresses outside the lab use documentation ranges (`192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`), which are reserved for examples and never belong to a real person. The lab clock reads Thu 12 March 2026, 09:15 WAT.

When a lesson gives the same evidence to Python, copy the file text from `labshell.js` into a `%% file` block, so the terminal and the code always agree. `LAB_FILES` holds every file a lesson may copy, including `scope.txt` and `roe.txt`.

## 4. Lesson shape

Each lesson: a short story opening, four to six `##` sections, a `## Your turn` section with three exercises (warm-up, standard, "Challenge: ..."), and `## What you learned` (four to seven bullets). Aim for 1,000 to 1,500 words of prose, six or more runnable Python examples, two or three inline questions of mixed types, and at least one lab terminal when the topic has a command-line side. Use the **redteam** and **blueteam** callouts to show both sides of an idea: how an attacker would think about it, and how a defender closes it. Explain every new word in plain English the first time, with an everyday comparison where it helps, and say where the comparison stops being accurate.

Safety rule for content: teach how attacks work at the level a defender needs to recognise and stop them, always inside the lab or in local Python, always with permission. Never give steps for attacking a real system.

## 5. Modules

**Foundations**

1. **The Security Mindset** (game: Scope Guard). What security protects (confidentiality, integrity, availability), assets, threats, vulnerabilities and risk; ethics, the law, written permission, scope and rules of engagement; attack surfaces and trust boundaries; working safely with notes and a method.
2. **Linux Command Line for Security** (Permission Auditor). Files and folders, paths, reading files; users, groups and permissions (`ls -l`, `chmod`, octal modes); pipes, `grep`, `sort`, `uniq`, `cut`, `awk` on logs; processes, services, ports and `ssh`.
3. **Networking Essentials** (Packet Router). Layers and packets (TCP/IP), TCP and UDP; IPv4 addresses, private ranges and CIDR subnets (Python `ipaddress`); ports, services and scanning in scope; DNS, DHCP and ARP.

**Web and crypto**

4. **HTTP and Web Anatomy** (Header Inspector). Requests, methods and status codes; headers and security headers; cookies, sessions and cookie flags; origins, the same-origin policy and CORS.
5. **Python for Security Automation** (Log Triage Bot). Parsing logs; regular expressions for indicators; JSON alerts; turning checks into small functions that return findings.
6. **Cryptography Basics** (Integrity Vault). Hashes and file integrity; symmetric encryption, encoding versus encryption, HMAC; public keys, signatures and certificates; TLS and common mistakes (weak randomness, keys in files, old protocol versions).

**Assessment**

7. **Reconnaissance and OSINT** (Surface Mapper). Passive versus active recon and its ethics; DNS records and certificate transparency; asset inventory and shadow IT; checking scope before touching anything.
8. **Vulnerability Analysis and Triage** (Triage Queue). CVEs and affected versions; CVSS and severity bands; misconfigurations versus software bugs; prioritising fixes.
9. **Web Injection and SQLi Defence** (Query Shield). Why injection happens (data treated as code); SQL injection in a local SQLite database and parameterised queries; command and template boundaries; strict allowlist validation.

**Defence**

10. **Client-Side Web Defence** (CSP Builder). Output encoding and cross-site scripting; CSRF and tokens; clickjacking and frame protections; Content Security Policy.
11. **Authentication and Access Control** (Gatekeeper). Salted, slow password hashing; broken access control (IDOR); sessions and JWTs; MFA (TOTP), roles and offboarding.
12. **Network Defence and Traffic Analysis** (Firewall Engine). Reading flows and captures; firewall rules and default deny; IDS and IPS, signatures and false positives; spotting exfiltration.

**Operations**

13. **System Hardening and Least Privilege** (Baseline Verifier). The roads to root (accounts that can log in, sudo, SUID programs such as `logviewer`) and the checks that prove each is closed; SSH keys, fingerprints and safe settings changes; closing forgotten services, risky cron jobs and dangerous file permissions; patching in a safe cycle; a baseline that catches drift. The learner plans the fixes; Chidi applies them after Module 14's incident response says the server may be changed.
14. **SOC Logging and Incident Response** (Timeline Builder). Central logging and timelines; alert triage; the attack lifecycle; containment, recovery and blameless post-incident reviews.
15. **Capstone: an Authorised Security Engagement** (Final Audit). Plan the assessment; correlate findings across network, host, web and logs into one story; write an executive summary for Tunde and technical findings for Chidi; verify the fixes and plan the next steps of a security career.
