---
title: CSP Builder
engine: judge
---
Welcome to **CSP Builder**, where you protect TundeMart's pages from the browser's side. Each level adds one skill from the module: escaping outside text, refusing dangerous links, comparing origins, predicting when a cookie travels, deciding who may frame a page, giving inline scripts a fresh nonce, building a Content Security Policy and grading one. Your program is tested on several inputs, some of them hidden and full of tricks, so make it work in general and not only for the examples.

%% level l1 | Escape the search term
Read one line, a search term a visitor typed, and print it escaped with `html.escape()`, ready to go between two tags in the results page.
%% config
mode: io
par: 2
%% in The 09:07 probe
<script>alert(1)</script>
%% out
&lt;script&gt;alert(1)&lt;/script&gt;
%% in An honest search with an apostrophe
Mama's Kitchen palm oil
%% out
Mama&#x27;s Kitchen palm oil
%% in hidden A broken image with an onerror handler
<img src=x onerror=alert(1)>
%% out
&lt;img src=x onerror=alert(1)&gt;
%% in hidden Quotes and an ampersand
"Rice & beans" special
%% out
&quot;Rice &amp; beans&quot; special
%% in hidden Plain text stays the same
garri
%% out
garri
%% starter
import html
# Read the term and print it escaped
%% solution
import html
print(html.escape(input()))
%% hint
`input()` reads the line and `html.escape()` replaces `<`, `>`, `&` and both kinds of quote.
%% hint
Put one inside the other: `print(html.escape(input()))`.
%% end

%% level l2 | Link or text?
Read a web address that a customer typed into their profile. Print `LINK` if its scheme is `http` or `https`, ignoring spaces around the address and capital letters, and `TEXT` for anything else. Use `urlsplit(...).scheme` from `urllib.parse`.
%% config
mode: io
par: 3
%% in A normal shop address
https://mamaskitchen.example/about
%% out
LINK
%% in A javascript: address
javascript:alert(1)
%% out
TEXT
%% in hidden Capitals and spaces
   HTTP://Ofada.example/rice   
%% out
LINK
%% in hidden Mixed capitals in javascript:
JaVaScRiPt:alert(document.cookie)
%% out
TEXT
%% in hidden A data: address
data:text/html,<script>alert(1)</script>
%% out
TEXT
%% in hidden An address with no scheme
//evil.example/x.js
%% out
TEXT
%% in hidden An email link
mailto:shop@tundemart.example
%% out
TEXT
%% starter
from urllib.parse import urlsplit
# Read the address, find its scheme, print LINK or TEXT
%% solution
from urllib.parse import urlsplit
scheme = urlsplit(input().strip()).scheme
print("LINK" if scheme in ("http", "https") else "TEXT")
%% hint
`urlsplit(address).scheme` is the part before the colon, already in lower case. Strip the spaces first with `.strip()`.
%% hint
An allowlist is a short tuple: `scheme in ("http", "https")`.
%% end

%% level l3 | Same origin?
Read two web addresses, one per line; both use `http` or `https`. Print `SAME` if they have the same origin (scheme, host and port, with port 80 for `http` and 443 for `https` when none is written) and `DIFFERENT` otherwise. `urlsplit()` gives you `.scheme`, `.hostname` and `.port` (which is `None` when no port is written).
%% config
mode: io
par: 5
%% in Two pages of the shop
https://shop.tundemart.internal/admin/products
https://shop.tundemart.internal/login
%% out
SAME
%% in Plain http is a different origin
http://shop.tundemart.internal/
https://shop.tundemart.internal/
%% out
DIFFERENT
%% in hidden The default port written out
https://shop.tundemart.internal:443/checkout
https://shop.tundemart.internal/basket
%% out
SAME
%% in hidden Staging is another host
https://staging.tundemart.internal/
https://shop.tundemart.internal/
%% out
DIFFERENT
%% in hidden Another port
https://shop.tundemart.internal:8443/
https://shop.tundemart.internal/
%% out
DIFFERENT
%% in hidden Capital letters in the host
HTTPS://SHOP.TundeMart.internal/a
https://shop.tundemart.internal/b
%% out
SAME
%% in hidden A look-alike host
https://shop.tundemart.internal.evil.example/
https://shop.tundemart.internal/
%% out
DIFFERENT
%% starter
from urllib.parse import urlsplit

