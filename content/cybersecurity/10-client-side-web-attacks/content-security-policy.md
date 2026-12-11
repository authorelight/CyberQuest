---
title: "Content Security Policy: A Guest List for Scripts"
---
Chidi has escaped the search page, added tokens to every form and set the frame headers. Module 4 listed `Content-Security-Policy` among the security headers the shop lacks; now it is time to understand it. Chidi still has a worry: "The shop has sixty pages. What if I missed one?" He also has plans. Next month the checkout will load a script from a payment provider, so customers can pay by card.

Both point to the same tool. A **Content Security Policy** (CSP) is a response header that gives the browser a guest list: which scripts, images, styles and connections this page is allowed to use. Anything not on the list is refused, even if an attacker manages to get it into the page. Escaping is the lock on each door; CSP is the guard at the gate who checks every visitor against the list.

In this lesson you will read staging's policy, see why it would have stopped the 09:07 probe on its own, handle the small scripts a page needs, build a policy for the shop and roll it out without breaking anything.

## A guest list for the browser

You met the policy's last rule, `frame-ancestors`, in the previous lesson. Here is all of staging's policy:

```shell sim label="Analyst workstation"
curl -sI https://staging.tundemart.internal/ | grep -i "content-security"
curl -sI https://www.tundemart.example/ | grep -i "content-security"
```

The public website sends no policy at all. A policy is a list of **directives** separated by semicolons. Each directive is a name followed by its **sources**, the places it allows:

```python run
def parse_csp(header):
    policy = {}
    for part in header.split(";"):
        words = part.split()
        if words:
            policy[words[0].lower()] = words[1:]
    return policy

staging = "default-src 'self'; script-src 'self'; frame-ancestors 'none'"
for directive, sources in parse_csp(staging).items():
    print(f"{directive:16} {sources}")
```

- `default-src 'self'`: by default, everything (scripts, images, styles, fonts, connections) must come from the page's own origin.
- `script-src 'self'`: scripts must be files from the page's own origin. This rule is the important one.
- `frame-ancestors 'none'`: no website may frame the page.

Keywords such as `'self'` and `'none'` are written in single quotes, which are part of the keyword; addresses are not quoted. `script-src 'self'` has a powerful side effect: scripts written **inside** the page, such as `<script>alert(1)</script>` or an `onerror=` attribute, are not files from anywhere, so they are refused. Only scripts loaded from files, like `<script src="/js/basket.js">`, run. Even if Chidi forgets to escape a page, the 09:07 probe could not run on a site with this policy.

Here is a simplified model of the browser's decision for scripts:

```python run
from urllib.parse import urlsplit

def origin(url):
    parts = urlsplit(url)
    return f"{parts.scheme}://{parts.netloc}"

def script_allowed(policy, src, page):
    sources = policy.get("script-src", policy.get("default-src"))
    if sources is None:
        return True                      # no rule at all: everything runs
    if src == "inline":
        return "'unsafe-inline'" in sources
    if "'self'" in sources and origin(src) == origin(page):
        return True
    return origin(src) in sources

policy = {"default-src": ["'self'"], "script-src": ["'self'", "https://js.payments.example"]}
page = "https://shop.tundemart.internal/checkout"
for src in ["https://shop.tundemart.internal/js/basket.js",
            "https://js.payments.example/v2/pay.js",
            "https://evil.example/steal.js",
            "inline"]:
    print(f"{src:48} {'runs' if script_allowed(policy, src, page) else 'BLOCKED'}")
```

`policy.get("script-src", policy.get("default-src"))` shows the **fallback** rule: when a policy has no `script-src`, the browser uses `default-src` instead. `.netloc` is the host with its port, if one is written. The payment provider's script is on the list, so it runs; the attacker's script and the inline script are not.

%% question q-csp-runs | choice
A page has the policy `default-src 'self'; script-src 'self'`. An attacker manages to get each of these into it. Which one runs?
%% choice correct
`<script src="/js/search.js"></script>`, a file the attacker found already on the site
%% choice
`<script>alert(1)</script>`
%% choice
`<img src=x onerror=alert(1)>`
%% choice
`<script src="https://evil.example/s.js"></script>`
%% explain
`script-src 'self'` allows script files from the page's own origin and nothing else. Inline scripts and `on...` attributes are refused, and so is a file from another site. A file already on the site still runs, which is why the files you serve must be safe too.
%% end

