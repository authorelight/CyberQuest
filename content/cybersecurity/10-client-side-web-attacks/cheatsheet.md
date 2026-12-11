---
title: "Client-Side Web Defence: cheat sheet"
---
## Words

| Word | Meaning |
| --- | --- |
| XSS (cross-site scripting) | outside text included in a page as HTML, so the browser runs a stranger's script |
| Reflected / stored / DOM-based | script in the link / saved by the site / added by the page's own JavaScript |
| Escaping, entity | replacing `<` `>` `&` `"` `'` with `&lt;` `&gt;` `&amp;` `&quot;` `&#x27;` |
| CSRF (cross-site request forgery) | another website makes a logged-in browser send a request it never meant |
| Anti-forgery token | random secret per session, in every form, checked on every change |
| Origin | scheme + host + port; the path does not count |
| Same-origin policy | pages may **send** requests anywhere but **read** answers only from their own origin |
| Clickjacking | your page in an invisible frame over a decoy, so the victim's click lands on your button |
| CSP (Content Security Policy) | a header listing where a page's scripts, images and connections may come from |
| Directive, source | one rule of a policy (`script-src`), and a place it allows (`'self'`) |
| Nonce | "number used once": a random value per response that lets one inline script run |
| Report-only | `Content-Security-Policy-Report-Only`: reports what would be blocked, blocks nothing |

## Where text lands

| Place | Example | What to do |
| --- | --- | --- |
| Between tags | `<b>TEXT</b>` | `html.escape()` |
| Attribute | `<input value="TEXT">` | `html.escape()` (quotes too), value always in double quotes |
| Link | `<a href="TEXT">` | allow only `http`/`https`, then escape |
| JavaScript | `el.innerHTML = TEXT` | use `el.textContent` instead |
| Inside `<script>` | `var x = TEXT` | avoid; put the data in an escaped attribute |

Escape at **output**, not when storing. Template engines escape for you until someone uses `|safe` or `mark_safe()`.

## Cookie flags

| Flag | Stops |
| --- | --- |
| `HttpOnly` | page scripts reading the cookie (limits XSS damage, does not fix XSS) |
| `Secure` | the cookie travelling over plain HTTP |
| `SameSite=Lax` | the cookie going with other sites' form posts, frames and background requests; still sent when someone follows a link |
| `SameSite=Strict` | the cookie going with anything another site starts, links included |
| no SameSite | Chrome and Edge: treated as `Lax`; Firefox: sent everywhere. Always set it yourself |

## Stopping forged requests

1. Anti-forgery token in every form, compared with `hmac.compare_digest()`; refuse empty tokens.
2. `SameSite=Lax` (or `Strict`) on the session cookie.
3. Refuse changes whose `Sec-Fetch-Site` is not `same-origin` or whose `Origin` is another site.
4. Never change anything with `GET`.
5. Extra checks for unusual changes (a second person, the password again).
6. Fix XSS first: a script on your own page can read the token.

## Frames

| Header | Meaning |
| --- | --- |
| `Content-Security-Policy: frame-ancestors 'none'` | no site may frame the page (wins over `X-Frame-Options`) |
| `frame-ancestors 'self' https://partner.example` | own origin plus one named partner |
| `X-Frame-Options: DENY` / `SAMEORIGIN` | older header: nobody / own origin |

Do not work: `X-Frame-Options: ALLOW-FROM` (header ignored), either rule in a `<meta>` tag, frame-busting JavaScript. nginx: `add_header X-Frame-Options "DENY" always;`

## Content Security Policy

| Directive | Controls |
| --- | --- |
| `default-src` | fallback for scripts, styles, images, connections, plug-ins |
| `script-src` | scripts; `'self'` blocks inline scripts and `on...=` attributes |
| `connect-src` / `form-action` | where scripts may send data / where forms may go |
| `object-src 'none'` / `base-uri 'none'` | close old plug-in and `<base>` tricks |
| `frame-ancestors` | who may frame the page (no fallback) |

| Source | Meaning |
| --- | --- |
| `'self'` | the page's own origin |
| `https://js.payments.example` | exactly that origin |
| `'nonce-R4nd0m'` | inline scripts carrying `nonce="R4nd0m"` (new every response) |
| `'sha256-...'` | an inline script with exactly that text |
| `'unsafe-inline'`, `*`, `https:`, `data:` | too loose for scripts: avoid |

Roll out: report-only, read the reports, fix or allow each one, then enforce and keep reporting.

## Lab commands

```shell sim label="Analyst workstation"
curl -s "http://shop.tundemart.internal/search?q=%3Cscript%3Ealert(1)%3C/script%3E"
curl -sI https://staging.tundemart.internal/ | grep -i -E "set-cookie|content-security|frame"
grep "price" evidence/admin-2026-03-04.log
curl -s https://staging.tundemart.internal/login
```

## Python patterns

```python
import base64, hashlib, hmac, html, secrets
from http.cookies import SimpleCookie
from urllib.parse import urlsplit

print(html.escape('<b>"Hi" & bye</b>'))              # &lt;b&gt;&quot;Hi&quot; &amp; bye&lt;/b&gt;
print(urlsplit(" JavaScript:alert(1)".strip()).scheme)  # javascript

jar = SimpleCookie()
jar.load("session=7c1f9e04; Path=/; HttpOnly; Secure; SameSite=Lax")
print(bool(jar["session"]["httponly"]), jar["session"]["samesite"])   # True Lax

token = secrets.token_urlsafe(32)                    # anti-forgery token or nonce
print(hmac.compare_digest(token, token))             # True; refuse empty tokens first

policy = {}
for part in "default-src 'self'; frame-ancestors 'none'".split(";"):
    words = part.split()
    if words and words[0].lower() not in policy:     # browsers keep the first copy
        policy[words[0].lower()] = words[1:]
print(policy.get("script-src", policy.get("default-src")))   # ["'self'"] (the fallback)

digest = hashlib.sha256("showBasket()".encode()).digest()
print("'sha256-" + base64.b64encode(digest).decode() + "'")   # a hash source for CSP
```
