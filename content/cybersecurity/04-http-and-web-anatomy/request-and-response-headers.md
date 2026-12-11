---
title: Headers and Security Headers
---
Zainab has a question: "Chidi calls the staging server 'the secure copy' of the shop. The pages look identical to me. What is actually different?"

Much of the difference is invisible on the page. It is in the **headers**: the labels at the top of every request and response that browsers read and people never see. Some headers quietly tell strangers too much about the server. Others are instructions that make the browser defend its user. In this lesson you will read both kinds, compare the two servers line by line, and write a Python audit that finds missing protections in a second.

## Request headers: what the client says

`curl -v` (verbose) shows the whole conversation: lines starting with `>` are what curl **sent**, and lines starting with `<` are what came **back**.

```shell sim label="Analyst workstation"
curl -v http://shop.tundemart.internal/
```

The request headers are short:

| Header | Says |
| --- | --- |
| `Host` | which website you want: one server can host many |
| `User-Agent` | which program is asking (a browser, curl, a phone app) |
| `Accept` | which kinds of content the client can handle |
| `Cookie` | the cookies the site gave earlier (next lesson) |
| `Referer` | the page you came from (the misspelling is in the official standard) |
| `Origin` | which website a script request came from (lesson 4) |
| `Authorization` | a password or token, for some APIs |

There is one rule to remember about all of them: **the client writes them**, so the client can write anything. `-A` sets the `User-Agent` and `-H` adds any header you like.

```shell sim label="Analyst workstation"
curl -v -A "TundeMart-Staff-App" -H "Referer: https://www.tundemart.example/" http://shop.tundemart.internal/
```

```python run
request = """GET /admin HTTP/1.1
Host: shop.tundemart.internal
User-Agent: TundeMart-Staff-App
Accept: */*"""

headers = {}
for line in request.splitlines()[1:]:
    name, value = line.split(":", 1)
    headers[name.strip().lower()] = value.strip()

print(headers)
if headers["user-agent"] == "TundeMart-Staff-App":
    print("A server that trusts this header just let a stranger in.")
```

`split(":", 1)` splits at the **first** colon only, because values can contain colons of their own. Header names ignore capital letters (`Host` and `host` are the same header), so storing them in lower case makes lookups reliable.

Faking a `User-Agent` takes one option, yet many attack tools announce themselves by default. Thursday's web log, from Module 2, is attached to this lesson. The `User-Agent` is the last quoted field on each line:

%% file access.log
10.10.0.7 - - [12/Mar/2026:09:00:02 +0100] "GET / HTTP/1.1" 200 5120 "-" "Mozilla/5.0 (X11; Linux x86_64)"
10.10.0.7 - - [12/Mar/2026:09:00:03 +0100] "GET /css/shop.css HTTP/1.1" 200 2048 "-" "Mozilla/5.0 (X11; Linux x86_64)"
10.10.0.9 - - [12/Mar/2026:09:01:15 +0100] "GET /products?category=rice HTTP/1.1" 200 7340 "-" "Mozilla/5.0 (Android 14)"
10.10.0.9 - - [12/Mar/2026:09:01:40 +0100] "POST /cart/add HTTP/1.1" 302 0 "-" "Mozilla/5.0 (Android 14)"
203.0.113.45 - - [12/Mar/2026:09:03:10 +0100] "GET /admin HTTP/1.1" 403 162 "-" "curl/8.5.0"
203.0.113.45 - - [12/Mar/2026:09:03:11 +0100] "GET /backup.zip HTTP/1.1" 404 162 "-" "curl/8.5.0"
203.0.113.45 - - [12/Mar/2026:09:03:12 +0100] "GET /.env HTTP/1.1" 200 88 "-" "curl/8.5.0"
203.0.113.45 - - [12/Mar/2026:09:04:01 +0100] "GET /api/products?id=3%27%20OR%20%271%27=%271 HTTP/1.1" 500 431 "-" "sqlmap/1.8"
203.0.113.45 - - [12/Mar/2026:09:04:02 +0100] "GET /api/products?id=3%20UNION%20SELECT%20username,password%20FROM%20users HTTP/1.1" 500 431 "-" "sqlmap/1.8"
198.51.100.77 - - [12/Mar/2026:09:07:20 +0100] "GET /search?q=%3Cscript%3Ealert(1)%3C/script%3E HTTP/1.1" 200 1893 "-" "Mozilla/5.0 (Windows NT 10.0)"
10.10.0.9 - - [12/Mar/2026:09:08:05 +0100] "GET /login HTTP/1.1" 200 3011 "-" "Mozilla/5.0 (Android 14)"
10.10.0.9 - - [12/Mar/2026:09:08:30 +0100] "POST /login HTTP/1.1" 302 0 "-" "Mozilla/5.0 (Android 14)"
%% end

