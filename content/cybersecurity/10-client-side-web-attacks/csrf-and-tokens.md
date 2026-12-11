---
title: Forged Requests and Secret Tokens
---
Remember Tunde's terrible week in Module 1? On Wednesday 4 March, for about an hour, the shop sold 50 kg bags of long grain rice for ₦7,800 instead of ₦78,000, and forty orders came in before anyone noticed. Tunde decided that Zainab, who manages prices, had dropped a zero. Zainab is certain she never touched the rice that day.

Chidi kept every request to the staff pages from that afternoon, and he has put them in your evidence folder. Today you find out who is right. Then you make sure it cannot happen again.

## Reading Wednesday's log

Start with the requests that changed a price:

```shell sim label="Analyst workstation"
grep "price" evidence/admin-2026-03-04.log
```

Each line is one request, in the same format as the access log you have read before: the address that sent it, the time, the request, the status code and two quoted parts at the end. The first quoted part is the **Referer** header (the spelling mistake is part of the standard): the web page the browser was showing when it sent the request. The second is the **User-Agent**, which names the browser.

`10.10.0.12` is Zainab's phone (look it up in `evidence/dhcp-leases.csv`), running Firefox. Python can lay the changes out side by side:

%% file admin-2026-03-04.log
10.10.0.12 - - [04/Mar/2026:13:58:02 +0100] "GET /login HTTP/1.1" 200 3011 "-" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:13:58:21 +0100] "POST /login HTTP/1.1" 302 0 "https://shop.tundemart.internal/login" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:13:58:22 +0100] "GET /admin/products HTTP/1.1" 200 8840 "https://shop.tundemart.internal/login" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:14:03:45 +0100] "POST /admin/products/3/price HTTP/1.1" 302 0 "https://shop.tundemart.internal/admin/products" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:14:03:46 +0100] "GET /admin/products HTTP/1.1" 200 8840 "https://shop.tundemart.internal/admin/products" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:14:21:07 +0100] "POST /admin/products/7/price HTTP/1.1" 302 0 "https://rice-prices-ng.example/" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:14:21:08 +0100] "GET /admin/products HTTP/1.1" 200 8840 "https://rice-prices-ng.example/" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:15:19:40 +0100] "GET /admin/products HTTP/1.1" 200 8840 "-" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:15:20:12 +0100] "POST /admin/products/7/price HTTP/1.1" 302 0 "https://shop.tundemart.internal/admin/products" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:15:20:13 +0100] "GET /admin/products HTTP/1.1" 200 8840 "https://shop.tundemart.internal/admin/products" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
%% end

```python run
with open("admin-2026-03-04.log") as f:
    for line in f:
        parts = line.split('"')
        request, referer = parts[1], parts[3]
        time = line.split("[")[1][12:20]
        if request.startswith("POST /admin"):
            print(time, request.split()[1], "came from", referer)
```

Splitting a line at every `"` puts the request in `parts[1]` and the Referer in `parts[3]`. `[12:20]` cuts the time out of `04/Mar/2026:14:21:07`.

At 14:03 Zainab changed product 3, the garri, from the shop's own product page: a normal edit. At 15:20 she set product 7, the rice, back to ₦78,000 after customers started calling. But at 14:21 the rice price changed while her phone was showing a page on **another website**, `rice-prices-ng.example`.

Zainab scrolls back through WhatsApp. At 14:20 a message arrived: "New March rice prices from Mama Nkechi Wholesalers, see list: `hxxps://rice-prices-ng[.]example/march`" (written defanged, as you learned in Module 1). She opened it. A price list appeared, then her browser jumped to TundeMart's own product page. She thought the link was broken and went back to her messages.

## How a forged request works

The price list page contained a hidden form, something like this:

```html
<form id="f" method="post" action="https://shop.tundemart.internal/admin/products/7/price">
  <input type="hidden" name="price" value="7800">
</form>
<script>document.getElementById("f").submit();</script>
```

The script sends the form the moment the page opens. Zainab's browser delivered it to TundeMart, and, as browsers do with every request, attached TundeMart's cookies, including the session cookie that said "this is Zainab, logged in at 13:58". Here is the shop's side of it:

```python run
LOGGED_IN = {"9b1f4e2a77": "zainab"}

def save_price(request):
    # Chidi's code: is there a staff session? Then do what the form says.
    user = LOGGED_IN.get(request["cookies"].get("session"))
    if user is None:
        return "302 Found: please log in"
    return f"200 OK: {user} set product {request['product']} to ₦{request['price']}"

real = {"cookies": {"session": "9b1f4e2a77"}, "product": 3, "price": 6900,
        "referer": "https://shop.tundemart.internal/admin/products"}
forged = {"cookies": {"session": "9b1f4e2a77"}, "product": 7, "price": 7800,
          "referer": "https://rice-prices-ng.example/"}
attacker_curl = {"cookies": {}, "product": 7, "price": 7800, "referer": "-"}

for name, request in [("Zainab presses Save", real), ("Hidden form on the price list", forged),
                      ("Attacker's own computer", attacker_curl)]:
    print(f"{name:30} {save_price(request)}")
```

The real edit and the forged one look the same to the shop: same browser, same cookie, same form. Only the Referer differs, and Chidi's code never looks at it. The attacker could not send the request from their own computer, because they have no staff cookie. They needed Zainab's logged-in browser to send it for them.

This is **cross-site request forgery**, **CSRF** for short: another website makes your browser send a request to a site where you are logged in, and that site cannot tell it from a request you meant. XSS (the previous lesson) abuses the visitor's trust in a site; CSRF abuses the site's trust in the visitor's browser.

₦7,800 was a clever choice. It looks exactly like a typo, so everyone blamed Zainab and nobody read the log for a week. Notice too that whoever built the page knew the address of TundeMart's price form and the name of its field. Write that in your findings: it narrows down who could have done this.

