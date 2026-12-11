---
title: Header Inspector
engine: judge
---
Welcome to **Header Inspector**. A web security review is made of many small checks: what a status code means, which part of an address is the host, what a log line says, which origin a page belongs to, which headers and cookie flags are missing, and where a chain of redirects ends. Each level is one of those checks, and the last puts them together into a full response audit. Your program is tested on several inputs, some of them hidden, so make it work in general and not only for the examples.

%% level l1 | Name the family
Read a status code and print the name of its family: `SUCCESS` for `2xx`, `REDIRECT` for `3xx`, `CLIENT ERROR` for `4xx` and `SERVER ERROR` for `5xx`.

For example, `404` gives `CLIENT ERROR`. The first digit decides: `code // 100` works it out.
%% config
mode: io
par: 3
%% in The shop's home page
200
%% out
SUCCESS
%% in The admin page
403
%% out
CLIENT ERROR
%% in The broken product API
500
%% out
SERVER ERROR
%% in hidden The account page without a login
302
%% out
REDIRECT
%% in hidden Too many requests
429
%% out
CLIENT ERROR
%% in hidden Nothing to send back
204
%% out
SUCCESS
%% starter
# Read a status code and print its family's name
%% solution
code = int(input())
names = {2: "SUCCESS", 3: "REDIRECT", 4: "CLIENT ERROR", 5: "SERVER ERROR"}
print(names[code // 100])
%% hint
`int(input())` reads the code as a number, and `code // 100` gives its first digit.
%% hint
A dictionary from the first digit to the name saves a chain of `if` statements: `names = {2: "SUCCESS", ...}`.
%% end

%% level l2 | Host and path
Read an address and print its host and its path, separated by a space. The query string after `?` is not part of the path.

For example, `https://shop.tundemart.internal:8443/search?q=garri` gives `shop.tundemart.internal /search`.
%% config
mode: io
par: 3
%% in A search on the shop
https://shop.tundemart.internal:8443/search?q=garri
%% out
shop.tundemart.internal /search
%% in The staging API
https://staging.tundemart.internal/api/products?id=1
%% out
staging.tundemart.internal /api/products
%% in hidden A phishing link, read but never opened
http://tundemart-staff-login.example/verify/account
%% out
tundemart-staff-login.example /verify/account
%% in hidden Capital letters in the host
https://WWW.TundeMart.example/prices
%% out
www.tundemart.example /prices
%% starter
from urllib.parse import urlsplit

# Read an address and print its host and path
%% solution
from urllib.parse import urlsplit
parts = urlsplit(input())
print(parts.hostname, parts.path)
%% hint
`urlsplit(address)` cuts an address into parts.
%% hint
`.hostname` is the host in lower case, and `.path` stops before the `?`.
%% end

%% level l3 | Read the log
Read one line of the shop's web log and print its status code, method and path, separated by spaces. Leave out any query string.

For example, the line below gives `403 GET /admin`.

```text
203.0.113.45 - - [12/Mar/2026:09:03:10 +0100] "GET /admin HTTP/1.1" 403 162 "-" "curl/8.5.0"
```
%% config
mode: io
par: 4
%% in The attacker tries the admin page
203.0.113.45 - - [12/Mar/2026:09:03:10 +0100] "GET /admin HTTP/1.1" 403 162 "-" "curl/8.5.0"
%% out
403 GET /admin
%% in A customer adds to the cart
10.10.0.9 - - [12/Mar/2026:09:01:40 +0100] "POST /cart/add HTTP/1.1" 302 0 "-" "Mozilla/5.0 (Android 14)"
%% out
302 POST /cart/add
%% in hidden The SQL injection attempt
203.0.113.45 - - [12/Mar/2026:09:04:01 +0100] "GET /api/products?id=3%27%20OR%20%271%27=%271 HTTP/1.1" 500 431 "-" "sqlmap/1.8"
%% out
500 GET /api/products
%% in hidden The script in the search box
198.51.100.77 - - [12/Mar/2026:09:07:20 +0100] "GET /search?q=%3Cscript%3Ealert(1)%3C/script%3E HTTP/1.1" 200 1893 "-" "Mozilla/5.0 (Windows NT 10.0)"
%% out
200 GET /search
%% starter
# Read a log line and print the status, method and path
%% solution
fields = input().split()
method = fields[5].strip('"')
path = fields[6].split("?")[0]
print(fields[8], method, path)
%% hint
After `.split()`, the method is field 5 (with a quote mark stuck to it), the target is field 6 and the status is field 8.
%% hint
`.strip('"')` removes the quote mark, and `.split("?")[0]` keeps the path before any query.
%% end

%% level l4 | Find the origin
Read an address and print its origin in the form `scheme://host:port`. When the address has no port, use the default: 443 for `https` and 80 for `http`.

For example, `https://shop.tundemart.internal/products` gives `https://shop.tundemart.internal:443`.
%% config
mode: io
par: 6
%% in The shop over HTTPS
https://shop.tundemart.internal/products
%% out
https://shop.tundemart.internal:443
%% in The forgotten server
http://shop.tundemart.internal:8080/todo.txt
%% out
http://shop.tundemart.internal:8080
%% in hidden Plain HTTP
http://www.tundemart.example/prices?item=4
%% out
http://www.tundemart.example:80
%% in hidden A port written out in full
https://staging.tundemart.internal:443/api/products
%% out
https://staging.tundemart.internal:443
%% starter
from urllib.parse import urlsplit

# Read an address and print scheme://host:port
%% solution
from urllib.parse import urlsplit
parts = urlsplit(input())
port = parts.port
if port is None:
    port = 443 if parts.scheme == "https" else 80
print(f"{parts.scheme}://{parts.hostname}:{port}")
%% hint
`urlsplit(address).port` is `None` when the address has no port.
%% hint
`443 if parts.scheme == "https" else 80` picks the default port in one line.
%% hint
Build the answer with an f-string: `f"{parts.scheme}://{parts.hostname}:{port}"`.
%% end

%% level l5 | Read the headers
Write a function `parse_headers(response)` that takes the text of a response's status line and headers, and returns a dictionary from each header name, in lower case, to its value. Skip the status line and any line without a colon, and split each header at its **first** colon only.

For example, `parse_headers("HTTP/1.1 301 Moved Permanently\nLocation: https://staging.tundemart.internal/")` returns `{"location": "https://staging.tundemart.internal/"}`.
%% config
mode: function
function: parse_headers
par: 7
%% call A redirect
parse_headers("HTTP/1.1 301 Moved Permanently\nLocation: https://staging.tundemart.internal/")
%% returns
{"location": "https://staging.tundemart.internal/"}
%% call The shop's home page
parse_headers("HTTP/1.1 200 OK\nServer: nginx/1.18.0 (Ubuntu)\nContent-Type: text/html; charset=utf-8\nSet-Cookie: session=4f2a9c1e7b; Path=/")
%% returns
{"server": "nginx/1.18.0 (Ubuntu)", "content-type": "text/html; charset=utf-8", "set-cookie": "session=4f2a9c1e7b; Path=/"}
%% call hidden No headers
parse_headers("HTTP/1.1 204 No Content")
%% returns
{}
%% call hidden A blank line at the end
parse_headers("HTTP/1.1 200 OK\nX-Frame-Options: DENY\n\n")
%% returns
{"x-frame-options": "DENY"}
%% call hidden Shouting header names
parse_headers("HTTP/1.1 200 OK\nSTRICT-TRANSPORT-SECURITY: max-age=31536000")
%% returns
{"strict-transport-security": "max-age=31536000"}
%% starter
def parse_headers(response):
    # Skip the status line; split each header at its first colon
    pass
%% solution
def parse_headers(response):
    headers = {}
    for line in response.splitlines()[1:]:
        if ":" in line:
            name, value = line.split(":", 1)
            headers[name.strip().lower()] = value.strip()
    return headers
%% hint
`response.splitlines()[1:]` gives every line after the status line.
%% hint
Only split lines that contain `":"`, using `line.split(":", 1)`, then store `name.strip().lower()` and `value.strip()`.
%% end

%% level l6 | Cookie flags
Write a function `cookie_problems(header)` that takes a `Set-Cookie` value and returns a list of the flags it is missing, from `"HttpOnly"`, `"Secure"` and `"SameSite"`, in that order. The flags may be written in any mix of capital letters, and `SameSite` has a value such as `SameSite=Lax`.

For example, the shop's `cookie_problems("session=4f2a9c1e7b; Path=/")` returns `["HttpOnly", "Secure", "SameSite"]`.
%% config
mode: function
function: cookie_problems
par: 6
%% call The shop
cookie_problems("session=4f2a9c1e7b; Path=/")
%% returns
["HttpOnly", "Secure", "SameSite"]
%% call Staging
cookie_problems("session=7c1f9e04a2b86d35f0e1c7a9b4d25e68; Path=/; HttpOnly; Secure; SameSite=Lax")
%% returns
[]
%% call hidden Only SameSite is missing
cookie_problems("sid=81c2d0f4; Secure; HttpOnly")
%% returns
["SameSite"]
%% call hidden Lower-case flags
cookie_problems("token=abc; secure; samesite=strict")
%% returns
["HttpOnly"]
%% call hidden A flag name inside the value does not count
cookie_problems("note=Secure; Path=/")
%% returns
["HttpOnly", "Secure", "SameSite"]
%% starter
def cookie_problems(header):
    # Collect the attribute names, then check the three flags in order
    pass
%% solution
def cookie_problems(header):
    names = []
    for part in header.split(";")[1:]:
        names.append(part.strip().split("=")[0].lower())
    return [flag for flag in ["HttpOnly", "Secure", "SameSite"] if flag.lower() not in names]
%% hint
Skip the first part (the cookie itself) with `header.split(";")[1:]`; a flag hidden inside the cookie's value must not count.
%% hint
For each attribute, keep the text before any `=`, stripped and in lower case.
%% hint
Loop over `["HttpOnly", "Secure", "SameSite"]` and keep each flag whose lower-case form is not among the names.
%% end

%% level l7 | Follow the redirects
`SITE` maps each address to its response: a status code and, for redirects, the `Location` to go to next (`None` otherwise). Write a function `follow(url)` that starts at `url` and follows redirects (`3xx` codes) like `curl -L`, stopping at the first response that is not a redirect, or after **5** redirects, whichever comes first. Return the list of addresses visited, the first one included.

For example, `follow("http://staging.tundemart.internal/")` returns `["http://staging.tundemart.internal/", "https://staging.tundemart.internal/"]`. The last two addresses in `SITE` send you round in a circle, which is why the limit matters.
%% config
mode: function
function: follow
par: 9
%% prelude
SITE = {
    "http://staging.tundemart.internal/": (301, "https://staging.tundemart.internal/"),
    "https://staging.tundemart.internal/": (200, None),
    "http://shop.tundemart.internal/account": (302, "http://shop.tundemart.internal/login"),
    "http://shop.tundemart.internal/login": (200, None),
    "http://shop.tundemart.internal/admin": (403, None),
    "https://old.tundemart.example/": (302, "https://old.tundemart.example/home"),
    "https://old.tundemart.example/home": (302, "https://old.tundemart.example/"),
}
%% call Staging sends HTTP to HTTPS
follow("http://staging.tundemart.internal/")
%% returns
["http://staging.tundemart.internal/", "https://staging.tundemart.internal/"]
%% call The account page wants a login
follow("http://shop.tundemart.internal/account")
%% returns
["http://shop.tundemart.internal/account", "http://shop.tundemart.internal/login"]
%% call hidden No redirect at all
follow("http://shop.tundemart.internal/admin")
%% returns
["http://shop.tundemart.internal/admin"]
%% call hidden Round in a circle
follow("https://old.tundemart.example/")
%% returns
["https://old.tundemart.example/", "https://old.tundemart.example/home", "https://old.tundemart.example/", "https://old.tundemart.example/home", "https://old.tundemart.example/", "https://old.tundemart.example/home"]
%% starter
def follow(url):
    # Visit url, then keep following 3xx answers, at most 5 times
    pass
%% solution
def follow(url):
    visited = [url]
    for hop in range(5):
        status, location = SITE[url]
        if status // 100 != 3:
            break
        url = location
        visited.append(url)
    return visited
%% hint
`for hop in range(5):` runs at most five times, which is the redirect limit.
%% hint
Look up `status, location = SITE[url]`. If `status // 100` is not 3, stop with `break`.
%% hint
Otherwise move on: set `url = location` and add it to the list of visited addresses.
%% end

%% level l8 | Boss: the full response audit
Time for the full review. Write a function `audit(response)` that takes the text of a response's status line and headers, as `curl -I` shows them for a request sent with `Origin: https://evil.example`. Header names may use any capitals. Return a list of findings in this order:

1. `"LEAKS VERSION"` if there is a `Server` header whose value contains a digit.
2. `"MISSING <name>"` for each header in `REQUIRED` that is absent, in the order of `REQUIRED`.
3. `"WEAK COOKIE <name>"` for each `Set-Cookie` line that lacks any of `HttpOnly`, `Secure` or `SameSite`, using the cookie's name. A response can set several cookies, one line each.
4. `"CORS REFLECTS ORIGIN"` if `Access-Control-Allow-Origin` is `https://evil.example` and `Access-Control-Allow-Credentials` is `true`.

For the shop's product API, the answer is every kind of finding at once; staging's home page gives `[]`.
%% config
mode: function
function: audit
par: 18
%% prelude
REQUIRED = ["strict-transport-security", "x-frame-options", "x-content-type-options"]
SHOP_API = """HTTP/1.1 200 OK
Server: nginx/1.18.0 (Ubuntu)
Content-Type: application/json
Set-Cookie: session=4f2a9c1e7b; Path=/
Access-Control-Allow-Origin: https://evil.example
Access-Control-Allow-Credentials: true"""
STAGING = """HTTP/1.1 200 OK
Server: nginx
Set-Cookie: session=7c1f9e04a2b86d35f0e1c7a9b4d25e68; Path=/; HttpOnly; Secure; SameSite=Lax
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Frame-Options: DENY
X-Content-Type-Options: nosniff"""
%% call The shop's product API
audit(SHOP_API)
%% returns
["LEAKS VERSION", "MISSING strict-transport-security", "MISSING x-frame-options", "MISSING x-content-type-options", "WEAK COOKIE session", "CORS REFLECTS ORIGIN"]
%% call Staging
audit(STAGING)
%% returns
[]
%% call hidden The forgotten server on port 8080
audit("HTTP/1.0 200 OK\nServer: SimpleHTTP/0.6 Python/3.10.12\nContent-Type: text/plain")
%% returns
["LEAKS VERSION", "MISSING strict-transport-security", "MISSING x-frame-options", "MISSING x-content-type-options"]
%% call hidden Two cookies, one weak, odd capitals
audit("HTTP/1.1 200 OK\nstrict-transport-security: max-age=63072000\nX-FRAME-OPTIONS: SAMEORIGIN\nX-Content-Type-Options: nosniff\nSet-Cookie: theme=dark; Path=/\nSET-COOKIE: sid=8d1e44c0; Secure; HttpOnly; SameSite=Strict")
%% returns
["WEAK COOKIE theme"]
%% call hidden A wildcard is not a reflection
audit("HTTP/1.1 200 OK\nStrict-Transport-Security: max-age=31536000\nX-Frame-Options: DENY\nX-Content-Type-Options: nosniff\nAccess-Control-Allow-Origin: *")
%% returns
[]
%% call hidden Reflected, but without credentials
audit("HTTP/1.1 200 OK\nX-Frame-Options: DENY\nX-Content-Type-Options: nosniff\nStrict-Transport-Security: max-age=31536000\nAccess-Control-Allow-Origin: https://evil.example")
%% returns
[]
%% starter
def audit(response):
    # 1. Read the headers, keeping every Set-Cookie line
    # 2. Version leak, 3. missing headers, 4. weak cookies, 5. CORS
    pass
%% solution
def audit(response):
    headers, cookies, findings = {}, [], []
    for line in response.splitlines()[1:]:
        if ":" in line:
            name, value = line.split(":", 1)
            headers[name.strip().lower()] = value.strip()
            if name.strip().lower() == "set-cookie":
                cookies.append(value.strip())
    if any(character.isdigit() for character in headers.get("server", "")):
        findings.append("LEAKS VERSION")
    findings += ["MISSING " + name for name in REQUIRED if name not in headers]
    for cookie in cookies:
        flags = [part.strip().split("=")[0].lower() for part in cookie.split(";")[1:]]
        if not all(flag in flags for flag in ["httponly", "secure", "samesite"]):
            findings.append("WEAK COOKIE " + cookie.split("=")[0])
    if headers.get("access-control-allow-origin") == "https://evil.example" and headers.get("access-control-allow-credentials") == "true":
        findings.append("CORS REFLECTS ORIGIN")
    return findings
%% hint
Read the headers into a dictionary as in level 5, but also keep a list of every `Set-Cookie` value: a dictionary would only remember the last one.
%% hint
For the version, `any(character.isdigit() for character in headers.get("server", ""))` works even when there is no `Server` header.
%% hint
For each cookie, collect its attribute names as in level 6. The cookie's name is the text before the first `=`.
%% hint
Check the findings in the order the list asks for, appending to one `findings` list as you go.
%% end