def origin(url):
    # Return (scheme, host, port), filling in the default port
    pass

print("SAME" if origin(input()) == origin(input()) else "DIFFERENT")
%% solution
from urllib.parse import urlsplit
def origin(url):
    p = urlsplit(url)
    return p.scheme, p.hostname, p.port or {"http": 80, "https": 443}[p.scheme]
print("SAME" if origin(input()) == origin(input()) else "DIFFERENT")
%% hint
`urlsplit()` already turns the scheme and the host name into lower case, so `HTTPS://SHOP...` compares equal to `https://shop...`.
%% hint
`p.port or {"http": 80, "https": 443}[p.scheme]` uses the written port, or the default for the scheme when there is none.
%% end

%% level l4 | Will the cookie go?
Write `cookie_sent(samesite, cross_site, method, top_level)` that returns `True` if the browser attaches a cookie to a request, following the module's simplified rules:

- `samesite` is `"Strict"`, `"Lax"` or `"None"`, in any mix of capitals.
- A request that is not cross-site always carries the cookie, and so does a cookie marked `None`.
- On a cross-site request, a `Lax` cookie goes only with a top-level `GET` (someone following a link). A `Strict` cookie never goes.
%% config
mode: function
function: cookie_sent
par: 5
%% call Zainab presses Save on the shop itself
cookie_sent("Strict", False, "POST", True)
%% returns
True
%% call Wednesday's hidden form, with SameSite=Lax
cookie_sent("Lax", True, "POST", True)
%% returns
False
%% call A cookie marked None goes everywhere
cookie_sent("None", True, "POST", True)
%% returns
True
%% call hidden A link from another site
cookie_sent("Lax", True, "GET", True)
%% returns
True
%% call hidden A frame or image on another site
cookie_sent("lax", True, "GET", False)
%% returns
False
%% call hidden Strict refuses even links from other sites
cookie_sent("STRICT", True, "GET", True)
%% returns
False
%% call hidden Same-site requests always carry the cookie
cookie_sent("strict", False, "GET", False)
%% returns
True
%% call hidden None in small letters
cookie_sent("none", True, "GET", False)
%% returns
True
%% starter
def cookie_sent(samesite, cross_site, method, top_level):
    s = samesite.lower()
    # Same-site or None: True. Otherwise only Lax with a top-level GET.
    pass
%% solution
def cookie_sent(samesite, cross_site, method, top_level):
    s = samesite.lower()
    if not cross_site or s == "none":
        return True
    return s == "lax" and top_level and method == "GET"
%% hint
Answer the two cases that always send the cookie first: `if not cross_site or s == "none": return True`.
%% hint
Everything left is cross-site, so `return s == "lax" and top_level and method == "GET"` covers both `Lax` and `Strict`.
%% end

%% level l5 | Who may frame it?
Write `frame_rule(headers)`, where `headers` is a dictionary of response headers whose names may use any capitals. Return:

- If `Content-Security-Policy` has a `frame-ancestors` rule (any capitals), decide by that rule alone: `"deny"` if its only source is `'none'`, `"same-origin"` if its only source is `'self'`, and `"allow-list"` for anything else.
- Otherwise use `X-Frame-Options`, ignoring spaces and capitals: `"deny"` for `DENY`, `"same-origin"` for `SAMEORIGIN`, and `"anyone"` for anything else or no header.
%% config
mode: function
function: frame_rule
par: 13
%% call No headers at all
frame_rule({})
%% returns
"anyone"
%% call The older header
frame_rule({"X-Frame-Options": "DENY"})
%% returns
"deny"
%% call frame-ancestors wins over X-Frame-Options
frame_rule({"Content-Security-Policy": "default-src 'self'; frame-ancestors 'self'", "X-Frame-Options": "DENY"})
%% returns
"same-origin"
%% call hidden A partner on the list
frame_rule({"content-security-policy": "frame-ancestors 'self' https://lagosfood.example"})
%% returns
"allow-list"
%% call hidden ALLOW-FROM is ignored
frame_rule({"X-Frame-Options": "ALLOW-FROM https://lagosfood.example"})
%% returns
"anyone"
%% call hidden default-src never covers framing
frame_rule({"Content-Security-Policy": "default-src 'none'"})
%% returns
"anyone"
%% call hidden Spaces and small letters
frame_rule({"x-frame-options": " sameorigin "})
%% returns
"same-origin"
%% call hidden Capitals in the directive name
frame_rule({"CONTENT-SECURITY-POLICY": "script-src 'self'; Frame-Ancestors 'none'", "X-Frame-Options": "SAMEORIGIN"})
%% returns
"deny"
%% starter
def frame_rule(headers):
    h = {name.lower(): value for name, value in headers.items()}
    for part in h.get("content-security-policy", "").split(";"):
        words = part.split()
        # Look for frame-ancestors and decide by it alone
    # No frame-ancestors rule: use X-Frame-Options
    pass
%% solution
def frame_rule(headers):
    h = {name.lower(): value for name, value in headers.items()}
    for part in h.get("content-security-policy", "").split(";"):
        words = part.split()
        if words and words[0].lower() == "frame-ancestors":
            sources = words[1:]
            if sources == ["'none'"]:
                return "deny"
            return "same-origin" if sources == ["'self'"] else "allow-list"
    xfo = h.get("x-frame-options", "").strip().upper()
    if xfo == "DENY":
        return "deny"
    return "same-origin" if xfo == "SAMEORIGIN" else "anyone"
%% hint
The first line of the starter makes every header name lower case, so `h.get("x-frame-options", "")` finds the header however it was written.
%% hint
Compare the whole source list: `sources == ["'none'"]` and `sources == ["'self'"]`. Any other list, such as `'self'` plus a partner, is an allow-list.
%% end

%% level l6 | A fresh nonce every time
Write `protect(page)` that makes a new nonce with `secrets.token_urlsafe(16)` and returns a pair `(policy, page)`:

- `policy` is exactly `script-src 'self' 'nonce-NONCE'`, with your nonce in place of `NONCE`.
- In the page, every inline script tag, written exactly `<script>`, becomes `<script nonce="NONCE">`. Script files (`<script src=...>`) are left alone.

The tests call your function twice on the same page and check that the nonces match the policy, are long enough and change every time.
%% config
mode: function
function: protect
par: 4
%% prelude
import re
def check(protect, page):
    policy, new_page = protect(page)
    again, _ = protect(page)
    found = re.fullmatch(r"script-src 'self' 'nonce-([A-Za-z0-9_-]+)'", policy)
    if not found:
        return "the policy must be exactly script-src 'self' 'nonce-...'"
    nonce = found.group(1)
    return {
        "nonce is long enough": len(nonce) >= 22,
        "inline scripts with the nonce": new_page.count(f'<script nonce="{nonce}">'),
        "inline scripts left without it": new_page.count("<script>"),
        "script files untouched": new_page.count("<script src=") == page.count("<script src="),
        "new nonce every time": again != policy,
    }
%% call One inline script
check(protect, "<script>showBasket()</script>")
%% returns
{"nonce is long enough": True, "inline scripts with the nonce": 1, "inline scripts left without it": 0, "script files untouched": True, "new nonce every time": True}
%% call A file and two inline scripts
check(protect, '<script src="/js/basket.js"></script><p>Basket</p><script>a()</script><script>b()</script>')
%% returns
{"nonce is long enough": True, "inline scripts with the nonce": 2, "inline scripts left without it": 0, "script files untouched": True, "new nonce every time": True}
%% call hidden A page with no scripts
check(protect, "<h1>TundeMart</h1>")
%% returns
{"nonce is long enough": True, "inline scripts with the nonce": 0, "inline scripts left without it": 0, "script files untouched": True, "new nonce every time": True}
%% call hidden Only script files
check(protect, '<script src="/js/a.js"></script><script src="https://js.payments.example/v2/pay.js"></script>')
%% returns
{"nonce is long enough": True, "inline scripts with the nonce": 0, "inline scripts left without it": 0, "script files untouched": True, "new nonce every time": True}
%% starter
import secrets

