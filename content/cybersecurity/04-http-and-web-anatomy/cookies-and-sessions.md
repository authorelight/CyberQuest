---
title: Cookies and Sessions
---
HTTP has no memory. Each request arrives at the server as if from a stranger: the server that answered Amara's last click has no idea, on its own, that this next click is also Amara. Yet she logs in once and stays logged in all morning. How?

The answer is the **cookie**. Think of the wristband you get at the gate of a concert. You show your ticket once, the staff give you a wristband, and after that you only show the wristband. Whoever wears it gets in. In this lesson you will see how websites hand out wristbands, why an attacker would love to steal one, and the settings that make them hard to steal or copy.

## Set-Cookie and Cookie

The server hands out a cookie with a `Set-Cookie` **response** header. The browser stores it and sends it back on every later request to the same site in a `Cookie` **request** header. That is the whole mechanism.

```shell sim label="Analyst workstation"
curl -I http://shop.tundemart.internal/
```

The shop sets a cookie named `session`. Now play the browser's part and send it back. With `curl`, `-b` sends a cookie and `-v` lets you watch it go:

```shell sim label="Analyst workstation"
curl -v -b "session=4f2a9c1e7b" http://shop.tundemart.internal/
```

Look for `> Cookie: session=4f2a9c1e7b` among the request lines, and notice that the response no longer contains `Set-Cookie`: you already have one. A browser can hold several cookies for one site, and it sends them all in one header, separated by semicolons:

```python run
header = "session=4f2a9c1e7b; theme=dark; lang=en"

cookies = {}
for pair in header.split(";"):
    name, value = pair.strip().split("=", 1)
    cookies[name] = value

print(cookies)
print("Session:", cookies["session"])
```

`pair.strip()` removes the space after each semicolon before the pair is split at its `=`.

## Sessions: the server's notebook

A good session cookie holds no information at all, only a long random **session ID**. The server keeps a notebook, the **session store**, that says which ID belongs to which logged-in person. The browser holds the ticket number; the server holds the facts.

```python run
import secrets

sessions = {}

def log_in(user):
    session_id = secrets.token_hex(16)
    sessions[session_id] = user
    return session_id

def who_is(session_id):
    return sessions.get(session_id, "nobody: send them to /login")

amara_id = log_in("amara")
print("Set-Cookie: session=" + amara_id)
print("This request is from:", who_is(amara_id))
print("This request is from:", who_is("4f2a9c1e7b"))
```

The `secrets` module makes random values that are safe for security work, and `token_hex(16)` gives 16 random bytes written as 32 hexadecimal digits. Run it twice: you get a different ID each time.

The shop follows the same pattern. Send it a session ID that belongs to nobody, and it sends you to log in:

```shell sim label="Analyst workstation"
curl -i -b "session=0000000001" http://shop.tundemart.internal/account
```

Here is the catch. Whoever has the session ID **is** that user, as far as the server is concerned: no password needed. So the ID must be impossible to guess and hard to steal. The shop's IDs are only 10 hexadecimal digits long; staging's are 32.

```python run
guesses_per_second = 1000
logged_in = 500

for name, digits in [("shop", 10), ("staging", 32)]:
    possible = 16 ** digits
    days = possible / logged_in / guesses_per_second / 86400
    print(f"{name}: {digits} hex digits, about {days:,.0f} days to hit someone's session")
```

With 500 people logged in, an attacker guessing a thousand IDs a second hits one of the shop's sessions in under a month. Against staging, the number of days has 28 digits. In an f-string, `:,.0f` writes a number with commas and no decimals.

%% question q-cookie-id | choice
A website's session cookie looks like `session=1043`, and the next person to log in gets `session=1044`. What is the problem?
%% choice
The cookie should be longer, but counting upwards is fine
%% choice correct
Anyone can guess other people's session IDs by counting, and become them
%% choice
Numbers cannot be stored in cookies
%% explain
The server trusts whoever presents a session ID. If IDs are predictable, an attacker tries `1042`, `1041` and so on, and takes over real sessions. Session IDs must come from a secure random source, like `secrets.token_hex(16)`.
%% end

## Never trust what the client holds

Some websites skip the notebook and write the facts into the cookie itself. Suppose a site gave Amara this cookie: `account=dXNlcj1hbWFyYTtyb2xlPXN0YWZm`. It looks scrambled, but it is only **Base64**, a way of writing any data as letters and digits. Base64 is not encryption: anyone can reverse it.

```python run
import base64

cookie = "dXNlcj1hbWFyYTtyb2xlPXN0YWZm"
text = base64.b64decode(cookie).decode()
print("Decoded:", text)

forged = text.replace("role=staff", "role=admin")
print("Forged:", base64.b64encode(forged.encode()).decode())
```

