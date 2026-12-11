---
title: "Clickjacking: Stolen Clicks"
---
Chidi is pleased with himself. Every form on the shop now carries a secret token. "Forged forms are finished," he says. "Nobody can change a price without the token."

Amara asks a good question: "What if the attacker doesn't forge the form, but gets Zainab to press the real Save button herself?"

That attack exists. It is called **clickjacking**: an attacker's page shows the victim one thing and quietly puts your page on top, invisible, so the victim's click lands on your button. Because the click happens on your real page, the token is there, the cookie is there, and every check passes. In this lesson you will see how a click is stolen, learn what "the same origin" means, and stop the attack with one response header.

## How a click gets stolen

Web pages can show other web pages inside them, in a box called an **iframe** (inline frame). Maps, videos and payment forms are often shown this way. An attacker's page can load TundeMart's product admin page in an iframe and then use **CSS**, the language that controls how pages look, to make it invisible and move it into position:

```html
<button>Claim your free bag of rice</button>
<iframe src="https://shop.tundemart.internal/admin/products/7"
        style="opacity: 0; position: absolute; top: 195px; left: 90px; z-index: 2"></iframe>
```

`opacity: 0` makes the frame completely transparent. `position`, `top` and `left` place the shop's "Delete product" button exactly over the decoy button, and `z-index: 2` puts the frame on the layer above. The browser decides where a click goes by what is on top, not by what is visible. Here is a small model of that rule:

```python run
# Each layer: (name, left, top, width, height, z, opacity)
layers = [
    ("decoy button 'Claim your free rice'", 100, 200, 160, 40, 1, 1.0),
    ("shop's 'Delete product' button, in an invisible frame", 90, 195, 180, 50, 2, 0.0),
]

def covers(layer, x, y):
    name, left, top, width, height, z, opacity = layer
    return left <= x < left + width and top <= y < top + height

def seen_at(x, y):
    shown = [l for l in layers if covers(l, x, y) and l[6] > 0]
    return max(shown, key=lambda l: l[5])[0] if shown else "nothing"

def clicked_at(x, y):
    hit = [l for l in layers if covers(l, x, y)]
    return max(hit, key=lambda l: l[5])[0] if hit else "nothing"

x, y = 180, 220
print("Zainab sees:   ", seen_at(x, y))
print("Her click hits:", clicked_at(x, y))
```

`max(..., key=lambda l: l[5])` picks the layer with the highest `z`, the one on top. `seen_at()` ignores layers with no opacity; `clicked_at()` does not. The difference between those two answers is the whole attack.

## Stolen clicks in the wild

The name "clickjacking" (click plus hijacking) was coined in 2008 by Jeremiah Grossman and Robert Hansen. Their example was alarming: the settings page of Adobe's Flash Player could be framed invisibly, so a visitor who thought they were playing a game could switch on their own webcam and microphone for the attacker.

On 12 February 2009 it spread across Twitter. Tweets saying "Don't Click" linked to a page with a single button labelled "Don't Click". Over it sat Twitter's own page, invisible, with the same message typed into the status box. Every logged-in user who clicked the button posted the link to their followers, who clicked it in turn. The page did nothing worse, but it showed how fast a stolen click can spread, and Twitter hurried out a fix the same day.

Modern browsers have made the classic version harder. A page from another site shown in a frame often does not get its login cookie: `SameSite=Lax` keeps it out (the table in the previous lesson), and some browsers give framed pages a separate cookie jar. Then the framed shop shows its login page, and there is nothing useful to click. You cannot rely on that, though. It depends on each browser and on cookie settings, some sites need their cookies inside frames, and plenty of buttons do harm without a login. The real fix is to tell the browser that your page must not be framed at all.

%% question q-click-token | choice
Chidi's new anti-forgery tokens do not stop clickjacking. Why not?
%% choice correct
The click lands on the real shop page, which already contains the correct token
%% choice
Clickjacking only works against pages with no login
%% choice
The invisible frame removes the token before the form is sent
%% choice
Tokens only protect `GET` requests
%% explain
A token proves that a request came from a form the shop itself sent. In clickjacking it did: the shop's own page is inside the frame, token and all, and the victim really clicks its button. Only stopping the page from being framed helps.
%% end

## Origins again: what "the same origin" means

