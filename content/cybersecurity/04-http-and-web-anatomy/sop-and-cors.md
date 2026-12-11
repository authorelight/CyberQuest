---
title: "Origins, the Same-Origin Policy and CORS"
---
Amara is logged in to the shop in one browser tab. In another tab she opens a recipe website a friend shared. That recipe site runs its own scripts in her browser. Could those scripts quietly load her shop account page, cookie and all, and read her name, address and orders?

If they could, every website you visited could read your email, your bank balance and your messages. The reason they cannot is a browser rule called the **same-origin policy**. Picture a block of flats: anyone may knock on any door, but you may only look inside your own flat. In this lesson you will learn what counts as "your own flat", how a server can invite another website in with **CORS**, and how a careless invitation, like the one the shop sends, throws the door wide open.

## What is an origin?

An **origin** is three things together: the **scheme**, the **host** and the **port**. Two addresses have the same origin only if all three match. The path does not matter.

| Compared with `https://shop.tundemart.internal/products` | Same origin? | Why |
| --- | --- | --- |
| `https://shop.tundemart.internal/api/products?id=1` | yes | only the path differs |
| `http://shop.tundemart.internal/products` | no | different scheme |
| `https://shop.tundemart.internal:8443/` | no | different port |
| `https://staging.tundemart.internal/` | no | different host |
| `https://evil.example/steal` | no | nothing matches |

When an address does not show a port, the scheme's default applies: 443 for `https` and 80 for `http`.

```python run
from urllib.parse import urlsplit

def origin_of(url):
    parts = urlsplit(url)
    port = parts.port
    if port is None:
        port = 443 if parts.scheme == "https" else 80
    return f"{parts.scheme}://{parts.hostname}:{port}"

page = "https://shop.tundemart.internal/products"
for other in ["https://shop.tundemart.internal/api/products?id=1",
              "http://shop.tundemart.internal/products",
              "https://shop.tundemart.internal:8443/",
              "https://staging.tundemart.internal/",
              "https://evil.example/steal"]:
    print(origin_of(other) == origin_of(page), other)
```

`urlsplit()` gives `.port` as `None` when the address has no port, so the function fills in the default. `443 if ... else 80` picks one of two values in a single line.

%% question q-sop-same | multi
Select every address with the same origin as `https://shop.tundemart.internal/products`.
%% choice correct
`https://shop.tundemart.internal/cart?item=3`
%% choice correct
`https://shop.tundemart.internal:443/login`
%% choice
`http://shop.tundemart.internal/products`
%% choice
`https://www.shop.tundemart.internal/products`
%% explain
The first only changes the path and query. The second writes the default port out in full, which changes nothing. The third uses `http` (a different scheme and port), and the fourth is a different host: `www.shop.tundemart.internal` is not `shop.tundemart.internal`.
%% end

## Send, but do not read

The same-origin policy is often misunderstood, so here is the precise rule. A page **may send** requests to any origin: links, forms, images and scripts have always worked across sites. What a page **may not do** is **read the response** from another origin with its scripts, unless that origin agrees.

So when the recipe site's script asks for `https://shop.tundemart.internal/account`, the browser sends the request, cookies and all (unless `SameSite` stops them). The shop answers. Then the browser checks the origins, and because they differ, it keeps the answer away from the recipe site's script.

```python run
def browser(page_origin, response_origin):
    print("Request sent from", page_origin, "to", response_origin)
    if page_origin == response_origin:
        print("  Same origin: the script may read the answer")
    else:
        print("  Different origin: the answer is hidden unless the server allows it")

browser("https://shop.tundemart.internal:443", "https://shop.tundemart.internal:443")
browser("https://recipes.example:443", "https://shop.tundemart.internal:443")
```

Notice the gap: sending still happens. That is why the **sending** attack, cross-site request forgery, needs its own defence (the `SameSite` cookie flag from the last lesson), while the **reading** attack is stopped by this policy.

## CORS: when a server says "you may read"

Sometimes a website genuinely needs another origin to read its data. TundeMart's public website, `https://www.tundemart.example`, could show live prices from the shop's product API. **CORS** (Cross-Origin Resource Sharing) lets the server grant that permission with response headers. The browser announces the page's origin in an `Origin` request header, and the server replies:

| Response header | Means |
| --- | --- |
| `Access-Control-Allow-Origin` | this origin may read the answer (`*` means any origin) |
| `Access-Control-Allow-Credentials: true` | it may read it even when cookies were sent |
| `Vary: Origin` | the answer depends on the `Origin` header, so caches must not mix answers up |

Ask staging the way the browser would, first from the public website and then from a stranger:

```shell sim label="Analyst workstation"
curl -I -H "Origin: https://www.tundemart.example" "https://staging.tundemart.internal/api/products?id=1"
curl -I -H "Origin: https://evil.example" "https://staging.tundemart.internal/api/products?id=1"
```

Staging names the public website in `Access-Control-Allow-Origin` and says nothing at all to `evil.example`: no header, so the browser keeps the answer hidden. Now the shop:

```shell sim label="Analyst workstation"
curl -v -H "Origin: https://evil.example" "http://shop.tundemart.internal/api/products?id=1"
```

The shop repeats back whatever origin it is sent, and adds `Access-Control-Allow-Credentials: true`. Any website at all may read this API's answers, with the visitor's cookies attached. This API only returns product prices, which are public anyway, so here the harm is small. The same setting on an orders or account API would let any website a customer visits read their name, phone number and address.

Browsers refuse to combine `*` with credentials, which is why lazy configurations **reflect** the origin instead: it gets around the safety check while looking specific.

```python run
def can_read(page_origin, headers, with_cookies):
    allowed = headers.get("access-control-allow-origin")
    if allowed is None:
        return False
    if with_cookies:
        return allowed == page_origin and headers.get("access-control-allow-credentials") == "true"
    return allowed == "*" or allowed == page_origin

shop = {"access-control-allow-origin": "https://evil.example", "access-control-allow-credentials": "true"}
staging = {}
print("evil.example reads the shop:", can_read("https://evil.example", shop, True))
print("evil.example reads staging:", can_read("https://evil.example", staging, True))
```

This is the browser's decision written in Python, simplified. With cookies, the server must name the exact origin **and** allow credentials.

%% redteam The one-header test
Testers send `Origin: https://evil.example` to every API they find. If their own made-up origin comes back with `Access-Control-Allow-Credentials: true`, any website can read that API on behalf of its logged-in users.
%% end

%% question q-cors-reflect | choice
An API answers every request with `Access-Control-Allow-Origin` set to whatever origin was sent, plus `Access-Control-Allow-Credentials: true`. What can a hostile website do?
%% choice
Nothing, because the browser blocks every cross-origin request
%% choice correct
Make a visitor's browser request the API with their cookies, and read the answer
%% choice
Change the API's code on the server
%% explain
Reflecting the origin with credentials tells the browser that **every** website is trusted to read logged-in answers. The hostile site's script sends the request, the visitor's cookies go along, and the browser hands the response to the attacker's script.
%% end

## Preflight: asking first

For requests that could change something, such as `PUT`, `DELETE` or requests with unusual headers, the browser asks permission **before** sending the real request. This first request is an `OPTIONS` request called the **preflight**.

```shell sim label="Analyst workstation"
curl -i -X OPTIONS -H "Origin: https://evil.example" "http://shop.tundemart.internal/api/products"
curl -i -X OPTIONS -H "Origin: https://evil.example" "https://staging.tundemart.internal/api/products"
```

The shop tells `evil.example` it is welcome; staging gives it no CORS headers, so a browser would never send the real request.

```python run
SIMPLE_METHODS = {"GET", "HEAD", "POST"}

for method in ["GET", "POST", "DELETE", "PUT"]:
    if method in SIMPLE_METHODS:
        print(method, "is sent straight away")
    else:
        print(method, "waits for an OPTIONS preflight")
```

A set, written with braces, holds each value once and answers `in` quickly. (Real browsers also preflight a `POST` with unusual headers or a JSON body.)

## Allowlists and their traps

The fix for the shop is an **allowlist**: the exact origins that may read the API. Developers often write the check carelessly. Here are three origins, two of which belong to attackers, run through two common checks:

```python run
from urllib.parse import urlsplit

for origin in ["https://www.tundemart.example",
               "https://evil-tundemart.example",
               "https://tundemart.example.evil.example"]:
    host = urlsplit(origin).hostname
    careless = host.endswith("tundemart.example")
    print(careless, origin)
```

`endswith("tundemart.example")` accepts `evil-tundemart.example`, a name anyone can register for a few thousand naira. A check that the text merely **contains** "tundemart" would accept all three. The safe version compares whole origins against a set:

```python run
ALLOWED = {"https://www.tundemart.example", "https://tundemart.example"}

for origin in ["https://www.tundemart.example",
               "https://evil-tundemart.example",
               "http://www.tundemart.example"]:
    print(origin in ALLOWED, origin)
```

An exact match even catches the plain `http` copy of the real website, which an attacker on the same network could fake.

%% blueteam Name origins exactly
List the full origins that may read each API, compare whole strings, send `Vary: Origin`, and only allow credentials where the API really needs them. Staging does all four.
%% end

%% question q-cors-predict | predict
What does this program print?

```python
origin = "https://shop.tundemart.example.evil.example"
print(origin.endswith("tundemart.example"), "tundemart" in origin)
```
%% answer
False True
%% explain
The address ends with `evil.example`, so `endswith` is `False` this time, but the text does contain "tundemart". A "contains" check would let this attacker's origin in. Only an exact comparison against a list of full origins is safe.
%% end

## Your turn

%% exercise ex-cors-parts | Scheme, host and port
`url` holds an address. Using `urlsplit()`, print its scheme, host and port, separated by spaces.

```output
https shop.tundemart.internal 8443
```
%% starter
from urllib.parse import urlsplit

url = "https://shop.tundemart.internal:8443/cart?item=3"
# Print the scheme, host and port
%% solution
from urllib.parse import urlsplit