`b64decode()` turns Base64 into bytes and `.decode()` turns the bytes into text; `.encode()` and `b64encode()` go the other way. Amara can send the forged value with `curl -b`, and a site that trusts it now believes she is an administrator.

%% redteam Cookies are attacker-controlled input
Attackers decode every cookie they are given and change any value that looks meaningful: a role, a user ID, a price, a "logged in" flag. If the server believes it, they win.
%% end

%% blueteam Keep the facts on the server
Store roles and user details in the server's session store, and give the browser only a random ID. When data must travel in the cookie, the server signs it so that changes are detected, which Module 6 explains.
%% end

## Cookie flags

The `Set-Cookie` header can carry **attributes** after the value, separated by semicolons. They tell the browser how to look after the cookie:

| Attribute | Effect |
| --- | --- |
| `HttpOnly` | scripts in the page cannot read the cookie |
| `Secure` | the cookie is only ever sent over HTTPS |
| `SameSite=Lax` or `Strict` | other websites cannot make the browser send it with their requests |
| `Path` / `Domain` | which pages and hosts receive the cookie |
| `Expires` / `Max-Age` | when the browser should delete it |

Compare the two servers:

```shell sim label="Analyst workstation"
curl -sI https://shop.tundemart.internal/
curl -sI https://staging.tundemart.internal/
```

The shop sends `session=4f2a9c1e7b; Path=/` and nothing else. Staging sends `HttpOnly; Secure; SameSite=Lax`. Each missing flag opens a door:

- Without **Secure**, the cookie also travels over plain `http://`, where anyone on the same Wi-Fi can read it.
- Without **SameSite**, a hostile website can make your browser send a request to the shop, cookie attached, and act as you. This is **cross-site request forgery** (CSRF), covered in Module 10.
- Without **HttpOnly**, any script running in the page can read the cookie through `document.cookie` and send it anywhere.

That last one matters on this shop, because its search page repeats whatever you search for, scripts included. Compare the two servers' answers to a search containing a script:

```shell sim label="Analyst workstation"
curl "http://shop.tundemart.internal/search?q=%3Cscript%3Ealert(document.cookie)%3C/script%3E"
curl "https://staging.tundemart.internal/search?q=%3Cscript%3Ealert(document.cookie)%3C/script%3E"
```

The shop puts the `<script>` into the page as working code; staging turns it into harmless text (`&lt;script&gt;`). In a browser, the shop's version would run, and because the session cookie is not `HttpOnly`, the script could read it. Remember the `alert(1)` search in the web log from 198.51.100.77? That was someone testing exactly this. Module 10 covers this attack, called cross-site scripting.

```python run
header = "session=7c1f9e04a2b86d35f0e1c7a9b4d25e68; Path=/; HttpOnly; Secure; SameSite=Lax"
parts = [part.strip() for part in header.split(";")]

name, value = parts[0].split("=", 1)
print("Cookie:", name, "=", value)
for attribute in parts[1:]:
    print("  attribute:", attribute)
```

The first part is always the cookie itself; everything after it is an attribute.

%% question q-cookie-flags | predict
What does this program print?

```python
header = "session=4f2a9c1e7b; Path=/; HttpOnly"
flags = [part.strip().lower() for part in header.split(";")[1:]]
print("secure" in flags, "httponly" in flags)
```
%% answer
False True
%% explain
After the first part, the attributes are `path=/` and `httponly` (in lower case). There is no `secure`, so the cookie would also be sent over plain HTTP. Lower-casing first means `HttpOnly`, `httponly` and `HTTPONLY` are all found.
%% end

## Expiry and logging out

A cookie with no `Expires` or `Max-Age` is a **session cookie**: the browser deletes it when it closes. A "remember me" cookie carries an expiry and survives restarts, which is handy and also means a stolen copy works for longer.

```python run
from datetime import timedelta

max_age = 2592000
print("This cookie lives for:", timedelta(seconds=max_age))
```

A `timedelta` is a length of time, and Python prints it in days, hours, minutes and seconds.

Two rules keep sessions safe at the beginning and the end. When someone **logs in**, the server should hand out a brand new session ID, so that an ID an attacker planted earlier never becomes a logged-in one (an attack called **session fixation**). When someone **logs out**, the server must delete the session from its store. Deleting the cookie in the browser alone is not enough, because a copy stolen earlier would still work.

## Your turn

%% exercise ex-cookie-split | Name and value
`header` holds a `Set-Cookie` value. Print the cookie's name and its value, separated by a space.