```python run
from collections import Counter

agents = Counter()
for line in open("access.log").read().splitlines():
    agents[line.split('"')[-2]] += 1

for agent, count in agents.most_common():
    print(count, agent)
```

Splitting at the quote marks puts the `User-Agent` second from the end, at index `-2`. `curl` and `sqlmap` (a tool that hunts for database weaknesses) stand out next to the browsers. A careful attacker would have pretended to be a browser, so a normal-looking `User-Agent` proves nothing.

%% question q-head-trust | choice
A developer protects the staff pages by checking that the `User-Agent` header says `TundeMart-Staff-App`. What is wrong with this?
%% choice
Nothing, as long as the name is kept secret
%% choice correct
The client writes request headers, so anyone can send that value with one curl option
%% choice
`User-Agent` is removed by the server before the application sees it
%% explain
Every request header is under the client's control: `curl -A "TundeMart-Staff-App"` is all it takes. Access control has to rest on something the client cannot invent, such as a login checked by the server.
%% end

## Response headers that say too much

Now look at what each server says about itself.

```shell sim label="Analyst workstation"
curl -I http://shop.tundemart.internal/
curl -I http://shop.tundemart.internal:8080/
curl -sI https://staging.tundemart.internal/
```

The shop's `Server: nginx/1.18.0 (Ubuntu)` gives away the exact software, version and operating system. The forgotten server on 8080 announces `SimpleHTTP/0.6 Python/3.10.12`. Staging says only `Server: nginx`. Hiding a version does not fix an old version, but it stops the server from handing out the first clue for free, so security reviews flag it as a small finding.

```python run
servers = {
    "shop": "nginx/1.18.0 (Ubuntu)",
    "shop:8080": "SimpleHTTP/0.6 Python/3.10.12",
    "staging": "nginx",
}
for name, value in servers.items():
    has_version = any(character.isdigit() for character in value)
    print(name, "LEAKS a version" if has_version else "ok")
```

`any(...)` is `True` if at least one item is true: here, if any character of the value is a digit.

## Security headers: instructions for the browser

The extra lines in staging's response are **security headers**. Each one tells the browser to switch on a protection:

| Header | What it tells the browser |
| --- | --- |
| `Strict-Transport-Security` | only ever use HTTPS for this site, for the next `max-age` seconds |
| `Content-Security-Policy` | which sources may supply scripts, images and frames (Module 10) |
| `X-Frame-Options` | whether other sites may show this page inside a frame |
| `X-Content-Type-Options` | `nosniff`: trust the declared file type, never guess |
| `Referrer-Policy` | how much of the current address to share with the next site |

Two of these need a picture. **Framing**: a hostile site can load your page invisibly inside its own and trick the user into clicking your buttons through it, an attack called **clickjacking**; `X-Frame-Options: DENY` refuses to be framed at all. **Referrers**: addresses sometimes carry secrets, like a password reset link; a strict policy sends other sites only the website's name, not the full address.

```python run
from urllib.parse import urlsplit

page = "https://shop.tundemart.internal/reset?token=8f2c91d04b"
parts = urlsplit(page)
print("No policy, the next site may see:", page)
print("strict-origin-when-cross-origin sends only:", f"{parts.scheme}://{parts.hostname}/")
```

## HTTPS and HSTS

**HTTPS** encrypts the conversation, so nobody on the café Wi-Fi can read or change it. Sites should answer plain `http://` with a redirect to `https://`. There is still a weak moment: that very first plain request can be intercepted and the redirect removed, an attack called **SSL stripping**. **HSTS** (`Strict-Transport-Security`) closes the gap: once a browser has seen it, it goes straight to HTTPS for as long as `max-age` says.