The headers in the next section talk about "the same origin", so here is a quick refresher from Module 4. An **origin** is three things together: the scheme (`http` or `https`), the host name and the port. Two addresses have the same origin only if all three match:

```python run
from urllib.parse import urlsplit

def origin_of(url):
    parts = urlsplit(url)
    port = parts.port or {"http": 80, "https": 443}[parts.scheme]
    return (parts.scheme, parts.hostname, port)

page = "https://shop.tundemart.internal/admin/products"
for parent in ["https://shop.tundemart.internal/admin",
               "http://shop.tundemart.internal/admin",
               "https://staging.tundemart.internal/",
               "https://shop.tundemart.internal:8443/",
               "https://rice-prices-ng.example/march"]:
    same = origin_of(parent) == origin_of(page)
    print(f"{parent:45} same origin: {same}")
```

`urlsplit()` already gave you the scheme in the previous lessons; `.hostname` and `.port` are two more of its parts. When no port is written, `http` means 80 and `https` means 443. The path (everything after the host) does not count, so every page on the shop shares one origin, while plain `http`, a different port or even TundeMart's own staging server count as strangers. The same-origin policy uses exactly this test.

## The fix: say who may frame your page

Module 4's header audit found the shop missing `X-Frame-Options`. Here is what it, and its modern replacement, are for. Two response headers tell the browser whether a page may appear inside a frame:

- **`Content-Security-Policy: frame-ancestors ...`** lists who may frame the page. `'none'` means nobody, `'self'` means pages from the same origin, and you can add exact origins such as `https://lagosfood.example`. The browser checks every page above yours, not only the one directly above it.
- **`X-Frame-Options`** is the older header: `DENY` (nobody) or `SAMEORIGIN` (the same origin only).

When a page sends both, browsers follow `frame-ancestors`, because the standard says it replaces `X-Frame-Options`. Sending both still helps very old browsers. Compare the two servers:

```shell sim label="Analyst workstation"
curl -sI https://staging.tundemart.internal/ | grep -i "frame"
curl -sI http://shop.tundemart.internal/ | grep -i -E "frame|content-security"
```

Staging says no to every frame, twice. The shop prints nothing at all (`grep` finds no matching header), so any website may frame it.

To check many pages, turn what `curl -I` prints into a Python dictionary. Header names ignore capital letters, so store them in lower case:

```python run
SHOP = """HTTP/1.1 200 OK
Server: nginx/1.18.0 (Ubuntu)
Content-Type: text/html; charset=utf-8
Set-Cookie: session=4f2a9c1e7b; Path=/"""

STAGING = """HTTP/1.1 200 OK
Server: nginx
Content-Type: text/html; charset=utf-8
Content-Security-Policy: default-src 'self'; script-src 'self'; frame-ancestors 'none'
X-Frame-Options: DENY"""

def parse_headers(text):
    headers = {}
    for line in text.splitlines()[1:]:
        name, _, value = line.partition(":")
        headers[name.strip().lower()] = value.strip()
    return headers

for name, text in [("shop", SHOP), ("staging", STAGING)]:
    headers = parse_headers(text)
    protected = "frame-ancestors" in headers.get("content-security-policy", "") or "x-frame-options" in headers
    print(f"{name:8} frame protection: {protected}")
    print("         headers:", ", ".join(sorted(headers)))
```

`splitlines()[1:]` skips the status line. `partition(":")` splits at the **first** colon only and returns three parts (the `_` collects the colon itself). That matters, because header values often contain colons of their own, as in `https://lagosfood.example`.

Here is the rule a browser follows, written in Python:

```python run
def frame_rule(headers):
    """Who may show this page inside a frame? CSP's frame-ancestors wins over X-Frame-Options."""
    for part in headers.get("Content-Security-Policy", "").split(";"):
        words = part.split()
        if words and words[0].lower() == "frame-ancestors":
            return "frame-ancestors: " + " ".join(words[1:])
    xfo = headers.get("X-Frame-Options", "").strip().upper()
    if xfo == "DENY":
        return "X-Frame-Options: no site"
    if xfo == "SAMEORIGIN":
        return "X-Frame-Options: only the same origin"
    return "anyone may frame it"

shop = {"Server": "nginx/1.18.0 (Ubuntu)"}
staging = {"Content-Security-Policy": "default-src 'self'; script-src 'self'; frame-ancestors 'none'",
           "X-Frame-Options": "DENY"}
partner = {"Content-Security-Policy": "frame-ancestors 'self' https://lagosfood.example",
           "X-Frame-Options": "DENY"}
old = {"X-Frame-Options": "ALLOW-FROM https://lagosfood.example"}

for name, headers in [("shop", shop), ("staging", staging), ("partner page", partner), ("old header", old)]:
    print(f"{name:13} {frame_rule(headers)}")
```

