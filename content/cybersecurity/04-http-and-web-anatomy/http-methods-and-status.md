---
title: "Requests, Responses and Status Codes"
---
When Amara taps **Order** on TundeMart's website, her phone sends the server a short message: a **request**. The server sends one back: a **response**. Every web page, every image, every login and every order is one of these exchanges, written in a language called **HTTP** (HyperText Transfer Protocol).

Here is the good news for a beginner: HTTP is plain text. You can read every word of it, and so can an attacker. Most web attacks are nothing more than unusual requests, and most web defences are careful responses. In this module you will learn to read both, starting in this lesson with the shape of a request, the **methods** that say what a request wants, and the **status codes** that say how it went.

## A request and a response

An HTTP request has up to four parts: a **request line** (what you want), **headers** (extra details, one per line), a **blank line**, and sometimes a **body** (data you are sending, such as a form). A response has the same shape, except that the first line is a **status line** saying how it went.

```python run
request = """GET /search?q=garri HTTP/1.1
Host: shop.tundemart.internal
User-Agent: Mozilla/5.0 (Android 14)
Accept: text/html

"""
lines = request.splitlines()
method, target, version = lines[0].split()
print("Method:", method)
print("Target:", target)
print("Version:", version)
print("Headers:", lines[1:4])
```

`curl -i` shows you a real response, status line and headers included. Try the shop's home page:

```shell sim label="Analyst workstation"
curl -i http://shop.tundemart.internal/
```

`HTTP/1.1 200 OK` is the status line: version, **status code**, and a short reason. Below it come the headers, then a blank line, then the page itself. The next lesson is all about those headers.

## Reading a URL

The address you type is a **URL**, and each part of it has a job: the **scheme** (`http` or `https`), the **host** (which server), an optional **port**, the **path** (which page) and an optional **query string** after `?`, made of `name=value` pairs joined by `&`. Query strings are where users, and attackers, type things the server will read.

```python run
from urllib.parse import urlsplit, parse_qs

url = "https://shop.tundemart.internal/search?q=garri&page=2"
parts = urlsplit(url)
print("Scheme:", parts.scheme)
print("Host:", parts.hostname)
print("Path:", parts.path)
print("Query:", parse_qs(parts.query))
```

`urlsplit()` cuts a URL into its parts, and `parse_qs()` turns the query string into a dictionary. Each value is a list, because a name may appear more than once.

## Methods: what the request wants

The first word of a request is its **method**, the verb that says what the client wants to do:

| Method | Meaning |
| --- | --- |
| `GET` | read something; should never change anything |
| `POST` | send data, such as a login form or an order |
| `PUT` / `PATCH` | replace or change something |
| `DELETE` | remove something |
| `HEAD` | like `GET`, but send only the headers |
| `OPTIONS` | ask which methods are allowed |

The rule that `GET` never changes anything matters for security: links, images and browser previews all use `GET`, so a `GET` that deleted an order could be triggered by anyone who got you to load a link. `curl` uses `GET` unless told otherwise; `-I` sends `HEAD`, `-X` names any method, and `-d` sends form data with `POST`.

```shell sim label="Analyst workstation"
curl -I http://shop.tundemart.internal/
curl -i -X POST -d "user=amara&password=guess" http://shop.tundemart.internal/login
curl -i -X DELETE "http://shop.tundemart.internal/api/products?id=1"
```

Form data sent with `POST` travels in the request **body**, in the same `name=value&name=value` shape as a query string:

```python run
from urllib.parse import parse_qs

body = "user=amara&password=guess"
print(parse_qs(body))
print("Over plain http://, anyone on the network path can read this.")
```

That is why login pages must only ever be served over `https://`, which encrypts the whole request. The `POST` to the login page comes back `200 OK` with "Wrong user name or password", which is fine. The `DELETE` comes back `405 Method Not Allowed`, with an `Allow` header listing what the product list does accept: a good answer, because a shop's product list should not be deletable by strangers.