def protect(page):
    nonce = secrets.token_urlsafe(16)
    # Return the policy and the page with the nonce added to every <script>
    pass
%% solution
import secrets
def protect(page):
    nonce = secrets.token_urlsafe(16)
    return f"script-src 'self' 'nonce-{nonce}'", page.replace("<script>", f'<script nonce="{nonce}">')
%% hint
`page.replace("<script>", f'<script nonce="{nonce}">')` changes every bare `<script>` tag and leaves `<script src=...>` alone, because that text is different.
%% hint
Return both parts at once: `return f"script-src 'self' 'nonce-{nonce}'", new_page`. Make the nonce inside the function, so each call gets a new one.
%% end

%% level l7 | Build the policy
Write `build_csp(rules)`. `rules` is a dictionary from directive names to lists of sources, such as `{"default-src": ["'self'"]}`. Return the policy as one string:

- Write each directive as its name followed by its sources, separated by spaces, and join the directives with `"; "`, keeping the dictionary's order.
- Remove the loose sources `'unsafe-inline'`, `*`, `https:`, `http:` and `data:` from `script-src` only.
- Add `object-src 'none'`, `base-uri 'none'` and `frame-ancestors 'none'`, in that order at the end, for each one that is missing.
- Do not change the dictionary you were given.
%% config
mode: function
function: build_csp
par: 9
%% call The smallest policy
build_csp({"default-src": ["'self'"]})
%% returns
"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
%% call The checkout, with a loose source to remove
build_csp({"default-src": ["'self'"], "script-src": ["'self'", "'unsafe-inline'", "https://js.payments.example"]})
%% returns
"default-src 'self'; script-src 'self' https://js.payments.example; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
%% call hidden Every loose source, and a frame rule already set
build_csp({"script-src": ["*", "https:", "data:", "'self'", "http:"], "frame-ancestors": ["'self'"]})
%% returns
"script-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'none'"
%% call hidden Loose sources elsewhere are left alone, and a directive with no sources
build_csp({"img-src": ["*"], "upgrade-insecure-requests": []})
%% returns
"img-src *; upgrade-insecure-requests; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
%% call hidden An empty dictionary
build_csp({})
%% returns
"object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
%% call hidden The caller's dictionary is not changed
(lambda r: (build_csp(r), r))({"script-src": ["*", "'self'"]})
%% returns
("script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'", {"script-src": ["*", "'self'"]})
%% starter
LOOSE = {"'unsafe-inline'", "*", "https:", "http:", "data:"}

def build_csp(rules):
    rules = dict(rules)    # a copy, so the caller's dictionary stays as it was
    # Clean script-src, add the missing directives, then join
    pass
%% solution
LOOSE = {"'unsafe-inline'", "*", "https:", "http:", "data:"}
def build_csp(rules):
    rules = dict(rules)
    if "script-src" in rules:
        rules["script-src"] = [s for s in rules["script-src"] if s not in LOOSE]
    for name in ("object-src", "base-uri", "frame-ancestors"):
        rules.setdefault(name, ["'none'"])
    return "; ".join(" ".join([name] + sources) for name, sources in rules.items())
%% hint
Build a new list for `script-src` with a list comprehension, `[s for s in rules["script-src"] if s not in LOOSE]`, instead of removing items from the old list, which belongs to the caller.
%% hint
`rules.setdefault(name, ["'none'"])` adds a directive only when it is missing, at the end of the dictionary. Then `" ".join([name] + sources)` writes one directive, even one with no sources.
%% end

%% level l8 | Boss: grade the policy
Write `csp_problems(header)` that reads a Content Security Policy and returns a list of problem codes, in this order:

1. Read the directives as in the module: names in any capitals, and only the **first** copy of a directive counts. The script sources are `script-src`, or `default-src` if there is no `script-src`.
2. `"NO SCRIPT RULE"` if neither exists. Otherwise, `"UNSAFE-INLINE"` if `'unsafe-inline'` is a script source and no script source starts with `'nonce-` or `'sha256-`, then `"WILDCARD"` if any script source is `*`, `https:`, `http:` or `data:`.
3. `"NO OBJECT-SRC"` if there is no `object-src`, unless `default-src` is exactly `'none'`.
4. `"NO BASE-URI"` if there is no `base-uri`, then `"NO FRAME-ANCESTORS"` if there is no `frame-ancestors`.

A policy with no problems gives an empty list.
%% config
mode: function
function: csp_problems
par: 22
%% call The live shop sends no policy
csp_problems("")
%% returns
["NO SCRIPT RULE", "NO OBJECT-SRC", "NO BASE-URI", "NO FRAME-ANCESTORS"]
%% call Staging's policy
csp_problems("default-src 'self'; script-src 'self'; frame-ancestors 'none'")
%% returns
["NO OBJECT-SRC", "NO BASE-URI"]
%% call The quick fix that allows everything
csp_problems("default-src *; script-src * 'unsafe-inline'")
%% returns
["UNSAFE-INLINE", "WILDCARD", "NO OBJECT-SRC", "NO BASE-URI", "NO FRAME-ANCESTORS"]
%% call hidden A nonce switches unsafe-inline off
csp_problems("script-src 'self' 'unsafe-inline' 'nonce-Xq7Lr2'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
%% returns
[]
%% call hidden default-src 'none' covers plug-ins
csp_problems("default-src 'none'; script-src 'self'; base-uri 'none'; frame-ancestors 'none'")
%% returns
[]
%% call hidden Capitals, and a loose fallback
csp_problems("Default-Src https:; FRAME-ANCESTORS 'none'; object-src 'none'; base-uri 'self'")
%% returns
["WILDCARD"]
%% call hidden The first copy of a directive wins
csp_problems("script-src 'self'; script-src *; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
%% returns
[]
%% call hidden A hash, and data: still counts
csp_problems("script-src 'self' 'sha256-abc=' 'unsafe-inline' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
%% returns
["WILDCARD"]
%% call hidden An empty part and a policy with only a frame rule
csp_problems("frame-ancestors 'none';;")
%% returns
["NO SCRIPT RULE", "NO OBJECT-SRC", "NO BASE-URI"]
%% starter
def csp_problems(header):
    policy = {}
    for part in header.split(";"):
        words = part.split()
        # Keep the first copy of each directive, name in lower case
    problems = []
    # Script rules, then object-src, base-uri and frame-ancestors
    return problems
%% solution
def csp_problems(header):
    policy = {}
    for part in header.split(";"):
        words = part.split()
        if words and words[0].lower() not in policy:
            policy[words[0].lower()] = words[1:]
    problems = []
    scripts = policy.get("script-src", policy.get("default-src"))
    if scripts is None:
        problems.append("NO SCRIPT RULE")
    else:
        locked = any(s.startswith(("'nonce-", "'sha256-")) for s in scripts)
        if "'unsafe-inline'" in scripts and not locked:
            problems.append("UNSAFE-INLINE")
        if any(s in ("*", "https:", "http:", "data:") for s in scripts):
            problems.append("WILDCARD")
    if "object-src" not in policy and policy.get("default-src") != ["'none'"]:
        problems.append("NO OBJECT-SRC")
    for name in ("base-uri", "frame-ancestors"):
        if name not in policy:
            problems.append("NO " + name.upper())
    return problems
%% hint
`s.startswith(("'nonce-", "'sha256-"))` accepts a tuple, so one call checks both kinds of source; wrap it in `any(... for s in scripts)`.
%% hint
For the last two checks, loop over `("base-uri", "frame-ancestors")` and build the code with `"NO " + name.upper()`.
%% end
