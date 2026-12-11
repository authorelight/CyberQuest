---
title: Sessions and Tokens
---
In Module 4 you compared the cookies that the shop and staging hand out. Look at them again, this time at the values themselves:

```shell sim label="Analyst workstation"
curl -sI http://shop.tundemart.internal/ | grep -i set-cookie
curl -sI https://staging.tundemart.internal/ | grep -i set-cookie
```

Amara counts on her fingers. "The shop's is ten characters and staging's is thirty-two. Does the length matter, if nobody else can see it?"

It matters a great deal. In Lesson 2 you used saved session cookies to act as test-a and test-b: holding the cookie was enough to **be** that customer, with no password asked. So anyone who can guess or steal a cookie can be someone else. This lesson is about making that impossible.

## What a session is

The web has no memory. Each request arrives on its own, and the server cannot tell that it came from the same person as the last one. A **session** gives it a memory. When you log in, the server creates a record ("this is customer 3388, signed in at 21:01") and hands your browser a random **session ID** in a cookie. Your browser sends the cookie with every request, and the server looks up the record.

It works like the ticket at a coat check. The ticket is a scrap of paper with a number; whoever holds it gets the coat, and the attendant never asks for a passport. That gives two rules: the number must be impossible to guess, and the ticket must be kept safe.

## How long is long enough?

Both cookies use **hexadecimal**: sixteen possible characters, 0 to 9 and a to f. Each character is worth 4 **bits** of unpredictability, so the shop's ten characters give 40 bits and staging's thirty-two give 128. Every extra bit doubles the number of possible IDs. The OWASP Session Management Cheat Sheet asks for at least 64 bits.

Turn that into time. The shop's sessions never expire, so every customer who has signed in for months still holds a valid ticket somewhere; say 5,000 of them. An attacker sends 1,000 guesses a second:

```python run
valid = 5_000
per_second = 1_000

for name, characters in [("shop", 10), ("staging", 32)]:
    possible = 16 ** characters
    days = possible / valid / per_second / 86_400
    print(f"{name:8} {possible:.2e} possible IDs, a hit after about {days:.3g} days")
```

`16 ** characters` is 16 multiplied by itself that many times. `:.2e` prints a number in scientific notation, so `1.10e+12` means 1.10 followed by twelve digits, and `:.3g` keeps three significant figures. Dividing by 86,400, the seconds in a day, turns seconds into days.

At the shop, an attacker lands on somebody's live session in under three days, and the shop would never notice, because it does not limit or watch requests like these. At staging, the answer is a number with twenty-seven digits, in days.

Length alone is not enough, though. The characters must come from a **secure random source**. An ID built from the time and the customer number can be 32 characters long and still be guessed in minutes. Python's `secrets` module, which you used in Module 6, is the right tool:

```python run
import secrets

print(secrets.token_hex(16))
print(secrets.token_urlsafe(32))
print(len(secrets.token_hex(16)), "characters,", 16 * 8, "random bits")
```

`token_hex(16)` makes 16 random bytes and writes them as 32 hexadecimal characters, the same shape as staging's cookie. `token_urlsafe(32)` makes 32 bytes written with letters, digits, `-` and `_`, safe to put in a web address.

## A session's life

A good session ID is born, lives and dies at the right moments:

- **Born at login.** When someone logs in, the server issues a **new** ID and throws away any old one. If the ID from before login stayed valid afterwards, an attacker who planted or saw it beforehand would be logged in as the victim. This attack is called **session fixation**.
- **Expires.** An **idle timeout** ends a session nobody has used for a while, such as 30 minutes on staff pages. An **absolute timeout** ends every session after a fixed time, such as 8 hours, however busy it is.
- **Dies at logout.** Logging out deletes the record on the **server**. Deleting only the cookie leaves a ticket that still works for anyone who copied it.

Here is a small session store that follows those rules:

```python run
import secrets

IDLE, ABSOLUTE = 30 * 60, 8 * 60 * 60
sessions = {}

def log_in(user, now):
    sid = secrets.token_hex(16)
    sessions[sid] = {"user": user, "started": now, "seen": now}
    return sid

def who_is(sid, now):
    record = sessions.get(sid)
    if record is None:
        return None
    if now - record["seen"] > IDLE or now - record["started"] > ABSOLUTE:
        del sessions[sid]
        return None
    record["seen"] = now
    return record["user"]

def log_out(sid):
    sessions.pop(sid, None)

sid = log_in("zainab", now=0)
print(who_is(sid, now=10 * 60))        # 10 minutes later
print(who_is(sid, now=50 * 60))        # 40 idle minutes after that
sid = log_in("zainab", now=0)
log_out(sid)
print(who_is(sid, now=60))             # after logging out
```