%% question q-http-method | choice
A developer builds a link, `/orders/4471/cancel`, that cancels an order as soon as it is opened with `GET`. Why is this a security problem?
%% choice
`GET` requests are always encrypted, so the server cannot read them
%% choice correct
Anything that loads a link, such as an image tag on another site or a chat preview, could cancel orders without the owner choosing to
%% choice
`GET` is slower than `POST`, so attackers have more time
%% explain
`GET` is meant to be safe to repeat and to trigger by accident: browsers prefetch links, chat apps load previews and other websites can embed them. Actions that change things belong behind `POST` (or `DELETE`), with the protections Module 10 covers.
%% end

## Status codes: how it went

The three-digit **status code** tells the client how the request went. The first digit gives the family:

| Family | Meaning | Common codes |
| --- | --- | --- |
| `2xx` | success | `200 OK`, `201 Created`, `204 No Content` |
| `3xx` | go somewhere else | `301 Moved Permanently`, `302 Found`, `304 Not Modified` |
| `4xx` | the **client** made a mistake | `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `405 Method Not Allowed`, `429 Too Many Requests` |
| `5xx` | the **server** failed | `500 Internal Server Error`, `502 Bad Gateway`, `503 Service Unavailable` |

`401` means "I don't know who you are: log in", while `403` means "I know who you are, or don't care, and the answer is no".

```shell sim label="Analyst workstation"
curl -i http://shop.tundemart.internal/account
curl -I http://www.tundemart.example
curl -i http://shop.tundemart.internal/admin
curl -i http://shop.tundemart.internal/nothere
```

`/account` sends you to the login page with `302` and a `Location` header, because you are not logged in. The public website answers plain `http` with `301`, sending you to `https`. `/admin` is `403 Forbidden` and the made-up page is `404`. Now compare how the two servers handle a broken request:

```shell sim label="Analyst workstation"
curl -i "http://shop.tundemart.internal/api/products?id=1"
curl -i "http://shop.tundemart.internal/api/products?id=abc"
curl -i "https://staging.tundemart.internal/api/products?id=abc"
```

Asking the shop for product `abc` crashes it with a `500`, and the error message names the database (MySQL) and shows the text that broke the query. Staging answers `400 Bad Request` with a plain sentence: it checked the input before using it. That `500` is a strong hint that the shop builds its database queries from raw input, which Module 9 explores.

```python run
for code in [200, 302, 403, 404, 500]:
    family = code // 100
    print(code, f"{family}xx")
```

`//` divides and throws away the remainder, so `404 // 100` is `4`. An f-string, `f"..."`, puts the value inside the braces into the text.

%% redteam Errors that talk too much
An error that names the database and echoes the query tells an attacker exactly how to shape the next attempt. Automated tools look for these messages first.
%% end

%% blueteam Fail plainly, log richly
Show users a short, generic error and keep the details in the server's own logs. Staging's `400` with "id must be a whole number" helps a genuine user and gives an attacker nothing.
%% end

## Status codes as evidence

Status codes in a web log tell a story at a glance. A burst of `404`s from one address is someone hunting for files that might exist. A run of `401`s or failed logins is password guessing. `500`s mean something broke, and on Thursday morning they came from requests labelled `sqlmap`. The web log from Module 2 is attached to this lesson.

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

families = Counter()
for line in open("access.log").read().splitlines():
    status = int(line.split()[8])
    families[f"{status // 100}xx"] += 1
print(families)
```

A `Counter` starts every count at 0, so `+= 1` (add one) works even for a family seen for the first time.

```python run
for line in open("access.log").read().splitlines():
    fields = line.split()
    method, path, status = fields[5].strip('"'), fields[6], int(fields[8])
    if status >= 400:
        print(status, method, path, "from", fields[0])
```

In the log, the method has a quote mark stuck to it (`"GET`), which `strip('"')` removes. Every error came from the two addresses you already know about.

%% question q-http-family | predict
What does this program print?

```python
codes = [200, 301, 404, 500, 503]
print([code // 100 for code in codes].count(5))
```
%% answer
2
%% explain
The list becomes `[2, 3, 4, 5, 5]`: each code's family. Two codes, `500` and `503`, are in the `5xx` family, which means the server failed. A rising count of `5xx` responses is often the first sign of an attack or an outage.
%% end

## Your turn

%% exercise ex-http-family | Which family?
`code` holds a status code. Print its family, written like `4xx`.

