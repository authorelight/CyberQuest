---
title: "HTTP and Web Anatomy: module quiz"
pass: 70
---
Twelve questions on the whole module: requests and status codes, headers, cookies and sessions, and origins and CORS. Several show a short program; work out what each line does before you answer.

%% question q1 | choice
Asked for product `abc`, the shop answers `500 Internal Server Error` with a MySQL error message, while staging answers `400 Bad Request` with "id must be a whole number". Which statement is right?
%% choice
Both answers are equally good, because both report an error
%% choice correct
The shop crashed on unexpected input and leaked details; staging checked the input and refused it plainly
%% choice
The `400` is worse, because `4xx` codes are more serious than `5xx` codes
%% explain
A `5xx` means the server itself failed, and the shop's message even names the database and echoes the broken query: a gift to attackers. A `4xx` says "your request was wrong", and staging's short message helps genuine users without revealing anything.
%% end

%% question q2 | order
Put the lines in order so the program counts the `4xx` responses and prints `2`. One line does not belong.
%% lines
from collections import Counter
codes = [200, 404, 500, 403]
families = Counter()
for code in codes:
    families[code // 100] += 1
print(families[4])
%% distractors
    families[code % 100] += 1
%% expected
2
%% explain
`code // 100` keeps the first digit, the family, so `404` and `403` both count under `4`. The distractor uses `%`, which keeps the remainder (`4`, `0`, `0`, `3`) and mixes the families up.
%% end

%% question q3 | multi
Select every method that is expected **not** to change anything on the server.
%% choice correct
`GET`
%% choice correct
`HEAD`
%% choice
`POST`
%% choice correct
`OPTIONS`
%% choice
`DELETE`
%% explain
`GET` reads, `HEAD` reads only the headers and `OPTIONS` asks what is allowed. `POST` and `DELETE` are meant to change things, so they belong behind logins and protections against forged requests.
%% end

%% question q4 | predict
What does this program print?

```python
line = "Server: nginx/1.18.0 (Ubuntu)"
name, value = line.split(":", 1)
print(name.lower(), value.split("/")[0].strip())
```
%% answer
server nginx
%% explain
`split(":", 1)` gives `"Server"` and `" nginx/1.18.0 (Ubuntu)"`. The name becomes `server`; splitting the value at `/` keeps `" nginx"`, and `.strip()` removes the space. Everything after the slash is the version a careful server would hide.
%% end

%% question q5 | multi
A server sends this response. Select every real finding.

```text
HTTP/1.1 200 OK
Server: Apache/2.4.29 (Ubuntu)
Set-Cookie: sid=81c2; Path=/; Secure
X-Frame-Options: DENY
```
%% choice correct
The `Server` header gives away the exact software version
%% choice correct
Scripts in the page can read the session cookie
%% choice
The session cookie can travel over plain `http://`
%% choice correct
There is no `Strict-Transport-Security` header
%% choice
Other websites can show this page inside a frame
%% explain
The version leaks, the cookie lacks `HttpOnly` (so scripts can read it) and there is no HSTS. The cookie does have `Secure`, so it stays on HTTPS, and `X-Frame-Options: DENY` stops framing. The ID `81c2` is also far too short to be safe.
%% end

%% question q6 | fill
Fill in the blank so each header line is split at its first colon only, and the program prints `DENY`.

```python
headers = {}
for line in ["Server: nginx", "X-Frame-Options: DENY"]:
    name, value = line.split(":", ___)
    headers[name.lower()] = value.strip()
print(headers["x-frame-options"])
```
%% answer
1 | maxsplit=1
%% expected
DENY
%% explain
The second argument to `split()` is the most splits to make. With `1`, a value that contains colons of its own, like `https://staging.tundemart.internal/`, stays in one piece.
%% end

%% question q7 | choice
Attackers have found a way to run a script inside the shop's pages. Which cookie attribute stops that script reading the session cookie through `document.cookie`?
%% choice
`Secure`
%% choice correct
`HttpOnly`
%% choice
`Path=/`
%% choice
`Max-Age=3600`
%% explain
`HttpOnly` hides the cookie from scripts while the browser still sends it with requests. `Secure` keeps it on HTTPS, `Path` limits which pages receive it and `Max-Age` sets when it expires: none of them stops a script reading it.
%% end

%% question q8 | predict
What does this program print?

```python
sessions = {"8f2c91d04b": "amara"}
print(sessions.get("8f2c91d04b", "nobody"), sessions.get("1234567890", "nobody"))
```
%% answer
amara nobody
%% explain
The first ID is in the session store, so it belongs to `amara`; the second is not, so `get()` returns the fallback. This is how a server decides who sent a request: whoever presents a known ID is that user.
%% end

%% question q9 | multi
Select every address with the same origin as `https://www.tundemart.example/prices`.
%% choice correct
`https://www.tundemart.example/cart`
%% choice correct
`https://www.tundemart.example:443/`
%% choice
`https://tundemart.example/prices`
%% choice
`http://www.tundemart.example/prices`
%% explain
An origin is scheme, host and port. The first changes only the path; the second writes out the default `https` port. `tundemart.example` is a different host from `www.tundemart.example`, and `http` is a different scheme (and port).
%% end

%% question q10 | choice
Which response lets **any** website read an API's answers with the visitor's cookies attached?
%% choice
`Access-Control-Allow-Origin: https://www.tundemart.example` with `Vary: Origin`
%% choice
No CORS headers at all
%% choice correct
`Access-Control-Allow-Origin` set to whatever `Origin` was sent, with `Access-Control-Allow-Credentials: true`
%% choice
`Access-Control-Allow-Origin: *` without credentials
%% explain
Reflecting every origin with credentials trusts the whole web with logged-in answers, and it is what the shop's product API does. A `*` is refused by browsers when cookies are sent, and no headers at all keeps the same-origin policy in force.
%% end

%% question q11 | fill
Fill in the blank so the program checks the origin against the allowlist exactly, and prints `False`.

```python
ALLOWED = {"https://www.tundemart.example", "https://tundemart.example"}
origin = "https://evil-tundemart.example"
print(origin ___ ALLOWED)
```
%% answer
in
%% expected
False
%% explain
`in` asks whether the whole origin is one of the allowed ones. The look-alike domain ends with `tundemart.example`, which would fool an `endswith` check, but it is not in the set.
%% end

%% question q12 | predict
What does this program print?

```python
from urllib.parse import urlsplit
parts = urlsplit("https://shop.tundemart.internal:8443/cart?item=3")
print(parts.hostname, parts.port, parts.path)
```
%% answer
shop.tundemart.internal 8443 /cart
%% explain
`urlsplit()` cuts the address into parts: the host, the port as a number, and the path, which stops before the `?`. The query, `item=3`, is in `parts.query`.
%% end