CSRF is not a beginner's mistake that big companies avoid. In 2008 two Princeton researchers, William Zeller and Edward Felten, found it on ING Direct's banking site (an attacker could move money out of customers' accounts), on almost every action on YouTube, and on The New York Times website.

%% question q-csrf-why | choice
Why did the attacker need Zainab to open the link, instead of sending the price change from their own computer?
%% choice correct
Only Zainab's browser had a logged-in staff session cookie, and the shop refuses changes without one
%% choice
The shop only accepts requests from phones
%% choice
The price form's address was secret, and only Zainab's browser knew it
%% choice
Firefox adds a password to every request it sends
%% explain
The shop checks for a staff session, so a request from the attacker's own computer is sent to the login page. A request from Zainab's browser carries her cookie automatically. That is the whole trick of CSRF: borrowing the victim's logged-in browser.
%% end

## Why the browser sent the cookie

Browsers attach a site's cookies to requests for that site, wherever the request starts. Module 4 described the **SameSite** flag as "other websites cannot make the browser send it". The exact rules have one important gap. A request is **cross-site** when another website started it.

- `SameSite=Strict`: the cookie is never sent on a request started by another site.
- `SameSite=Lax`: on a request from another site, the cookie is sent only when the visitor is taken to the page by an ordinary link (a top-level `GET`), not with forms that post data and not with anything loaded in the background.
- `SameSite=None`: the cookie goes everywhere (browsers require the `Secure` flag with it).

```python run
def cookie_sent(samesite, same_site, method, top_level):
    """Would the browser attach this cookie? A simplified model of the rules."""
    if same_site or samesite == "None":
        return True
    if samesite == "Lax":
        return top_level and method == "GET"
    return False  # Strict: never on requests started by another site

situations = [
    ("Zainab presses Save in the shop", True, "POST", True),
    ("A link on another site opens the shop", False, "GET", True),
    ("A hidden form on another site posts", False, "POST", True),
    ("Another site loads the shop in a frame", False, "GET", False),
]
print(f"{'':40}{'Strict':8}{'Lax':8}{'None':8}")
for text, same_site, method, top in situations:
    row = ["yes" if cookie_sent(s, same_site, method, top) else "no" for s in ("Strict", "Lax", "None")]
    print(f"{text:40}{row[0]:8}{row[1]:8}{row[2]:8}")
```

`Lax` stops the hidden form but still lets a customer follow a link from a search engine to the shop and arrive logged in. `Strict` stops even that, which is safer but irritating, so most sites use `Lax` for their main cookie.

The shop's cookie sets no SameSite flag at all, so each browser decides:

| Browser | A cookie with no SameSite flag |
| --- | --- |
| Chrome, Edge | treated as `Lax`, except in the two minutes after the cookie is set |
| Firefox | sent on every request, as if it said `None` |

Zainab's phone runs Firefox, so the forged form carried her session. A browser's default is not a defence you control, because you never know which browser your staff use tomorrow. Set the flag yourself.

## Defence 1: a secret token in every form

The strongest fix is an **anti-forgery token** (also called a CSRF token). When Zainab logs in, the server makes a long random secret for her session and puts it in every form it sends her, in a hidden field. Every request that changes something must carry the same value, or it is refused.

```python run
import secrets

session = {"user": "zainab", "csrf": secrets.token_urlsafe(32)}
print("Token:", session["csrf"])
print("Length:", len(session["csrf"]), "characters")

form = f'''<form method="post" action="/admin/products/7/price">
  <input type="hidden" name="csrf_token" value="{session['csrf']}">
  <input name="price"> <button>Save</button>
</form>'''
print(form)
```

`secrets.token_urlsafe(32)` turns 32 random bytes into 43 letters, digits, `-` and `_` (Module 6), far too many to guess. The attacker's page cannot read the token from TundeMart's pages either. The **same-origin policy** from Module 4 lets a page send requests anywhere, which is why CSRF works, but read answers only from its own origin. The token turns that rule into a defence. Without it, the forged form fails:

```python run
import hmac, secrets

session_token = secrets.token_urlsafe(32)

def token_ok(form_token):
    return bool(form_token) and hmac.compare_digest(session_token, form_token)

print("Real form, token included:", token_ok(session_token))
print("Forged form, no token:    ", token_ok(""))
print("Forged form, a guess:     ", token_ok(secrets.token_urlsafe(32)))
```

`hmac.compare_digest()` compares two strings in the same amount of time whether they differ in the first character or the last. An ordinary `==` stops at the first difference, and careful timing can reveal a secret one character at a time. `bool(form_token)` refuses an empty token, so a request with no token can never match a session that somehow has none.

Staging already works this way. Look for the hidden field, then try to log in without it, and then with it:

```shell sim label="Analyst workstation"
curl -s https://staging.tundemart.internal/login
curl -i -d "username=amara&password=guess" https://staging.tundemart.internal/login
curl -s -b "session=7c1f9e04a2b86d35f0e1c7a9b4d25e68" -d "csrf_token=HQBD-Qak9acSs4dQoL5rY7Mp56wtZ1gL&username=amara&password=guess" https://staging.tundemart.internal/login
```

`-d` sends form data with a `POST`, and `-b` sends a cookie. Without the token, staging answers `403 Forbidden` before it even looks at the password. With the token and the session it belongs to, the form is accepted and fails only because the password is wrong. Frameworks such as Django and Flask-WTF add and check these tokens for you; Chidi's hand-written forms have none.

%% question q-csrf-fill | fill
Fill in the blank so the comparison takes the same time however many characters match.

```python
import hmac
session_token = "q7Xr2Lk9Tz"
form_token = "q7Xr2Lk9Tz"
print(hmac.___(session_token, form_token))
```
%% answer
compare_digest
%% expected
True
%% explain
`hmac.compare_digest()` checks every character before answering, so the time it takes reveals nothing about how much of a guess was right. Use it whenever you compare secrets such as tokens.
%% end

## Defence 2: check where the request came from

Browsers label their requests. A `POST` carries an **Origin** header naming the site that started it, and modern browsers add **Sec-Fetch-Site**, which says `same-origin`, `same-site`, `cross-site` or `none` (typed by the user). Neither can be changed by the page that sends the request. The shop can refuse any change that another site started:

```python run
SHOP = "https://shop.tundemart.internal"

def from_our_site(headers):
    site = headers.get("Sec-Fetch-Site")
    if site is not None:
        return site == "same-origin"
    origin = headers.get("Origin")
    return origin is None or origin == SHOP

print(from_our_site({"Origin": SHOP, "Sec-Fetch-Site": "same-origin"}))
print(from_our_site({"Origin": "https://rice-prices-ng.example", "Sec-Fetch-Site": "cross-site"}))
print(from_our_site({"Origin": "https://rice-prices-ng.example"}))
print(from_our_site({}))
```

The last request has neither header. Very old browsers and tools such as `curl` send none, and a tool carries no victim's cookie, so the check lets it through and leaves the token to do the real work. That is why this is a second layer, not the only one. The Referer you read in the log helps investigators, but privacy settings sometimes remove it, so do not build the defence on it.

## Defence 3: never change anything with GET

A `GET` request should only ever read. If Chidi's shop changed prices with a link such as `/admin/price?id=7&price=7800`, an attacker would not need a form at all: an ordinary link would do, and `SameSite=Lax` sends the cookie with links. Changes belong in `POST` requests, protected by a token.

%% redteam A forged request in a picture
In January 2008, Symantec reported emails sent to people in Mexico that contained an image tag. Instead of a picture, its address was a request to a popular model of home router, asking it to change its DNS settings. Routers still using their default password obeyed, and the victims' visits to a large Mexican bank went to a fake site. A device on the inside, like TundeMart's shop, is no safer: the victim's browser is already inside.
%% end

## Defence 4: make big changes harder

Some changes deserve a second look whatever the cookie says. A price cut of 90 percent could wait for a second person, or ask Zainab to type her password again:

```python run
def needs_second_person(old_price, new_price):
    """A change of more than half, up or down, waits for a second person."""
    return abs(new_price - old_price) > old_price / 2

for old, new in [(6800, 6900), (78000, 7800), (78000, 75000), (4200, 9000)]:
    verdict = "ask a second person" if needs_second_person(old, new) else "save"
    print(f"₦{old:,} -> ₦{new:,}: {verdict}")
```

`abs()` gives the size of a number without its sign, so a big rise counts the same as a big drop. Rules like this come from the business, not from security tools: ask the people who run the shop what a "strange" change looks like.

One warning ties this lesson to the last one. Cross-site scripting defeats every CSRF defence, because a script running on the shop's own page is not cross-site at all. It can read the token from the page and send it, and the browser labels its requests `same-origin`. Fix XSS first.

%% blueteam Defence in depth for the price form
The shop needs all four layers: a token in every form, `SameSite=Lax` on the session cookie, a refusal of cross-site changes, and an approval step for large price changes. Any one of the first three would have stopped Wednesday's attack, and the fourth would have stopped it even if the others failed.
%% end

%% question q-csrf-layers | multi
Which of these, on their own, would have stopped Wednesday's forged price change?
%% choice correct
A secret token in the price form, checked by the server
%% choice correct
`SameSite=Lax` on the shop's session cookie
%% choice correct
Refusing changes whose `Sec-Fetch-Site` header says `cross-site`
%% choice
Making the price form's address longer and harder to guess
%% choice
Adding `HttpOnly` to the session cookie
%% explain
The token is missing from the forged form, Lax keeps the cookie off a cross-site `POST`, and Zainab's browser labelled the request `cross-site`. A hidden address is no defence: the attacker clearly knew it. `HttpOnly` stops scripts reading the cookie, but this attack never read the cookie; the browser sent it.
%% end

## Your turn

%% exercise ex-csrf-suspicious | Find changes that came from another site
Write `suspicious_posts(lines)`. For every `POST` request whose Referer does not start with `https://shop.tundemart.internal/`, add a pair `(time, path)` to the list it returns, such as `("14:21:07", "/admin/products/7/price")`. A Referer of `-` (none) counts as suspicious too.
%% starter
SHOP = "https://shop.tundemart.internal/"

def suspicious_posts(lines):
    found = []
    for line in lines:
        parts = line.split('"')
        request, referer = parts[1], parts[3]
        time = line.split("[")[1][12:20]
        # Add (time, path) for a POST whose referer is not the shop
    return found
%% solution
SHOP = "https://shop.tundemart.internal/"

def suspicious_posts(lines):
    found = []
    for line in lines:
        parts = line.split('"')
        request, referer = parts[1], parts[3]
        time = line.split("[")[1][12:20]
        if request.startswith("POST ") and not referer.startswith(SHOP):
            found.append((time, request.split()[1]))
    return found
%% tests
with open("admin-2026-03-04.log") as f:
    expect(suspicious_posts(f.readlines()), [("14:21:07", "/admin/products/7/price")], "Wednesday's log")
extra = ['10.10.0.7 - - [05/Mar/2026:09:00:01 +0100] "POST /admin/users HTTP/1.1" 302 0 "-" "curl/8.5.0"\n',
         '10.10.0.7 - - [05/Mar/2026:09:00:05 +0100] "GET /admin/users HTTP/1.1" 200 900 "https://evil.example/" "Firefox"\n',
         '10.10.0.7 - - [05/Mar/2026:09:00:09 +0100] "POST /admin/products/2/price HTTP/1.1" 302 0 "https://shop.tundemart.internal.evil.example/" "Firefox"\n']
expect(suspicious_posts(extra), [("09:00:01", "/admin/users"), ("09:00:09", "/admin/products/2/price")], "no Referer, a GET, and a look-alike address")
%% hint
`request.startswith("POST ")` picks out the posts, and `request.split()[1]` is the path.
%% hint
Compare with `referer.startswith(SHOP)`, where `SHOP` ends with a slash, so a look-alike such as `https://shop.tundemart.internal.evil.example/` does not pass.
%% end

%% exercise ex-csrf-token | Check a token safely
Write `token_ok(session_token, form_token)`. Return `False` if either token is empty or `None`; otherwise compare them with `hmac.compare_digest()` and return the result.
%% starter
import hmac

def token_ok(session_token, form_token):
    # Refuse empty or missing tokens, then compare safely
    pass
%% solution
import hmac

def token_ok(session_token, form_token):
    if not session_token or not form_token:
        return False
    return hmac.compare_digest(session_token, form_token)
%% tests
expect(token_ok("q7Xr2Lk9Tz", "q7Xr2Lk9Tz"), True, "matching tokens")
expect(token_ok("q7Xr2Lk9Tz", "q7Xr2Lk9TZ"), False, "one letter different")
expect(token_ok("q7Xr2Lk9Tz", ""), False, "no token in the form")
expect(token_ok("", ""), False, "two empty tokens must not match")
expect(token_ok(None, "q7Xr2Lk9Tz"), False, "a session without a token")
check(calls("compare_digest"), "use hmac.compare_digest()")
%% hint
`not session_token` is true for both `""` and `None`, so one `if` with `or` covers every missing case.
%% hint
After that check, `return hmac.compare_digest(session_token, form_token)`.
%% end

%% exercise ex-csrf-guard | Challenge: guard the price form
Write `check_change(method, headers, session_token, form_token)` and return a status code:

- `405` if the method is not `"POST"`
- `403` if `headers` has `"Sec-Fetch-Site"` with any value other than `"same-origin"`
- `403` if `headers` has `"Origin"` with any value other than `SHOP`
- `403` if the tokens do not pass the same test as the previous exercise
- `200` otherwise
%% starter
import hmac

SHOP = "https://shop.tundemart.internal"

def check_change(method, headers, session_token, form_token):
    # Check the method, then where it came from, then the token
    pass
%% solution
import hmac

SHOP = "https://shop.tundemart.internal"

def check_change(method, headers, session_token, form_token):
    if method != "POST":
        return 405
    if headers.get("Sec-Fetch-Site", "same-origin") != "same-origin":
        return 403
    if headers.get("Origin", SHOP) != SHOP:
        return 403
    if not session_token or not form_token or not hmac.compare_digest(session_token, form_token):
        return 403
    return 200
%% tests
good = {"Origin": "https://shop.tundemart.internal", "Sec-Fetch-Site": "same-origin"}
expect(check_change("POST", good, "q7Xr2Lk9Tz", "q7Xr2Lk9Tz"), 200, "Zainab presses Save")
expect(check_change("GET", good, "q7Xr2Lk9Tz", "q7Xr2Lk9Tz"), 405, "changes must use POST")
expect(check_change("POST", {"Origin": "https://rice-prices-ng.example", "Sec-Fetch-Site": "cross-site"}, "q7Xr2Lk9Tz", "q7Xr2Lk9Tz"), 403, "Wednesday's forged form")
expect(check_change("POST", {"Origin": "https://rice-prices-ng.example"}, "q7Xr2Lk9Tz", "q7Xr2Lk9Tz"), 403, "an older browser that sends only Origin")
expect(check_change("POST", good, "q7Xr2Lk9Tz", ""), 403, "no token")
expect(check_change("POST", {}, "q7Xr2Lk9Tz", "q7Xr2Lk9Tz"), 200, "no labels, but the right token")
expect(check_change("POST", {}, "", ""), 403, "empty tokens")
%% hint
`headers.get("Sec-Fetch-Site", "same-origin")` gives `"same-origin"` when the header is missing, so a missing header passes that check.
%% hint
Do the same for `"Origin"` with `SHOP` as the default, then reuse your token test from the previous exercise.
%% end

## What you learned

- **Cross-site request forgery (CSRF)** makes a logged-in visitor's browser send a request they never meant, from another website. The browser adds the cookie, so the server cannot tell it from a real one.
- Wednesday's ₦7,800 rice was not Zainab's typo: the log shows the change arriving while her phone displayed `rice-prices-ng.example`.
- **SameSite** controls whether other sites can make the browser send a cookie. `Lax` blocks cross-site form posts; browser defaults differ, so set it yourself.
- An **anti-forgery token** is a random secret per session, placed in every form and compared with `hmac.compare_digest()`. Other sites cannot read it because of the **same-origin policy**.
- **Origin** and **Sec-Fetch-Site** headers show which site started a request, so the server can refuse cross-site changes.
- Never change data with `GET`, ask for a second check on unusual changes, and fix XSS first, because a script on your own page defeats every CSRF defence.
