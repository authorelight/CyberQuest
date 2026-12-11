---
title: "HTTP and Web Anatomy: cheat sheet"
---
## Requests and responses

```text
GET /search?q=garri HTTP/1.1          request line: method, target, version
Host: shop.tundemart.internal         headers, one per line
                                      blank line, then an optional body

HTTP/1.1 200 OK                       status line: version, code, reason
Content-Type: text/html               headers, blank line, then the page
```

URL parts: `scheme://host:port/path?query`. Query and form bodies use `name=value&name=value`.

| Method | Use | | Family | Meaning | Examples |
| --- | --- | --- | --- | --- | --- |
| `GET` | read, never change | | `2xx` | success | 200, 201, 204 |
| `POST` | send data (forms, logins) | | `3xx` | go elsewhere (`Location`) | 301, 302, 304 |
| `PUT` / `PATCH` | replace / change | | `4xx` | client mistake | 400, 401 log in, 403 no, 404, 405, 429 |
| `DELETE` | remove | | `5xx` | server failed | 500, 502, 503 |
| `HEAD` / `OPTIONS` | headers only / what is allowed | | | | |

## Headers

- Request headers (`Host`, `User-Agent`, `Cookie`, `Referer`, `Origin`) are written by the client: never trust them for access.
- `Server: nginx/1.18.0 (Ubuntu)` leaks a version; `Server: nginx` does not.

| Security header | Switches on |
| --- | --- |
| `Strict-Transport-Security: max-age=31536000` | HTTPS only, for a year (HSTS) |
| `Content-Security-Policy` | allowed sources for scripts, images, frames |
| `X-Frame-Options: DENY` | no framing, so no clickjacking |
| `X-Content-Type-Options: nosniff` | no guessing of file types |
| `Referrer-Policy: strict-origin-when-cross-origin` | share only the site name with other sites |

## Cookies and sessions

- Server: `Set-Cookie: session=ID; Path=/; HttpOnly; Secure; SameSite=Lax`. Browser: `Cookie: session=ID`.
- **HttpOnly**: scripts cannot read it. **Secure**: HTTPS only. **SameSite**: other sites cannot make the browser send it (CSRF). No `Expires`/`Max-Age`: deleted when the browser closes.
- Session ID = long random ticket (`secrets.token_hex(16)`); facts stay in the server's session store. Base64 is not encryption.
- New ID at login (session fixation); delete the session on the server at logout.

## Origins and CORS

- Origin = scheme + host + port (defaults 443 `https`, 80 `http`). Pages may **send** anywhere but only **read** their own origin.
- `Access-Control-Allow-Origin: <origin>` allows reading; `Access-Control-Allow-Credentials: true` allows it with cookies; `Vary: Origin` for caches. `*` never works with cookies.
- Danger: reflecting any `Origin` with credentials. Allowlists compare whole origins exactly, never `endswith` or "contains".
- `OPTIONS` **preflight** comes before requests that could change things.

## Commands

```shell
curl -i URL                         # status line and headers, then the page
curl -I URL                         # headers only (HEAD)
curl -v URL                         # > request lines, < response lines
curl -sIL URL                       # follow redirects, show every hop
curl -X DELETE URL                  # choose the method
curl -d "user=a&password=b" URL     # POST form data
curl -A "Name" -H "Origin: https://evil.example" URL   # set request headers
curl -b "session=VALUE" URL         # send a cookie
```

## Python patterns from this module

```python
from urllib.parse import urlsplit, parse_qs
parts = urlsplit("https://shop.tundemart.internal:8443/search?q=garri")
parts.scheme, parts.hostname, parts.port, parts.path      # port is None if absent
parse_qs(parts.query)                                     # {'q': ['garri']}

family = f"{404 // 100}xx"                                # '4xx'

headers = {}
for line in response.splitlines()[1:]:                    # skip the status line
    if ":" in line:
        name, value = line.split(":", 1)                  # first colon only
        headers[name.strip().lower()] = value.strip()

parts = [p.strip() for p in "sid=1; Path=/; HttpOnly".split(";")]
name, value = parts[0].split("=", 1)                      # the cookie itself
flags = [p.split("=")[0].lower() for p in parts[1:]]      # ['path', 'httponly']

import secrets
session_id = secrets.token_hex(16)                        # 32 random hex digits

ALLOWED = {"https://www.tundemart.example"}
origin in ALLOWED                                         # exact match only
```