```output
session 4f2a9c1e7b
```
%% starter
header = "session=4f2a9c1e7b; Path=/"
# Print the cookie's name and value
%% solution
header = "session=4f2a9c1e7b; Path=/"
first = header.split(";")[0]
name, value = first.split("=", 1)
print(name, value)
%% tests
expect_output("session 4f2a9c1e7b")
check(calls("split") or "partition" in source(), "splits the header instead of typing the answer")
%% hint
`header.split(";")[0]` is the part before the first semicolon: `session=4f2a9c1e7b`.
%% hint
Split that part at `"="` to get the name and the value, then print both.
%% end

%% exercise ex-cookie-attributes | Read the attributes
Write a function `cookie_attributes(header)` that takes a `Set-Cookie` value and returns a dictionary of its attributes (everything after the first semicolon), with names in lower case. An attribute with a value keeps its value; a flag without one gets `True`.

For example, `cookie_attributes("session=7c1f9e04; Path=/; HttpOnly; SameSite=Lax")` returns `{"path": "/", "httponly": True, "samesite": "Lax"}`.
%% starter
def cookie_attributes(header):
    # Skip the first part; store each attribute in lower case
    pass
%% solution
def cookie_attributes(header):
    attributes = {}
    for part in header.split(";")[1:]:
        part = part.strip()
        if "=" in part:
            name, value = part.split("=", 1)
            attributes[name.lower()] = value
        else:
            attributes[part.lower()] = True
    return attributes
%% tests
expect(cookie_attributes("session=7c1f9e04; Path=/; HttpOnly; SameSite=Lax"), {"path": "/", "httponly": True, "samesite": "Lax"}, "the example")
expect(cookie_attributes("session=4f2a9c1e7b; Path=/"), {"path": "/"}, "the shop's cookie")
expect(cookie_attributes("theme=dark"), {}, "no attributes")
expect(cookie_attributes("id=9; SECURE; Max-Age=3600"), {"secure": True, "max-age": "3600"}, "capital letters and a number")
%% hint
`header.split(";")[1:]` gives the attributes. Remove the spaces around each one with `.strip()`.
%% hint
If the attribute contains `"="`, split it once into a name and value; otherwise it is a flag, stored as `True`. Use `.lower()` on the name either way.
%% end

%% exercise ex-cookie-findings | Challenge: the cookie audit
Write a function `cookie_findings(header)` that takes a `Set-Cookie` value and returns a list of findings, in this order:

- `"MISSING HttpOnly"`, `"MISSING Secure"` and `"MISSING SameSite"` for each of those attributes that is absent (in any mix of capital letters)
- `"SHORT value"` if the cookie's value has fewer than 32 characters

The shop's `"session=4f2a9c1e7b; Path=/"` gives all four findings. Staging's cookie gives `[]`.
%% starter
def cookie_findings(header):
    # Check the three attributes, then the length of the value
    pass
%% solution
def cookie_findings(header):
    parts = [part.strip() for part in header.split(";")]
    value = parts[0].split("=", 1)[1]
    names = [part.split("=")[0].lower() for part in parts[1:]]
    findings = []
    for flag in ["HttpOnly", "Secure", "SameSite"]:
        if flag.lower() not in names:
            findings.append("MISSING " + flag)
    if len(value) < 32:
        findings.append("SHORT value")
    return findings
%% tests
expect(cookie_findings("session=4f2a9c1e7b; Path=/"), ["MISSING HttpOnly", "MISSING Secure", "MISSING SameSite", "SHORT value"], "the shop")
expect(cookie_findings("session=7c1f9e04a2b86d35f0e1c7a9b4d25e68; Path=/; HttpOnly; Secure; SameSite=Lax"), [], "staging")
expect(cookie_findings("id=abc; Secure; HttpOnly"), ["MISSING SameSite", "SHORT value"], "no SameSite")
expect(cookie_findings("token=" + "a" * 40 + "; secure; httponly; samesite=Strict"), [], "lower-case attributes")
%% hint
Split the header at `";"` and strip each part. The value is the text after the first `=` in the first part.
%% hint
Collect the attribute names in lower case (the text before any `=`), then check `"httponly"`, `"secure"` and `"samesite"` in that order.
%% hint
`len(value) < 32` tells you whether the value is short.
%% end

## What you learned

- HTTP has no memory; **cookies** give it one. The server sends `Set-Cookie`, and the browser sends the value back in `Cookie` on every request to that site.
- A **session ID** is a random ticket number; the server's **session store** holds the facts. Whoever presents the ID is that user, so it must be long and random: `secrets.token_hex(16)`.
- Never store facts like a role in a cookie the server trusts: **Base64** is not encryption, and attackers change cookies freely.
- **HttpOnly** keeps scripts away from the cookie, **Secure** keeps it on HTTPS, and **SameSite** stops other websites sending it. The shop has none of the three; staging has all of them.
- Give a new session ID at login (against **session fixation**) and delete the session on the server at logout.