Times are counted in seconds; `30 * 60` is thirty minutes. `del sessions[sid]` removes an expired record, and `sessions.pop(sid, None)` removes one without an error if it is already gone. The first check succeeds, the second is refused because the session sat idle for forty minutes, and the third is refused because logging out deleted it.

%% blueteam Keep the ticket out of reach
Put session IDs in a cookie with `HttpOnly`, `Secure` and `SameSite` (Module 4), never in a web address, where they end up in logs and Referer headers. Some sites keep tokens in the browser's `localStorage` instead; any script on the page can read that, so one cross-site scripting bug (Module 10) hands every token to the attacker.
%% end

## Tokens that carry their own facts

Some systems keep no session records at all. Instead the server gives the browser a signed note that carries the facts: "this is user 3388, a customer, valid until 10:15". The common format is the **JSON Web Token**, or **JWT** (people say "jot"). It is three parts separated by dots: a **header** saying how it is signed, a **payload** with the facts (called **claims**), and a **signature**. Each part is written in **base64url**, a way of turning bytes into letters and digits that is safe in web addresses.

```python run
import base64, hashlib, hmac, json

def b64url(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()

def make_jwt(claims, key):
    header = b64url(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode())
    payload = b64url(json.dumps(claims, separators=(",", ":")).encode())
    signature = hmac.new(key, f"{header}.{payload}".encode(), hashlib.sha256).digest()
    return f"{header}.{payload}.{b64url(signature)}"

token = make_jwt({"user": "3388", "role": "customer", "exp": 1773306900}, b"shop-secret-key")
print(token)
```

`json.dumps` turns a dictionary into JSON text (Module 5); `separators=(",", ":")` leaves out the spaces, as real tokens do. `.rstrip(b"=")` removes the `=` padding that base64 adds at the end, because JWTs leave it out. The signature is an **HMAC** from Module 6: a hash mixed with a secret key, so only someone with the key can produce it. `exp` is the expiry time, counted in seconds since 1 January 1970, the usual way computers store times.

Every JWT starts with `eyJ`, because that is `{"` in base64. Now the important part. The signature proves who wrote the token; it does **not** hide anything. Anyone holding the token can read the payload:

```python run
import base64, json

token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyIjoiMzM4OCIsInJvbGUiOiJjdXN0b21lciIsImV4cCI6MTc3MzMwNjkwMH0.sig"

def b64url_decode(text):
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))

header, payload, signature = token.split(".")
print(json.loads(b64url_decode(header)))
print(json.loads(b64url_decode(payload)))
```

Base64 works in groups of four characters, so the decoder needs the padding back: `-len(text) % 4` is the number of `=` signs missing. No key was needed to read the claims. Never put a secret, such as a password or a delivery address, in a JWT payload.

## Checking a token properly

A server that receives a token must check three things before believing a word of it: the algorithm is the one **the server** chose, the signature is right, and the token has not expired.

```python run
import base64, hashlib, hmac, json

def b64url(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()

def b64url_decode(text):
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))

def part(obj):
    return b64url(json.dumps(obj, separators=(",", ":")).encode())

KEY = b"shop-secret-key"
NOW = 1773303300   # Thursday 12 March 2026, 09:15 in Lagos

def verify(token):
    header, payload, signature = token.split(".")
    if json.loads(b64url_decode(header)).get("alg") != "HS256":
        return None
    expected = b64url(hmac.new(KEY, f"{header}.{payload}".encode(), hashlib.sha256).digest())
    if not hmac.compare_digest(signature, expected):
        return None
    claims = json.loads(b64url_decode(payload))
    return claims if claims.get("exp", 0) > NOW else None

head = part({"alg": "HS256", "typ": "JWT"})
body = part({"user": "3388", "role": "customer", "exp": NOW + 3600})
good = f"{head}.{body}." + b64url(hmac.new(KEY, f"{head}.{body}".encode(), hashlib.sha256).digest())
print("genuine:", verify(good))

changed = good.replace(body, part({"user": "3388", "role": "staff", "exp": NOW + 3600}))
print("role changed to staff:", verify(changed))

forged = part({"alg": "none", "typ": "JWT"}) + "." + part({"user": "5127", "role": "staff", "exp": NOW + 3600}) + "."
print("alg none, no signature:", verify(forged))
```

The genuine token passes. Changing the payload breaks the signature, because the attacker does not have the key to make a new one. The third token claims to need no signature at all, and the check refuses it because the server only accepts `HS256`.

%% redteam "alg": "none"
In 2015 the researcher Tim McLean found that several popular JWT libraries read the algorithm from the token's own header. A token saying `"alg": "none"` was accepted with no signature at all, so anyone could write a token saying they were the administrator. A related trick, **algorithm confusion**, changed a token signed with a public-key algorithm into one "signed" with HMAC, using the public key as the secret. The lesson is the same: the server decides which algorithm it accepts, and never lets the token choose.
%% end