```output
4xx
```
%% starter
code = 404
# Print the family, such as 4xx
%% solution
code = 404
print(f"{code // 100}xx")
%% tests
expect_output("4xx")
check("4xx" not in source(), "works the family out instead of typing it")
%% hint
`code // 100` gives the first digit.
%% hint
Put it in an f-string: `f"{code // 100}xx"`.
%% end

%% exercise ex-http-line | Read a request line
Write a function `parse_request_line(line)` that takes a request line such as `"GET /search?q=garri HTTP/1.1"` and returns a dictionary with the keys `"method"`, `"path"` and `"version"`. The path is the target **without** its query string.

For example, `parse_request_line("GET /search?q=garri HTTP/1.1")` returns `{"method": "GET", "path": "/search", "version": "HTTP/1.1"}`.
%% starter
def parse_request_line(line):
    # Split into method, target and version, then drop the query from the target
    pass
%% solution
def parse_request_line(line):
    method, target, version = line.split()
    path = target.split("?")[0]
    return {"method": method, "path": path, "version": version}
%% tests
expect(parse_request_line("GET /search?q=garri HTTP/1.1"), {"method": "GET", "path": "/search", "version": "HTTP/1.1"}, "a search")
expect(parse_request_line("POST /login HTTP/1.1"), {"method": "POST", "path": "/login", "version": "HTTP/1.1"}, "a login with no query")
expect(parse_request_line("DELETE /api/products?id=1&force=yes HTTP/2"), {"method": "DELETE", "path": "/api/products", "version": "HTTP/2"}, "two query values")
%% hint
`line.split()` gives three pieces: store them with `method, target, version = line.split()`.
%% hint
`target.split("?")[0]` is everything before the question mark, or the whole target if there is none.
%% end

%% exercise ex-http-summary | Challenge: errors by address
Write a function `errors_by_ip(lines)` that takes web log lines like those in `access.log` and returns a dictionary from each address (the first field) to the number of its responses with a status of 400 or more (the ninth field). Addresses with no errors are left out.

For the attached log, the result is `{"203.0.113.45": 4}`.
%% starter
def errors_by_ip(lines):
    # Count status codes of 400 or more for each address
    pass
%% solution
def errors_by_ip(lines):
    counts = {}
    for line in lines:
        fields = line.split()
        if int(fields[8]) >= 400:
            counts[fields[0]] = counts.get(fields[0], 0) + 1
    return counts
%% tests
log = open("access.log").read().splitlines()
expect(errors_by_ip(log), {"203.0.113.45": 4}, "the attached log")
t = '[12/Mar/2026:10:00:00 +0100]'
expect(errors_by_ip([f'192.0.2.1 - - {t} "GET / HTTP/1.1" 200 5 "-" "x"']), {}, "no errors")
expect(errors_by_ip([f'192.0.2.1 - - {t} "GET /a HTTP/1.1" 404 5 "-" "x"', f'192.0.2.2 - - {t} "GET /b HTTP/1.1" 503 5 "-" "x"', f'192.0.2.1 - - {t} "GET /c HTTP/1.1" 401 5 "-" "x"']), {"192.0.2.1": 2, "192.0.2.2": 1}, "two addresses")
%% hint
After `line.split()`, the address is `fields[0]` and the status is `fields[8]`. Turn the status into a number with `int()` before comparing.
%% hint
`counts.get(ip, 0) + 1` adds one, starting from 0 the first time an address appears.
%% end

## What you learned

- HTTP is a plain-text exchange: a **request** (request line, headers, blank line, body) and a **response** (status line, headers, blank line, body).
- A **URL** has a scheme, host, optional port, path and **query string**; `urlsplit()` and `parse_qs()` take it apart.
- **Methods** say what a request wants: `GET` reads and must never change anything; `POST`, `PUT`, `PATCH` and `DELETE` change things; `HEAD` and `OPTIONS` ask about them.
- **Status codes** come in families: `2xx` success, `3xx` go elsewhere, `4xx` client mistake, `5xx` server failure. `401` means "log in", `403` means "no".
- Detailed errors, like the shop's `500` naming MySQL, help attackers; staging's plain `400` is the better pattern.
- In logs, bursts of `404`, `401` and `500` responses are evidence of probing, guessing and attacks.