## The rules you will use most

| Directive | Controls | A typical value |
| --- | --- | --- |
| `default-src` | the fallback for the five rules below it | `'self'` |
| `script-src` | JavaScript files and inline scripts | `'self'` plus named providers |
| `style-src` | style sheets | `'self'` |
| `img-src` | images | `'self'` plus an image server |
| `connect-src` | where scripts may send data (`fetch`, background requests) | `'self'` plus named APIs |
| `object-src` | old plug-ins such as Flash | `'none'` |
| `form-action` | where forms may be sent (no fallback) | `'self'` |
| `frame-ancestors` | who may frame this page (no fallback) | `'none'` |
| `base-uri` | the `<base>` tag, which changes where relative addresses point (no fallback) | `'none'` |

The last three never fall back to `default-src`: a policy that leaves them out puts no limit on them at all.

Two rules on that list stop data from leaving: `connect-src` and `form-action`. A script that does run, perhaps because a trusted file was changed, still cannot send what it steals to an address that is not on the list.

%% redteam The skimmer a policy could have caught
In 2018, attackers who had broken into British Airways' systems added 22 lines to a JavaScript library that BA's own site served. On the payment page, the code copied each customer's card details and sent them to `baways.com`, an address the attackers had registered to look like BA's. About 429,000 people were affected, and the UK regulator fined BA £20 million. BA found out only when a third party told it, about two weeks after the script was changed. A `connect-src` list without `baways.com` could have blocked the sending, and the browser's violation reports could have warned BA much sooner.
%% end

## Inline scripts: nonces and hashes

Most sites have a few small inline scripts of their own, and `script-src 'self'` blocks them too. The tempting fix is `'unsafe-inline'`, which allows every inline script, including the attacker's. The name is a warning: it switches off the protection that makes CSP worth having.

The better way is a **nonce**, a "number used once": a random value the server makes fresh for every response. It goes in the policy and in each of the page's own script tags. The browser runs only inline scripts whose `nonce` attribute matches.

```python run
import secrets

def checkout_response():
    nonce = secrets.token_urlsafe(16)          # new for every response
    header = f"script-src 'self' 'nonce-{nonce}'; object-src 'none'; base-uri 'none'"
    page = f'<script nonce="{nonce}">showBasket()</script>'
    return header, page

for _ in range(2):
    header, page = checkout_response()
    print(header)
    print(page)
    print()
```

An attacker who injects `<script>` into the page cannot know the nonce, because it is chosen at the moment the page is sent and changes on the next request. That only holds if the nonce really is new every time: a nonce that is fixed, or stored in a cached page that many visitors receive, can be copied.

For a script that never changes, a **hash** works too. The policy carries the SHA-256 fingerprint (Module 6) of the script's exact text, and the browser runs an inline script only if its fingerprint matches:

```python run
import base64, hashlib

def csp_hash(script):
    digest = hashlib.sha256(script.encode("utf-8")).digest()
    return "'sha256-" + base64.b64encode(digest).decode() + "'"

print(csp_hash("showBasket()"))
print(csp_hash("showBasket() "))
print(csp_hash("showBasket()") == csp_hash("showBasket()"))
```

`.digest()` gives the 32 raw bytes of the fingerprint, and `base64.b64encode()` writes bytes as text, the form CSP expects. One extra space at the end gives a completely different hash, so the script must be byte-for-byte what the policy expects. Edit the script, and you must update the policy.

When a policy contains a nonce or a hash, modern browsers ignore `'unsafe-inline'` in the same list. Some sites send both on purpose, so that very old browsers, which do not understand nonces, still show the page.

%% question q-csp-hash | predict
SHA-256 always produces 32 bytes. What does this print?
```python
import base64, hashlib
digest = hashlib.sha256("showBasket()".encode()).digest()
print(len(digest), len(base64.b64encode(digest)))
```
%% answer
32 44
%% explain
SHA-256 fingerprints are always 32 bytes, whatever the input. Base64 writes every 3 bytes as 4 characters: 32 bytes is 10 full groups plus 2 bytes, which become 40 + 4 = 44 characters, the last one an `=` used as padding.
%% end