JWTs have a cost. A server-side session can be ended at once by deleting its record. A JWT stays valid until its `exp`, even after the user logs out or is sacked, unless the server keeps a list of cancelled tokens, which brings back the records JWTs were meant to avoid. JWTs suit large systems where many separate services must check who you are without sharing a database. For a shop like TundeMart, random session IDs stored on the server, like staging's, are simpler and safer.

%% question q-sess-rotate | choice
Why should the shop issue a brand-new session ID at the moment someone logs in?
%% choice correct
So that an ID someone else planted or saw before the login is worthless afterwards
%% choice
So that the new ID can hold the user's name and role
%% choice
Because cookies set before logging in cannot be sent over HTTPS
%% choice
So that the user does not need to log in again tomorrow
%% explain
This defeats session fixation. If the pre-login ID stayed valid, an attacker who had planted it in the victim's browser, or seen it, would be signed in the moment the victim logged in. A session ID is only a random ticket: it should carry no name or role, which live in the server's record.
%% end

%% question q-jwt-read | predict
What does this print?

```python
import base64, json
payload = "eyJ1c2VyIjoiYWRhIiwicm9sZSI6ImN1c3RvbWVyIn0"
data = base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4))
print(json.loads(data))
```
%% answer
{'user': 'ada', 'role': 'customer'}
%% explain
Decoding a JWT payload needs no key: base64url is an encoding, not encryption. `json.loads` turns the JSON text into a dictionary, which Python prints with single quotes.
%% end

%% question q-jwt-facts | multi
Which statements about JWTs are true?
%% choice correct
Anyone who holds a token can read its payload
%% choice correct
The server must decide which algorithm it accepts, instead of reading it from the token
%% choice correct
A stolen token keeps working until it expires, unless the server keeps a list of cancelled tokens
%% choice
The signature hides the payload from anyone without the key
%% choice
A token with `"alg": "none"` is safe because it has no signature to steal
%% explain
A signature proves who wrote the token and that it was not changed; it hides nothing. Letting the token choose its own algorithm is exactly the 2015 flaw. And because the server keeps no record, it cannot end a JWT early without extra work, which is why lifetimes should be short.
%% end

## Your turn

%% exercise ex-sess-bits | How strong is this session ID?
Write `session_bits(sid)` that returns how many bits of unpredictability a hexadecimal session ID has: 4 for every character. If `sid` is empty or contains anything that is not a hexadecimal digit (`0` to `9`, `a` to `f`, in either case), return `0`.
%% starter
import string

def session_bits(sid):
    # string.hexdigits holds every hexadecimal digit, small and capital letters
    pass
%% solution
import string

def session_bits(sid):
    if sid and all(c in string.hexdigits for c in sid):
        return 4 * len(sid)
    return 0
%% tests
expect(session_bits("4f2a9c1e7b"), 40, "the shop's cookie")
expect(session_bits("7c1f9e04a2b86d35f0e1c7a9b4d25e68"), 128, "staging's cookie")
expect(session_bits("ABCDEF0123456789"), 64, "capital letters are hexadecimal too")
expect(session_bits("tunde-1207"), 0, "not hexadecimal")
expect(session_bits(""), 0, "an empty ID")
%% hint
`all(c in string.hexdigits for c in sid)` is `True` only if every character is a hexadecimal digit.
%% hint
An empty string makes `all(...)` return `True`, so check `if sid and all(...)` before returning `4 * len(sid)`.
%% end

%% exercise ex-jwt-claims | Read a token's claims
Write `jwt_claims(token)` that returns the payload of a JWT as a dictionary, without checking the signature. Remember to put back the missing `=` padding before decoding.
%% starter
import base64, json

def jwt_claims(token):
    header, payload, signature = token.split(".")
    # Add the padding, decode with base64.urlsafe_b64decode, then json.loads
    pass
%% solution
import base64, json

def jwt_claims(token):
    header, payload, signature = token.split(".")
    data = base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4))
    return json.loads(data)
%% tests
import base64, json
def enc(obj):
    return base64.urlsafe_b64encode(json.dumps(obj, separators=(",", ":")).encode()).rstrip(b"=").decode()
expect(jwt_claims("eyJhbGciOiJIUzI1NiJ9." + enc({"user": "3388", "role": "customer"}) + ".x"), {"user": "3388", "role": "customer"}, "a customer token")
expect(jwt_claims("h." + enc({"user": "ada"}) + ".s"), {"user": "ada"}, "a payload that needs padding")
expect(jwt_claims("h." + enc({"user": "bayo", "exp": 1773306900}) + "."), {"user": "bayo", "exp": 1773306900}, "numbers stay numbers")
expect(jwt_claims("h." + enc({"note": "??>>"}) + ".s"), {"note": "??>>"}, "base64url uses - and _")
%% hint
The padding is `"=" * (-len(payload) % 4)`, added to the end of `payload`.
%% hint
`base64.urlsafe_b64decode(...)` gives bytes, and `json.loads()` accepts bytes and returns the dictionary.
%% end