```shell sim label="Analyst workstation"
curl -sIL http://staging.tundemart.internal/
curl -sI https://shop.tundemart.internal/
```

Staging redirects plain HTTP with `301`, then answers over HTTPS with HSTS. The shop serves plain HTTP happily and sends no HSTS even over HTTPS.

```python run
hsts = "max-age=31536000; includeSubDomains"
for part in hsts.split(";"):
    part = part.strip()
    if part.startswith("max-age="):
        seconds = int(part.split("=")[1])
        print("Browsers remember this for", seconds // 86400, "days")
    else:
        print("Also covers:", part)
```

There are 86,400 seconds in a day, so 31,536,000 seconds is a year: the usual value.

%% question q-head-protect | multi
Select every response header that switches on a protection in the browser.
%% choice correct
`Strict-Transport-Security: max-age=31536000`
%% choice correct
`X-Frame-Options: DENY`
%% choice
`Server: nginx/1.18.0 (Ubuntu)`
%% choice correct
`X-Content-Type-Options: nosniff`
%% explain
HSTS forces HTTPS, `X-Frame-Options` stops clickjacking and `nosniff` stops the browser guessing file types. The `Server` header protects nothing: it only tells visitors, including attackers, which software and version to look up.
%% end

## An automatic header audit

Checking headers by eye works for two servers. For twenty, write a check once and run it everywhere.

```python run
REQUIRED = ["strict-transport-security", "content-security-policy",
            "x-frame-options", "x-content-type-options", "referrer-policy"]

shop = """HTTP/1.1 200 OK
Server: nginx/1.18.0 (Ubuntu)
Content-Type: text/html; charset=utf-8
Set-Cookie: session=4f2a9c1e7b; Path=/"""

staging = """HTTP/1.1 200 OK
Server: nginx
Strict-Transport-Security: max-age=31536000; includeSubDomains
Content-Security-Policy: default-src 'self'; script-src 'self'; frame-ancestors 'none'
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin"""

def missing(response):
    names = set()
    for line in response.splitlines()[1:]:
        names.add(line.split(":", 1)[0].lower())
    return [header for header in REQUIRED if header not in names]

print("shop is missing:", missing(shop))
print("staging is missing:", missing(staging))
```

`[header for header in REQUIRED if header not in names]` builds a list of the required headers that are not present, keeping them in the order of `REQUIRED` so every report reads the same way.

%% redteam Headers are the first thing scanners read
Automated scanners grade a site's headers in a fraction of a second. A missing `X-Frame-Options` points straight to clickjacking, and a version number points to a list of known weaknesses.
%% end

%% blueteam Set them once, at the edge
Security headers are usually added in one place, the web server's configuration (here, nginx), so every page gets them. Staging's settings can be copied to the shop almost line for line.
%% end

%% question q-head-predict | predict
What does this program print?

```python
headers = {"server": "nginx", "x-frame-options": "DENY"}
print(headers.get("strict-transport-security", "MISSING"), headers.get("x-frame-options", "MISSING"))
```
%% answer
MISSING DENY
%% explain
`get()` returns the value when the key exists and the fallback when it does not. Using lower-case keys everywhere means a header sent as `X-Frame-Options` is still found.
%% end

## Your turn

%% exercise ex-head-split | Split one header
`line` holds one response header. Print the header's name in lower case, then ` = `, then its value.

```output
server = nginx/1.18.0 (Ubuntu)
```
%% starter
line = "Server: nginx/1.18.0 (Ubuntu)"
# Print the name in lower case, " = ", then the value
%% solution
line = "Server: nginx/1.18.0 (Ubuntu)"
name, value = line.split(":", 1)
print(name.lower(), "=", value.strip())
%% tests
expect_output("server = nginx/1.18.0 (Ubuntu)")
check(calls("split") or "partition" in source(), "splits the line at the colon")
%% hint
`line.split(":", 1)` gives the name and the value. The value starts with a space.
%% hint
`.lower()` makes the name lower case and `.strip()` removes the space from the value.
%% end