A **Content Security Policy** (CSP) is a list of rules separated by semicolons; the next lesson covers the rest of it. The "partner page" sends `X-Frame-Options: DENY` as well, but `frame-ancestors` wins, so its partner may still frame it. The last line shows a trap: `ALLOW-FROM` was an old way to name one allowed site, and modern browsers ignore any `X-Frame-Options` header that uses it, leaving the page unprotected.

Lagos Food, a delivery partner, wants to show TundeMart's product list on its own site. Chidi can allow that for the product list page alone:

```python run
def may_frame(sources, page_origin, parent_origin):
    """Apply a frame-ancestors list to one parent page (a simplified model)."""
    for source in sources:
        if source == "'self'" and parent_origin == page_origin:
            return True
        if source == parent_origin:
            return True
    return False

page = "https://shop.tundemart.internal"
policies = [["'none'"], ["'self'"], ["'self'", "https://lagosfood.example"]]
print(f"{'Parent page':34}{'none':8}{'self':8}self + partner")
for parent in [page, "https://lagosfood.example", "https://rice-prices-ng.example"]:
    answers = ["yes" if may_frame(sources, page, parent) else "no" for sources in policies]
    print(f"{parent:34}{answers[0]:8}{answers[1]:8}{answers[2]}")
```

The price list page from Wednesday's attack is refused under every policy. The admin pages should use `'none'`: nobody has a good reason to frame them.

%% blueteam Set it once, for the whole site
Chidi should not add the headers page by page, because the page he forgets is the one that gets framed. In nginx, two lines in the server's configuration cover every response, and `always` includes error pages: `add_header Content-Security-Policy "frame-ancestors 'none'" always;` and `add_header X-Frame-Options "DENY" always;`. Pages that must be framed, such as the partner list, get their own, wider rule.
%% end

%% question q-click-order | order
Put the lines in order so the program prints the sources in the policy's `frame-ancestors` rule. One line does not belong.
%% lines
policy = "default-src 'self'; frame-ancestors 'none'"
parts = [p.strip() for p in policy.split(";")]
rule = [p for p in parts if p.startswith("frame-ancestors")][0]
print(rule.split()[1])
%% distractors
parts = policy.split(",")
%% expected
'none'
%% explain
The policy must exist before it is split, the rules are separated by semicolons, and the `frame-ancestors` rule is found before its second word is printed. A comma does not separate rules in a Content Security Policy.
%% end

## Things that do not work

**Frame-busting scripts.** Before these headers existed, sites added JavaScript that jumped out of any frame, as Twitter did in 2009:

```javascript
if (window.top !== window.self) { window.top.location = window.self.location; }
```

Attackers learned to defeat it. An iframe with a `sandbox` attribute, for example, can be forbidden from moving the page around it, so the script fails silently. Use the headers.

**Setting the rules in the page.** HTML lets a page include some headers as `<meta http-equiv="...">` tags, but browsers ignore both `X-Frame-Options` and `frame-ancestors` there. They only work as real response headers.

**Confirming with a click.** "Are you sure?" with a second button only means the attacker positions a second invisible button. A confirmation that needs typing, such as the product's name or the password, is much harder to steal.

## Beyond frames

%% redteam DoubleClickjacking
At the end of 2024, researcher Paulos Yibelo described an attack with no frame at all. The attacker's page opens a small window asking for a double-click, as if proving you are human. The first click closes the small window; in that moment, the page behind it has been swapped for the real target, such as a page asking you to grant an app access to your account, and the second click lands on its "Allow" button. Frame headers and SameSite cookies cannot stop it, because nothing is framed and the target is a normal page.
%% end

The suggested defence for that attack is the same idea as typed confirmations: keep the most dangerous buttons disabled until the page sees real activity on it, such as the mouse moving over the page or a key being pressed. In a browser this is a few lines of JavaScript; here is the same rule in Python, with each event as a pair of a name and the seconds since the page appeared:

```python run
def allow_dangerous_click(events):
    """Allow the click only if the mouse moved or a key was pressed on this page first."""
    for kind, seconds in events:
        if kind in ("mousemove", "keydown"):
            return True
        if kind == "click":
            return False
    return False

zainab = [("mousemove", 0.4), ("mousemove", 0.6), ("click", 1.2)]
double_clickjack = [("click", 0.02)]
print("Zainab moves the mouse, then clicks:", allow_dangerous_click(zainab))
print("A click 20 ms after the page appears:", allow_dangerous_click(double_clickjack))
```

A real person's hand moves the mouse across a page before clicking. A swapped-in page receives a click before anything else has happened on it. The attack also teaches a pattern worth remembering: every defence in this module closes one route, and attackers look for the next. Layers keep you safe while they search.

%% question q-click-headers | multi
Which of these protect the shop's admin pages from being framed by another website?
%% choice correct
The response header `Content-Security-Policy: frame-ancestors 'none'`
%% choice correct
The response header `X-Frame-Options: DENY`
%% choice
The tag `<meta http-equiv="X-Frame-Options" content="DENY">` inside the page
%% choice
The response header `X-Frame-Options: ALLOW-FROM https://shop.tundemart.internal`
%% choice
An anti-forgery token in every form
%% explain
Both real response headers stop framing, and `frame-ancestors` wins if both are sent. Browsers ignore `X-Frame-Options` in a meta tag, and modern browsers ignore a header that uses `ALLOW-FROM`. A token does nothing here, because the victim clicks the real form.
%% end

## Your turn

%% exercise ex-click-xfo | Read an X-Frame-Options header
Write `xfo_verdict(value)` for the value of an `X-Frame-Options` header. Ignore spaces around it and capital letters. Return `"blocked"` for `DENY`, `"same origin only"` for `SAMEORIGIN`, and `"not protected"` for anything else, including `ALLOW-FROM ...` and an empty value.
%% starter
def xfo_verdict(value):
    # Tidy the value, then compare it
    pass
%% solution
def xfo_verdict(value):
    value = value.strip().upper()
    if value == "DENY":
        return "blocked"
    if value == "SAMEORIGIN":
        return "same origin only"
    return "not protected"
%% tests
expect(xfo_verdict("DENY"), "blocked", "DENY")
expect(xfo_verdict(" sameorigin "), "same origin only", "spaces and small letters")
expect(xfo_verdict("ALLOW-FROM https://lagosfood.example"), "not protected", "ALLOW-FROM is ignored by modern browsers")
expect(xfo_verdict(""), "not protected", "no header")
expect(xfo_verdict("Deny"), "blocked", "mixed capitals")
%% hint
`value.strip().upper()` removes the spaces and turns `sameorigin` into `SAMEORIGIN`.
%% hint
Two `if` tests return the two protected answers; everything else falls through to `"not protected"`.
%% end

%% exercise ex-click-protect | Add the protection without breaking a policy
Write `protect(headers)`. It takes a dictionary of response headers and returns it with clickjacking protection added:

- If there is no `"Content-Security-Policy"`, set it to `"frame-ancestors 'none'"`.
- If there is one without a `frame-ancestors` rule, add `"; frame-ancestors 'none'"` to the end of it.
- If it already has a `frame-ancestors` rule, leave it unchanged.
- In every case, set `"X-Frame-Options"` to `"DENY"` unless it is already present.
%% starter
def protect(headers):
    csp = headers.get("Content-Security-Policy")
    # Add frame-ancestors 'none' to the policy, then X-Frame-Options
    return headers
%% solution
def protect(headers):
    csp = headers.get("Content-Security-Policy")
    if csp is None:
        headers["Content-Security-Policy"] = "frame-ancestors 'none'"
    elif "frame-ancestors" not in csp:
        headers["Content-Security-Policy"] = csp + "; frame-ancestors 'none'"
    if "X-Frame-Options" not in headers:
        headers["X-Frame-Options"] = "DENY"
    return headers