url = "https://shop.tundemart.internal:8443/cart?item=3"
parts = urlsplit(url)
print(parts.scheme, parts.hostname, parts.port)
%% tests
expect_output("https shop.tundemart.internal 8443")
check(calls("urlsplit"), "uses urlsplit()")
%% hint
`parts = urlsplit(url)` gives an object with `.scheme`, `.hostname` and `.port`.
%% hint
`print()` with several values separates them with spaces.
%% end

%% exercise ex-cors-same | Same origin?
Write a function `same_origin(a, b)` that returns `True` when the two addresses have the same scheme, host and port, and `False` otherwise. Remember the default ports: 443 for `https` and 80 for `http`.
%% starter
from urllib.parse import urlsplit

def same_origin(a, b):
    # Compare scheme, host and port, filling in default ports
    pass
%% solution
from urllib.parse import urlsplit

def origin_of(url):
    parts = urlsplit(url)
    port = parts.port
    if port is None:
        port = 443 if parts.scheme == "https" else 80
    return (parts.scheme, parts.hostname, port)

def same_origin(a, b):
    return origin_of(a) == origin_of(b)
%% tests
expect(same_origin("https://shop.tundemart.internal/a", "https://shop.tundemart.internal/b?x=1"), True, "only the path differs")
expect(same_origin("https://shop.tundemart.internal/", "https://shop.tundemart.internal:443/"), True, "the default port written out")
expect(same_origin("http://shop.tundemart.internal/", "https://shop.tundemart.internal/"), False, "different schemes")
expect(same_origin("https://shop.tundemart.internal/", "https://shop.tundemart.internal:8443/"), False, "different ports")
expect(same_origin("https://shop.tundemart.internal/", "https://staging.tundemart.internal/"), False, "different hosts")
expect(same_origin("http://shop.tundemart.internal:80/", "http://shop.tundemart.internal/"), True, "port 80 written out")
%% hint
Write a helper that turns an address into its scheme, host and port, and compare the helpers' answers for `a` and `b`.
%% hint
`urlsplit(url).port` is `None` when no port is written. Use `443 if parts.scheme == "https" else 80` in that case.
%% end

%% exercise ex-cors-allows | Challenge: think like the browser
Write a function `cors_allows(page_origin, headers, with_cookies)` that decides whether the browser lets a script from `page_origin` read a cross-origin response. `headers` is a dictionary of the response's headers, with lower-case names.

- No `access-control-allow-origin` header: `False`.
- With cookies: `True` only if the header equals `page_origin` exactly **and** `access-control-allow-credentials` is `"true"`.
- Without cookies: `True` if the header is `"*"` or equals `page_origin`.
%% starter
def cors_allows(page_origin, headers, with_cookies):
    # Follow the three rules in order
    pass
%% solution
def cors_allows(page_origin, headers, with_cookies):
    allowed = headers.get("access-control-allow-origin")
    if allowed is None:
        return False
    if with_cookies:
        return allowed == page_origin and headers.get("access-control-allow-credentials") == "true"
    return allowed == "*" or allowed == page_origin
%% tests
shop = {"access-control-allow-origin": "https://evil.example", "access-control-allow-credentials": "true"}
expect(cors_allows("https://evil.example", shop, True), True, "the shop reflects evil.example with credentials")
expect(cors_allows("https://evil.example", {}, True), False, "staging sends no CORS headers")
expect(cors_allows("https://evil.example", {"access-control-allow-origin": "*"}, False), True, "a star without cookies")
expect(cors_allows("https://evil.example", {"access-control-allow-origin": "*", "access-control-allow-credentials": "true"}, True), False, "a star is never enough with cookies")
expect(cors_allows("https://evil.example", {"access-control-allow-origin": "https://www.tundemart.example"}, False), False, "a different origin is named")
expect(cors_allows("https://www.tundemart.example", {"access-control-allow-origin": "https://www.tundemart.example"}, True), False, "cookies sent but credentials not allowed")
%% hint
Start with `allowed = headers.get("access-control-allow-origin")`; it is `None` when the header is missing.
%% hint
With cookies, a `"*"` never counts: compare `allowed == page_origin`, and check the credentials header equals the text `"true"`.
%% end

## What you learned

- An **origin** is scheme + host + port; the path does not count, and missing ports default to 443 (`https`) or 80 (`http`).
- The **same-origin policy** lets pages **send** requests anywhere but only **read** answers from their own origin. Sending attacks (CSRF) need `SameSite` cookies; reading is guarded by this policy.
- **CORS** headers let a server allow other origins to read: `Access-Control-Allow-Origin`, `Access-Control-Allow-Credentials` and `Vary: Origin`.
- Reflecting any `Origin` with credentials, as the shop does, lets every website read logged-in answers; test for it with `curl -H "Origin: https://evil.example"`.
- Browsers send an `OPTIONS` **preflight** before requests that could change things.
- Allowlists must compare whole origins exactly: `endswith` and "contains" checks let look-alike domains in.