%% exercise ex-head-parse | Read a whole response
Write a function `parse_headers(response)` that takes the text of a response's status line and headers, and returns a dictionary from each header name, in lower case, to its value. Skip the status line (the first line), and skip any line without a colon.
%% starter
def parse_headers(response):
    # Skip the first line; split the others at their first colon
    pass
%% solution
def parse_headers(response):
    headers = {}
    for line in response.splitlines()[1:]:
        if ":" in line:
            name, value = line.split(":", 1)
            headers[name.strip().lower()] = value.strip()
    return headers
%% tests
shop = "HTTP/1.1 200 OK\nServer: nginx/1.18.0 (Ubuntu)\nSet-Cookie: session=4f2a9c1e7b; Path=/\n"
expect(parse_headers(shop), {"server": "nginx/1.18.0 (Ubuntu)", "set-cookie": "session=4f2a9c1e7b; Path=/"}, "the shop's headers")
expect(parse_headers("HTTP/1.1 301 Moved Permanently\nLocation: https://staging.tundemart.internal/\n\n"), {"location": "https://staging.tundemart.internal/"}, "a value with colons, and a blank line")
expect(parse_headers("HTTP/1.1 204 No Content"), {}, "no headers")
%% hint
`response.splitlines()[1:]` gives every line after the status line.
%% hint
Only split lines that contain `":"`, and only at the first colon: `line.split(":", 1)`.
%% end

%% exercise ex-head-audit | Challenge: the header audit
Write a function `header_findings(headers)` that takes a dictionary of response headers (lower-case names) and returns a list of findings:

- `"MISSING <name>"` for each header in `REQUIRED` that is absent, in the order of `REQUIRED`
- then `"LEAKS server version"` if there is a `server` header whose value contains a digit

For staging's headers the result is `[]`. For the shop's it is five `MISSING` findings followed by `"LEAKS server version"`.
%% starter
REQUIRED = ["strict-transport-security", "content-security-policy",
            "x-frame-options", "x-content-type-options", "referrer-policy"]

def header_findings(headers):
    # Missing headers first, then the version leak
    pass
%% solution
REQUIRED = ["strict-transport-security", "content-security-policy",
            "x-frame-options", "x-content-type-options", "referrer-policy"]

def header_findings(headers):
    findings = []
    for name in REQUIRED:
        if name not in headers:
            findings.append("MISSING " + name)
    server = headers.get("server", "")
    if any(character.isdigit() for character in server):
        findings.append("LEAKS server version")
    return findings
%% tests
staging = {"server": "nginx", "strict-transport-security": "max-age=31536000", "content-security-policy": "default-src 'self'", "x-frame-options": "DENY", "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin"}
expect(header_findings(staging), [], "staging passes")
shop = {"server": "nginx/1.18.0 (Ubuntu)", "content-type": "text/html", "set-cookie": "session=4f2a9c1e7b; Path=/"}
expect(header_findings(shop), ["MISSING strict-transport-security", "MISSING content-security-policy", "MISSING x-frame-options", "MISSING x-content-type-options", "MISSING referrer-policy", "LEAKS server version"], "the shop")
expect(header_findings({"x-frame-options": "DENY", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer"}), ["MISSING strict-transport-security", "MISSING content-security-policy"], "no server header at all")
%% hint
Loop over `REQUIRED` (not over `headers`) so the findings come out in the right order.
%% hint
`headers.get("server", "")` gives an empty string when there is no `server` header, so the digit check still works.
%% hint
`any(character.isdigit() for character in server)` is `True` when the value contains a digit.
%% end

## What you learned

- **Request headers** (`Host`, `User-Agent`, `Cookie`, `Referer`, `Origin`) are written by the client, so they can say anything; never base access on them. `curl -v` shows them.
- **Response headers** can leak details: an exact `Server` version is a free clue for attackers.
- **Security headers** switch on browser protections: **HSTS** (HTTPS only), **CSP** (allowed sources), `X-Frame-Options` (no **clickjacking**), `nosniff` and `Referrer-Policy`.
- Redirecting HTTP to HTTPS is not enough on its own; **HSTS** stops the first request being stripped.
- Header names ignore case: store them in lower case, split each line at its first colon, and compare against a list of required headers.