## Building TundeMart's policy

Chidi lists what the shop really needs: its own files, the payment provider's script, product photos from an image server, the payment provider's API for the card form, and no frames, plug-ins or `<base>` tags. Writing the policy from a dictionary keeps it readable:

```python run
needs = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "https://js.payments.example"],
    "img-src": ["'self'", "https://img.cdn.example"],
    "connect-src": ["'self'", "https://api.payments.example"],
    "form-action": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'none'"],
    "frame-ancestors": ["'none'"],
}
policy = "; ".join(name + " " + " ".join(sources) for name, sources in needs.items())
print("Content-Security-Policy:", policy)
print(len(policy), "characters")
```

`"; ".join(...)` puts a semicolon and a space between the directives, and the inner `" ".join(sources)` puts spaces between the sources. Name each provider by its exact origin. A source such as `https:` (any HTTPS address) or `*` (almost anything) looks tidy but lets an attacker load a script from any site they control.

Before Chidi sends it, check policies for the usual weak spots:

```python run
def csp_problems(header):
    policy = {}
    for part in header.split(";"):
        words = part.split()
        if words and words[0].lower() not in policy:
            policy[words[0].lower()] = words[1:]
    problems = []
    scripts = policy.get("script-src", policy.get("default-src"))
    if scripts is None:
        problems.append("nothing limits scripts")
    else:
        if "'unsafe-inline'" in scripts:
            problems.append("'unsafe-inline' lets injected scripts run")
        for loose in ("*", "https:", "http:", "data:"):
            if loose in scripts:
                problems.append(f"{loose} in script sources allows scripts from almost anywhere")
    if "object-src" not in policy and policy.get("default-src") != ["'none'"]:
        problems.append("no object-src 'none'")
    if "base-uri" not in policy:
        problems.append("no base-uri")
    if "frame-ancestors" not in policy:
        problems.append("no frame-ancestors")
    return problems

for name, header in [
    ("shop (no policy)", ""),
    ("staging", "default-src 'self'; script-src 'self'; frame-ancestors 'none'"),
    ("a quick fix", "default-src *; script-src * 'unsafe-inline'"),
]:
    print(name)
    for problem in csp_problems(header) or ["no problems found"]:
        print("   -", problem)
```

`words[0].lower() not in policy` keeps the first copy of a directive, because browsers ignore any repeat. Even staging's good policy can improve: `object-src 'none'` and `base-uri 'none'` close two old tricks. The "quick fix" is the policy people write when a strict one breaks their page, and it allows almost everything.

## Rolling out without breaking the shop

A strict policy on a real site often blocks something nobody remembered: a chat widget, an old statistics script, an inline script on the contact page. Sending it straight away would break the shop for customers. So you start with a second header, `Content-Security-Policy-Report-Only`. The browser checks the policy but blocks nothing; instead, it sends a short **violation report** for everything it would have blocked to an address named in the policy (`report-uri`, or `report-to` in newer browsers).

Suppose Chidi turns on report-only mode on the shop for a day. The reports arrive as JSON, the data format from Module 5:

```python run
import json
from collections import Counter

reports = [
    '{"csp-report": {"document-uri": "https://shop.tundemart.internal/", "violated-directive": "script-src-elem", "blocked-uri": "https://chat.widget.example/w.js"}}',
    '{"csp-report": {"document-uri": "https://shop.tundemart.internal/contact", "violated-directive": "script-src-elem", "blocked-uri": "https://chat.widget.example/w.js"}}',
    '{"csp-report": {"document-uri": "https://shop.tundemart.internal/contact", "violated-directive": "script-src-elem", "blocked-uri": "inline"}}',
    '{"csp-report": {"document-uri": "https://shop.tundemart.internal/", "violated-directive": "img-src", "blocked-uri": "https://img.cdn.example/rice.jpg"}}',
    '{"csp-report": {"document-uri": "https://shop.tundemart.internal/", "violated-directive": "connect-src", "blocked-uri": "https://stats.example/collect"}}',
]

counts = Counter()
for text in reports:
    r = json.loads(text)["csp-report"]
    counts[(r["violated-directive"], r["blocked-uri"])] += 1

for (directive, blocked), n in counts.most_common():
    print(f"{n} x {directive:16} {blocked}")
```