%% exercise ex-jwt-verify | Challenge: check a token properly
Write `verify_jwt(token, key, now)`. Return the claims dictionary only if all of these hold, and `None` otherwise:

- the token has three parts, and its header's `"alg"` is exactly `"HS256"`
- the signature equals the base64url HMAC-SHA256 of `header.payload` made with `key`, compared with `hmac.compare_digest()`
- the claims have an `"exp"` that is greater than `now` (a token without `"exp"` is refused)
%% starter
import base64, hashlib, hmac, json

def b64url(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()

def b64url_decode(text):
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))

def verify_jwt(token, key, now):
    parts = token.split(".")
    if len(parts) != 3:
        return None
    header, payload, signature = parts
    # 1. the algorithm  2. the signature  3. the expiry
%% solution
import base64, hashlib, hmac, json

def b64url(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()

def b64url_decode(text):
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))

def verify_jwt(token, key, now):
    parts = token.split(".")
    if len(parts) != 3:
        return None
    header, payload, signature = parts
    if json.loads(b64url_decode(header)).get("alg") != "HS256":
        return None
    expected = b64url(hmac.new(key, f"{header}.{payload}".encode(), hashlib.sha256).digest())
    if not hmac.compare_digest(signature, expected):
        return None
    claims = json.loads(b64url_decode(payload))
    if claims.get("exp", 0) <= now:
        return None
    return claims
%% tests
import base64, hashlib, hmac, json
def enc(obj):
    return base64.urlsafe_b64encode(json.dumps(obj, separators=(",", ":")).encode()).rstrip(b"=").decode()
def sign(header, payload, key):
    return base64.urlsafe_b64encode(hmac.new(key, f"{header}.{payload}".encode(), hashlib.sha256).digest()).rstrip(b"=").decode()
K, NOW = b"shop-secret-key", 1773303300
h = enc({"alg": "HS256", "typ": "JWT"})
p = enc({"user": "3388", "role": "customer", "exp": NOW + 600})
good = f"{h}.{p}.{sign(h, p, K)}"
expect(verify_jwt(good, K, NOW), {"user": "3388", "role": "customer", "exp": NOW + 600}, "a genuine token")
expect(verify_jwt(good, b"another-key", NOW), None, "the wrong key")
p2 = enc({"user": "3388", "role": "staff", "exp": NOW + 600})
expect(verify_jwt(f"{h}.{p2}.{sign(h, p, K)}", K, NOW), None, "a changed payload")
hn = enc({"alg": "none", "typ": "JWT"})
expect(verify_jwt(f"{hn}.{p2}.", K, NOW), None, "alg none")
expect(verify_jwt(f"{hn}.{p2}.{sign(hn, p2, K)}", K, NOW), None, "alg none, even with a correct HMAC")
pe = enc({"user": "3388", "exp": NOW})
expect(verify_jwt(f"{h}.{pe}.{sign(h, pe, K)}", K, NOW), None, "expired at this very second")
px = enc({"user": "3388"})
expect(verify_jwt(f"{h}.{px}.{sign(h, px, K)}", K, NOW), None, "no expiry at all")
expect(verify_jwt("only.two", K, NOW), None, "not three parts")
check(calls("compare_digest"), "compare signatures with hmac.compare_digest()")
%% hint
Read the algorithm with `json.loads(b64url_decode(header)).get("alg")`; `.get()` returns `None` instead of failing when the key is missing.
%% hint
The expected signature is `b64url(hmac.new(key, f"{header}.{payload}".encode(), hashlib.sha256).digest())`. For the expiry, `claims.get("exp", 0) <= now` means "refuse".
%% end

## What you learned

- A session ID is a ticket: whoever holds it **is** that user, so it must be unguessable and kept safe.
- Hexadecimal IDs carry 4 bits per character. The shop's 40-bit IDs, which never expire, could be hit by guessing in days; aim for at least 64 bits, and 128 is better, from `secrets`.
- Issue a new ID at login (against session fixation), expire sessions when idle and after a fixed time, and delete the server's record at logout.
- A JWT carries its own claims, signed but readable by anyone. Never put secrets in it.
- The server checks the algorithm it chose, the signature with `hmac.compare_digest` and the expiry. Tokens cannot be ended early without extra work, so for a shop like TundeMart, server-side sessions are simpler.