%% tests
expect(protect({}), {"Content-Security-Policy": "frame-ancestors 'none'", "X-Frame-Options": "DENY"}, "no headers at all")
expect(protect({"Content-Security-Policy": "default-src 'self'"}), {"Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'", "X-Frame-Options": "DENY"}, "an existing policy keeps its rules")
partner = {"Content-Security-Policy": "frame-ancestors 'self' https://lagosfood.example", "X-Frame-Options": "SAMEORIGIN"}
expect(protect(dict(partner)), partner, "a page that already has its own rule is left alone")
expect(protect({"Server": "nginx"})["Server"], "nginx", "other headers are kept")
%% hint
`headers.get("Content-Security-Policy")` is `None` when the header is missing, so test for that first, then use `"frame-ancestors" not in csp`.
%% hint
For the last rule, `if "X-Frame-Options" not in headers:` before setting it to `"DENY"`.
%% end

%% exercise ex-click-frame | Challenge: may this page be framed?
Write `may_frame(headers, page_origin, parent_origin)` and return `True` if a browser would let the page appear in a frame on the parent page, using these rules:

- If `"Content-Security-Policy"` has a `frame-ancestors` rule, use only that rule (ignore `X-Frame-Options`). `'self'` allows the page's own origin, an exact origin allows that origin, and `'none'` allows nothing.
- Otherwise, if `"X-Frame-Options"` is `DENY` (any capitals), return `False`; if it is `SAMEORIGIN`, allow only the page's own origin.
- Otherwise return `True`.
%% starter
def may_frame(headers, page_origin, parent_origin):
    for part in headers.get("Content-Security-Policy", "").split(";"):
        words = part.split()
        if words and words[0].lower() == "frame-ancestors":
            sources = words[1:]
            # Decide using only these sources
            pass
    # No frame-ancestors rule: look at X-Frame-Options
    pass
%% solution
def may_frame(headers, page_origin, parent_origin):
    for part in headers.get("Content-Security-Policy", "").split(";"):
        words = part.split()
        if words and words[0].lower() == "frame-ancestors":
            sources = words[1:]
            if "'self'" in sources and parent_origin == page_origin:
                return True
            return parent_origin in sources
    xfo = headers.get("X-Frame-Options", "").strip().upper()
    if xfo == "DENY":
        return False
    if xfo == "SAMEORIGIN":
        return parent_origin == page_origin
    return True
%% tests
shop = "https://shop.tundemart.internal"
partner = "https://lagosfood.example"
evil = "https://rice-prices-ng.example"
expect(may_frame({}, shop, evil), True, "no headers: anyone may frame it")
expect(may_frame({"X-Frame-Options": "deny"}, shop, shop), False, "DENY refuses even the same origin")
expect(may_frame({"X-Frame-Options": "SAMEORIGIN"}, shop, shop), True, "SAMEORIGIN allows its own pages")
expect(may_frame({"X-Frame-Options": "SAMEORIGIN"}, shop, evil), False, "SAMEORIGIN refuses other sites")
both = {"Content-Security-Policy": "frame-ancestors 'self' https://lagosfood.example", "X-Frame-Options": "DENY"}
expect(may_frame(both, shop, partner), True, "frame-ancestors wins over X-Frame-Options")
expect(may_frame(both, shop, evil), False, "a site not on the list")
expect(may_frame({"Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'"}, shop, shop), False, "'none' allows nothing")
expect(may_frame({"Content-Security-Policy": "default-src 'self'"}, shop, evil), True, "a policy without frame-ancestors does not protect")
%% hint
Inside the loop, `return True` when `'self'` is listed and the two origins match; otherwise `return parent_origin in sources`. `'none'` never equals an origin, so it allows nothing.
%% hint
After the loop, tidy `X-Frame-Options` with `.strip().upper()` and handle `DENY` and `SAMEORIGIN`; everything else returns `True`.
%% end

## What you learned

- **Clickjacking** loads your page in an invisible **iframe** over a decoy, so the victim's real click lands on your button. Tokens and cookies cannot help, because the click and the form are genuine.
- An **origin** is the scheme, host and port together. Browsers use it for the same-origin policy and for `'self'`.
- **`Content-Security-Policy: frame-ancestors`** says who may frame a page: `'none'`, `'self'` or exact origins. **`X-Frame-Options: DENY`** or `SAMEORIGIN` is the older header; when both are sent, `frame-ancestors` wins.
- `ALLOW-FROM`, `<meta>` tags and frame-busting scripts do not protect a page. Set the headers for the whole site, with a wider rule only where framing is needed.
- Attacks such as **DoubleClickjacking** avoid frames altogether, so dangerous actions also deserve typed confirmations or buttons that wait for real activity on the page.