`Counter` counts how often each pair appears, and `.most_common()` lists them from the most frequent. Each line needs a decision. The chat widget is wanted, so its origin joins `script-src`. The inline script on the contact page gets a nonce or moves into a file. The image server joins `img-src`. Nobody remembers `stats.example`, so Chidi asks around before allowing it; unknown scripts that send data somewhere are exactly what the policy is for. After a week with no surprises, the same policy moves to the enforcing header.

%% blueteam Keep reading the reports
Switching to enforcement is not the end. Keep the reporting address in the enforcing policy, and treat a burst of new reports as an alert: it can mean a broken page after a change, or it can mean someone is trying to load a script that should not be there.
%% end

%% question q-csp-reportonly | multi
Chidi sends `Content-Security-Policy-Report-Only` with a strict policy. Which statements are true?
%% choice correct
The browser sends a report for each script the policy would have blocked
%% choice correct
The shop keeps working while Chidi finds out what the policy would break
%% choice
Injected scripts are blocked while the reports are collected
%% choice
Reports are only sent for scripts from other websites, never for inline scripts
%% explain
Report-only mode blocks nothing, so the shop keeps working and visitors are not yet protected. It reports every violation, inline scripts included (with `inline` as the blocked address). Once the reports show no surprises, the same policy moves to the enforcing header.
%% end

## Your turn

%% exercise ex-csp-parse | Read a policy
Write `parse_csp(header)` that returns a dictionary from each directive name, in lower case, to the list of its sources. Skip empty parts (for example after a final semicolon). If a directive appears twice, keep the first one, as browsers do.
%% starter
def parse_csp(header):
    policy = {}
    for part in header.split(";"):
        words = part.split()
        # Skip empty parts and repeated directives
    return policy
%% solution
def parse_csp(header):
    policy = {}
    for part in header.split(";"):
        words = part.split()
        if words and words[0].lower() not in policy:
            policy[words[0].lower()] = words[1:]
    return policy
%% tests
expect(parse_csp("default-src 'self'; script-src 'self'; frame-ancestors 'none'"), {"default-src": ["'self'"], "script-src": ["'self'"], "frame-ancestors": ["'none'"]}, "staging's policy")
expect(parse_csp("Script-Src 'self' https://js.payments.example;"), {"script-src": ["'self'", "https://js.payments.example"]}, "capital letters and a final semicolon")
expect(parse_csp("script-src 'self'; script-src *"), {"script-src": ["'self'"]}, "the first copy wins")
expect(parse_csp(""), {}, "no policy")
expect(parse_csp("upgrade-insecure-requests"), {"upgrade-insecure-requests": []}, "a directive with no sources")
%% hint
`words[0].lower()` is the directive's name and `words[1:]` its sources.
%% hint
`if words and words[0].lower() not in policy:` skips both empty parts and repeats.
%% end

%% exercise ex-csp-hash | Fingerprint an inline script
Write `csp_hash(script)` that returns the hash source for an inline script, in the form `'sha256-...'` with the single quotes included: the Base64 of the SHA-256 digest of the script's UTF-8 bytes.
%% starter
import base64, hashlib

def csp_hash(script):
    # sha256 of the bytes, then Base64, then wrap in 'sha256-...'
    pass
%% solution
import base64, hashlib

def csp_hash(script):
    digest = hashlib.sha256(script.encode("utf-8")).digest()
    return "'sha256-" + base64.b64encode(digest).decode() + "'"
%% tests
expect(csp_hash("showBasket()"), "'sha256-s/KK82W20xInDKr07l7+XRF7SqkCQMhYBOz4wKIQ640='", "the checkout script")
check(csp_hash("showBasket() ") != csp_hash("showBasket()"), "one extra space changes the hash")
expect(len(csp_hash("x")), 53, "always 44 Base64 characters, plus 'sha256- and a closing quote")
check(csp_hash("").startswith("'sha256-") and csp_hash("").endswith("'"), "the quotes are part of the source")
%% hint
`hashlib.sha256(script.encode("utf-8")).digest()` gives 32 bytes; use `.digest()`, not `.hexdigest()`.
%% hint
`base64.b64encode(digest)` returns bytes, so add `.decode()` before joining it into the text.
%% end

%% exercise ex-csp-allowed | Challenge: would this script run?
Write `script_allowed(policy, src, page_origin)`. `policy` is a dictionary like the one `parse_csp()` returns, `src` is a script's full address or the word `"inline"`, and `page_origin` looks like `"https://shop.tundemart.internal"`. Use `script-src`, or `default-src` if there is no `script-src`; if neither exists, return `True`. Then:

- For `"inline"`: return `True` only if `'unsafe-inline'` is listed and no source starts with `'nonce-` or `'sha256-`.
- For an address: return `True` if its origin is the page's origin and `'self'` is listed, if its origin is listed exactly, or if `https:` is listed and the address uses `https`. Otherwise return `False`.
%% starter
from urllib.parse import urlsplit

def script_allowed(policy, src, page_origin):
    sources = policy.get("script-src", policy.get("default-src"))
    # No rule, inline scripts, then addresses
    pass
%% solution
from urllib.parse import urlsplit

def script_allowed(policy, src, page_origin):
    sources = policy.get("script-src", policy.get("default-src"))
    if sources is None:
        return True
    if src == "inline":
        locked = any(s.startswith("'nonce-") or s.startswith("'sha256-") for s in sources)
        return "'unsafe-inline'" in sources and not locked
    parts = urlsplit(src)
    origin = f"{parts.scheme}://{parts.netloc}"
    if "'self'" in sources and origin == page_origin:
        return True
    if origin in sources:
        return True
    return "https:" in sources and parts.scheme == "https"
%% tests
shop = "https://shop.tundemart.internal"
p = {"default-src": ["'self'"], "script-src": ["'self'", "https://js.payments.example"]}
expect(script_allowed(p, "https://shop.tundemart.internal/js/basket.js", shop), True, "the shop's own file")
expect(script_allowed(p, "https://js.payments.example/v2/pay.js", shop), True, "a listed provider")
expect(script_allowed(p, "https://evil.example/steal.js", shop), False, "a site not on the list")
expect(script_allowed(p, "inline", shop), False, "inline scripts need permission")
expect(script_allowed({"default-src": ["'self'"]}, "http://shop.tundemart.internal/js/a.js", shop), False, "plain http is a different origin")
expect(script_allowed({"default-src": ["'self'", "'unsafe-inline'"]}, "inline", shop), True, "the fallback with 'unsafe-inline'")
expect(script_allowed({"script-src": ["'self'", "'unsafe-inline'", "'nonce-abc123'"]}, "inline", shop), False, "a nonce switches 'unsafe-inline' off")
expect(script_allowed({"script-src": ["https:"]}, "https://evil.example/x.js", shop), True, "https: allows any HTTPS script")
expect(script_allowed({"img-src": ["'self'"]}, "https://evil.example/x.js", shop), True, "no script rule at all")
%% hint
Build the script's origin with `urlsplit(src)`: `f"{parts.scheme}://{parts.netloc}"`.
%% hint
For inline scripts, `any(s.startswith("'nonce-") or s.startswith("'sha256-") for s in sources)` tells you whether a nonce or hash has locked inline scripts down.
%% end

## What you learned

- A **Content Security Policy** is a response header listing where a page's scripts, images, styles and connections may come from. The browser refuses everything else, which makes it a safety net for any XSS you missed.
- `script-src 'self'` blocks inline scripts and `on...` attributes as well as other sites' files. `default-src` is the **fallback** for types without their own rule, except `form-action`, `frame-ancestors` and `base-uri`, which have none.
- `connect-src` and `form-action` limit where data can be sent, which could have stopped skimmers like the one in the 2018 British Airways breach.
- Allow your own inline scripts with a fresh **nonce** per response or a SHA-256 **hash** of the exact text, never with `'unsafe-inline'`, `*` or `https:`.
- Roll out with `Content-Security-Policy-Report-Only`, decide about each violation report, then enforce, and keep reading the reports afterwards.
