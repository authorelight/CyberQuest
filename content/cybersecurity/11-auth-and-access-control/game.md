---
title: Gatekeeper
engine: judge
---
Welcome to **Gatekeeper**, where you decide who gets into TundeMart and what they may touch once inside. Each level is one gate from the module: a password long enough to resist guessing, an order API that checks owners, roles that grant only what a job needs, a password check that upgrades old hashes, a log search for anyone reading other people's orders, a session clock, a token check and, last, a one-time-code gate that locks out guessers. Your program is tested on several inputs, some of them hidden and full of tricks, so make it work in general and not only for the examples.

%% level l1 | Long enough?
Read one line, a new password. Print `OK` if it has at least 15 characters, the length NIST asks for when a password is the only thing protecting an account, and `TOO SHORT` if it has fewer. Spaces count, and so does every letter, from any language, as one character.
%% config
mode: io
par: 2
%% in Ada's old password
sunshine
%% out
TOO SHORT
%% in A passphrase
jollof rice on friday nights
%% out
OK
%% in hidden Exactly fifteen characters
Lagos2026!Lagos
%% out
OK
%% in hidden Fourteen characters
Lagos2026!Lago
%% out
TOO SHORT
%% in hidden Spaces count
a b c d e f g h
%% out
OK
%% in hidden Yoruba letters count once each
ọṣẹ ọmọ ẹja 26
%% out
TOO SHORT
%% in hidden A long Yoruba passphrase
ọṣẹ ọmọ ẹja 2026
%% out
OK
%% starter
password = input()
# Print OK for 15 characters or more, otherwise TOO SHORT
%% solution
password = input()
print("OK" if len(password) >= 15 else "TOO SHORT")
%% hint
`len(password)` counts the characters, spaces and all.
%% hint
`print("OK" if len(password) >= 15 else "TOO SHORT")` chooses between the two answers in one line. Fifteen itself is long enough, so use `>=`.
%% end

%% level l2 | Whose order?
The order API is being fixed. Read two lines: the number of the signed-in customer, or `-` if nobody is signed in, and the number of the customer who owns the requested order, or `-` if there is no such order. Print the status code the API should answer:

- `401` if nobody is signed in
- `200` if the order belongs to the signed-in customer
- `404` for everything else, including an order that does not exist

Ignore spaces around the numbers.
%% config
mode: io
par: 3
%% in Mrs Adebayo reads her own order
3388
3388
%% out
200
%% in Account 5127 asks for her order
5127
3388
%% out
404
%% in hidden Nobody signed in
-
3388
%% out
401
%% in hidden An order that does not exist
5127
-
%% out
404
%% in hidden Nobody signed in, and no such order
-
-
%% out
401
%% in hidden Spaces around the number
   3388  
3388
%% out
200
%% in hidden A number that starts the same way
338
3388
%% out
404
%% starter
user = input().strip()
owner = input().strip()
# 401, 200 or 404
%% solution
user = input().strip()
owner = input().strip()
print(401 if user == "-" else 200 if user == owner else 404)
%% hint
Check for `-` in the first line before anything else: if nobody is signed in, the answer is `401` whatever the second line says.
%% hint
Two choices in one line: `print(401 if user == "-" else 200 if user == owner else 404)`. Compare the whole numbers with `==`, not with `in` or `startswith`.
%% end

%% level l3 | Everything a user may do
Write `permissions_of(user, user_roles, role_permissions)` that returns a **sorted list** of every permission the user's roles grant, each once. `user_roles` maps users to a set of role names and `role_permissions` maps role names to a set of permissions. A user who is not in `user_roles` gets an empty list, and a role missing from `role_permissions` grants nothing: deny by default.
%% config
mode: function
function: permissions_of
par: 5
%% prelude
RP = {
    "customer": {"view_own_orders"},
    "dispatch": {"view_todays_deliveries", "mark_delivered"},
    "operations": {"view_all_orders", "edit_prices"},
    "admin": {"view_all_orders", "edit_prices", "manage_accounts"},
}
UR = {
    "musa": {"dispatch"},
    "zainab": {"operations"},
    "kemi": {"dispatch", "operations"},
    "chidi": {"operations", "admin"},
    "temp": {"intern"},
    "tunde": set(),
}
%% call A rider
permissions_of("musa", UR, RP)
%% returns
["mark_delivered", "view_todays_deliveries"]
%% call Two roles
permissions_of("kemi", UR, RP)
%% returns
["edit_prices", "mark_delivered", "view_all_orders", "view_todays_deliveries"]
%% call hidden Roles that overlap list each permission once
permissions_of("chidi", UR, RP)
%% returns
["edit_prices", "manage_accounts", "view_all_orders"]
%% call hidden A leaver who is no longer listed
permissions_of("emeka", UR, RP)
%% returns
[]
%% call hidden A role nobody defined
permissions_of("temp", UR, RP)
%% returns
[]
%% call hidden Listed, but with no roles
permissions_of("tunde", UR, RP)
%% returns
[]
%% starter
def permissions_of(user, user_roles, role_permissions):
    allowed = set()
    # Add the permissions of each of the user's roles
    return sorted(allowed)
%% solution
def permissions_of(user, user_roles, role_permissions):
    allowed = set()
    for role in user_roles.get(user, set()):
        allowed |= role_permissions.get(role, set())
    return sorted(allowed)
%% hint
`user_roles.get(user, set())` gives an empty set for an unknown user, and `role_permissions.get(role, set())` does the same for an unknown role, so neither raises an error.
%% hint
Loop over the user's roles and add each role's permissions to `allowed` with `allowed |= ...`, which adds every item of one set to another. A set keeps each permission once, and `sorted()` turns it into a list.
%% end

%% level l4 | Check the password
Write `login(password, stored, target)`. `stored` looks like `pbkdf2_sha256$ROUNDS$SALT$HASH`, with the salt and hash in hexadecimal. Hash the password with `hashlib.pbkdf2_hmac("sha256", ...)` using the stored salt and rounds, compare the hexadecimal result with the stored hash using `hmac.compare_digest()`, and return:

- `"WRONG"` if the method is not `pbkdf2_sha256` or the hashes differ
- `"OK, UPGRADE"` if the password is right but the stored rounds are fewer than `target`, so the hash should be made again with more
- `"OK"` otherwise
%% config
mode: function
function: login
par: 7
%% prelude
import hashlib
PW = "Ofada rice and ayamase stew"
SALT = "5f1c9a2e7b3d4c60a1e2b3c4d5e6f708"
def make(password, salt_hex, rounds, method="pbkdf2_sha256"):
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt_hex), rounds).hex()
    return f"{method}${rounds}${salt_hex}${digest}"
def relabel(stored, rounds):
    method, _, salt, digest = stored.split("$")
    return f"{method}${rounds}${salt}${digest}"
%% call Zainab's password
login(PW, make(PW, SALT, 2000), 2000)
%% returns
"OK"
%% call A wrong guess
login("sunshine", make(PW, SALT, 2000), 2000)
%% returns
"WRONG"
%% call An older hash with fewer rounds
login(PW, make(PW, SALT, 1000), 2000)
%% returns
"OK, UPGRADE"
%% call hidden More rounds than needed is fine
login(PW, make(PW, SALT, 3000), 2000)
%% returns
"OK"
%% call hidden Capitals matter in a password
login(PW.lower(), make(PW, SALT, 2000), 2000)
%% returns
"WRONG"
%% call hidden A hash labelled with the wrong number of rounds
login(PW, relabel(make(PW, SALT, 1000), 1001), 1000)
%% returns
"WRONG"
%% call hidden A method this code does not know
login(PW, make(PW, SALT, 2000, method="md5_crypt"), 2000)
%% returns
"WRONG"
%% call hidden A different salt
login(PW, make(PW, "00112233445566778899aabbccddeeff", 1500), 1000)
%% returns
"OK"
%% starter
import hashlib, hmac

def login(password, stored, target):
    method, rounds, salt, digest = stored.split("$")
    # Hash the attempt with the stored salt and rounds, then compare
%% solution
import hashlib, hmac

def login(password, stored, target):
    method, rounds, salt, digest = stored.split("$")
    attempt = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), int(rounds)).hex()
    if method != "pbkdf2_sha256" or not hmac.compare_digest(attempt, digest):
        return "WRONG"
    return "OK, UPGRADE" if int(rounds) < target else "OK"
%% hint
The rounds arrive as text, so use `int(rounds)`, and the salt as hexadecimal, so use `bytes.fromhex(salt)`. `.hex()` on the result gives text you can compare with `digest`.
%% hint
Return `"WRONG"` first if `method != "pbkdf2_sha256" or not hmac.compare_digest(attempt, digest)`. After that the password is right, and `int(rounds) < target` decides between the two kinds of OK.
%% end

%% level l5 | Who swept the orders?
Write `sweepers(lines, limit)` that returns a list of the user numbers, as text, that read **more than** `limit` orders belonging to somebody else, sorted the way `sorted()` sorts text (so `"5127"` comes before `"9"`). Lines look like this:

`2026-03-01 22:34:10 view_order user=5127 order=10463 owner=2954 status=200 ip=203.0.113.62`

Count only `view_order` lines with `status=200` where `user` and `owner` differ. Other events, such as `signup` and `login`, have no owner or status, and orders that were not found do not count. `LOG` holds Sunday night's 32 lines from Lesson 2.
%% config
mode: function
function: sweepers
par: 9
%% prelude
LOG = """2026-03-01 21:02:17 view_order user=3388 order=10471 owner=3388 status=200 ip=198.51.100.140
2026-03-01 21:15:40 view_order user=9 order=10474 owner=4102 status=200 ip=10.10.0.14
2026-03-01 21:15:52 view_order user=9 order=10475 owner=2210 status=200 ip=10.10.0.14
2026-03-01 21:16:05 view_order user=9 order=10476 owner=1866 status=200 ip=10.10.0.14
2026-03-01 21:40:03 view_order user=4102 order=10474 owner=4102 status=200 ip=198.51.100.152
2026-03-01 22:05:11 view_order user=2210 order=10475 owner=2210 status=200 ip=198.51.100.31
2026-03-01 22:31:40 signup user=5127 ip=203.0.113.62
2026-03-01 22:31:58 login user=5127 ip=203.0.113.62
2026-03-01 22:34:10 view_order user=5127 order=10463 owner=2954 status=200 ip=203.0.113.62
2026-03-01 22:34:12 view_order user=5127 order=10464 owner=3017 status=200 ip=203.0.113.62
2026-03-01 22:34:14 view_order user=5127 order=10465 owner=1188 status=200 ip=203.0.113.62
2026-03-01 22:34:16 view_order user=5127 order=10466 owner=4410 status=200 ip=203.0.113.62
2026-03-01 22:34:18 view_order user=5127 order=10467 owner=1207 status=200 ip=203.0.113.62
2026-03-01 22:34:20 view_order user=5127 order=10468 owner=2954 status=200 ip=203.0.113.62
2026-03-01 22:34:22 view_order user=5127 order=10469 owner=3702 status=200 ip=203.0.113.62
2026-03-01 22:34:24 view_order user=5127 order=10470 owner=2861 status=200 ip=203.0.113.62
2026-03-01 22:34:26 view_order user=5127 order=10471 owner=3388 status=200 ip=203.0.113.62
2026-03-01 22:34:28 view_order user=5127 order=10472 owner=4977 status=200 ip=203.0.113.62
2026-03-01 22:34:30 view_order user=5127 order=10473 owner=1530 status=200 ip=203.0.113.62
2026-03-01 22:34:32 view_order user=5127 order=10474 owner=4102 status=200 ip=203.0.113.62
2026-03-01 22:34:34 view_order user=5127 order=10475 owner=2210 status=200 ip=203.0.113.62
2026-03-01 22:34:36 view_order user=5127 order=10476 owner=1866 status=200 ip=203.0.113.62
2026-03-01 22:34:38 view_order user=5127 order=10477 owner=3145 status=200 ip=203.0.113.62
2026-03-01 22:34:40 view_order user=5127 order=10478 owner=4021 status=200 ip=203.0.113.62
2026-03-01 22:34:42 view_order user=5127 order=10479 owner=2689 status=200 ip=203.0.113.62
2026-03-01 22:34:44 view_order user=5127 order=10480 owner=3920 status=200 ip=203.0.113.62
2026-03-01 22:34:46 view_order user=5127 order=10481 owner=1745 status=200 ip=203.0.113.62
2026-03-01 22:34:48 view_order user=5127 order=10482 owner=4458 status=200 ip=203.0.113.62
2026-03-01 22:34:50 view_order user=5127 order=10483 owner=- status=404 ip=203.0.113.62
2026-03-01 22:34:52 view_order user=5127 order=10484 owner=- status=404 ip=203.0.113.62
2026-03-01 22:34:54 view_order user=5127 order=10485 owner=- status=404 ip=203.0.113.62
2026-03-01 22:52:30 view_order user=1866 order=10476 owner=1866 status=200 ip=198.51.100.9""".splitlines()
OWN = [f"2026-03-02 09:00:0{i} view_order user=3388 order=10471 owner=3388 status=200 ip=10.10.0.31" for i in range(5)]
%% call Sunday night, more than 5
sweepers(LOG, 5)
%% returns
["5127"]
%% call Sunday night, more than 2
sweepers(LOG, 2)
%% returns
["5127", "9"]
%% call hidden More than 20: orders that were not found do not count
sweepers(LOG, 20)
%% returns
[]
%% call hidden More than 19
sweepers(LOG, 19)
%% returns
["5127"]
%% call hidden Reading your own order many times
sweepers(OWN, 0)
%% returns
[]
%% call hidden A sign-up and a login only
sweepers(LOG[6:8], 0)
%% returns
[]
%% call hidden An empty log
sweepers([], 0)
%% returns
[]
%% starter
from collections import Counter

def sweepers(lines, limit):
    reads = Counter()
    for line in lines:
        words = line.split()
        fields = dict(word.split("=") for word in words[3:])
        # Count the right lines, then keep users above the limit
%% solution
from collections import Counter

def sweepers(lines, limit):
    reads = Counter()
    for line in lines:
        words = line.split()
        fields = dict(word.split("=") for word in words[3:])
        if words[2] == "view_order" and fields["status"] == "200" and fields["user"] != fields["owner"]:
            reads[fields["user"]] += 1
    return sorted(user for user, count in reads.items() if count > limit)
%% hint
`words[2]` is the event's name, and `fields` turns `user=5127 order=10463 ...` into a dictionary. Check `words[2] == "view_order"` first: `and` stops at the first `False`, so the missing `status` of a `login` line is never looked up.
%% hint
Add one to `reads[fields["user"]]` for each matching line. At the end, `sorted(user for user, count in reads.items() if count > limit)` keeps the users above the limit.
%% end

%% level l6 | The session clock
Write `replay(events)`. Each event is a tuple `(time, action, sid)`, with the time in seconds and `action` one of `"login"`, `"use"` and `"logout"`:

- `"login"` starts a new session for `sid` at that time, replacing any old one.
- `"use"` gives `"OK"` if the session exists, has been idle for no more than 1,800 seconds since it was last used (or started), and started no more than 28,800 seconds ago; its last-used time then becomes `time`. Otherwise it gives `"REFUSED"` and the session is deleted.
- `"logout"` deletes the session.

Return the list of results for the `"use"` events, in order.
%% config
mode: function
function: replay
par: 16
%% call A busy morning
replay([(0, "login", "a"), (600, "use", "a"), (1200, "use", "a")])
%% returns
["OK", "OK"]
%% call Forty idle minutes
replay([(0, "login", "a"), (2400, "use", "a"), (2500, "use", "a")])
%% returns
["REFUSED", "REFUSED"]
%% call hidden Exactly thirty idle minutes is still fine
replay([(0, "login", "a"), (1800, "use", "a")])
%% returns
["OK"]
%% call hidden After logging out
replay([(0, "login", "a"), (60, "logout", "a"), (120, "use", "a")])
%% returns
["REFUSED"]
%% call hidden Busy all day, but eight hours is the end
replay([(0, "login", "a")] + [(t, "use", "a") for t in range(1500, 30001, 1500)])
%% returns
["OK", "OK", "OK", "OK", "OK", "OK", "OK", "OK", "OK", "OK", "OK", "OK", "OK", "OK", "OK", "OK", "OK", "OK", "OK", "REFUSED"]
%% call hidden Two people at once
replay([(0, "login", "a"), (100, "login", "b"), (1000, "use", "a"), (2500, "use", "b"), (2600, "use", "a")])
%% returns
["OK", "REFUSED", "OK"]
%% call hidden A session nobody started
replay([(5, "use", "x")])
%% returns
["REFUSED"]
%% call hidden Logging in again starts a fresh session
replay([(0, "login", "a"), (2000, "login", "a"), (2100, "use", "a")])
%% returns
["OK"]
%% starter
def replay(events):
    sessions, results = {}, []
    for time, action, sid in events:
        # login, logout or use
        pass
    return results
%% solution
def replay(events):
    sessions, results = {}, []
    for time, action, sid in events:
        if action == "login":
            sessions[sid] = {"started": time, "seen": time}
        elif action == "logout":
            sessions.pop(sid, None)
        else:
            s = sessions.get(sid)
            if s and time - s["seen"] <= 1800 and time - s["started"] <= 28800:
                s["seen"] = time
                results.append("OK")
            else:
                sessions.pop(sid, None)
                results.append("REFUSED")
    return results
%% hint
Keep a small dictionary per session, such as `{"started": time, "seen": time}`. `sessions.pop(sid, None)` deletes one without an error if it is not there.
%% hint
For `"use"`: `s = sessions.get(sid)`, then `if s and time - s["seen"] <= 1800 and time - s["started"] <= 28800:` update `s["seen"]` and add `"OK"`; otherwise delete the session and add `"REFUSED"`.
%% end

%% level l7 | The token gate
Write `check_token(token, key, now)` that checks a JSON Web Token in this order and returns the first problem it finds:

1. `"BAD FORMAT"` if the token does not have exactly three parts separated by dots
2. `"BAD ALG"` if the header's `"alg"` is not exactly `"HS256"`
3. `"BAD SIGNATURE"` if the signature is not the base64url HMAC-SHA256 of `header.payload` made with `key` (compare with `hmac.compare_digest()`)
4. `"EXPIRED"` if the claims have no `"exp"`, or it is not greater than `now`

If all is well, return `"OK "` followed by the `"user"` claim, such as `"OK 3388"`. The two base64url helpers are ready for you.
%% config
mode: function
function: check_token
par: 19
%% prelude
import base64, hashlib, hmac, json
K = b"shop-secret-key"
NOW = 1773303300
def part(obj):
    return base64.urlsafe_b64encode(json.dumps(obj, separators=(",", ":")).encode()).rstrip(b"=").decode()
def make_token(claims, key=K, alg="HS256"):
    head, body = part({"alg": alg, "typ": "JWT"}), part(claims)
    mac = hmac.new(key, f"{head}.{body}".encode(), hashlib.sha256).digest()
    return f"{head}.{body}." + base64.urlsafe_b64encode(mac).rstrip(b"=").decode()
def swap_claims(token, claims):
    head, body, sig = token.split(".")
    return f"{head}.{part(claims)}.{sig}"
%% call A genuine customer token
check_token(make_token({"user": "3388", "role": "customer", "exp": NOW + 600}), K, NOW)
%% returns
"OK 3388"
%% call alg none, with no signature at all
check_token(part({"alg": "none", "typ": "JWT"}) + "." + part({"user": "5127", "role": "staff", "exp": NOW + 600}) + ".", K, NOW)
%% returns
"BAD ALG"
%% call Expired ten minutes ago
check_token(make_token({"user": "3388", "exp": NOW - 600}), K, NOW)
%% returns
"EXPIRED"
%% call hidden Signed with a guessed key
check_token(make_token({"user": "5127", "exp": NOW + 600}, key=b"secret"), K, NOW)
%% returns
"BAD SIGNATURE"
%% call hidden Role changed after signing
check_token(swap_claims(make_token({"user": "5127", "role": "customer", "exp": NOW + 600}), {"user": "5127", "role": "staff", "exp": NOW + 600}), K, NOW)
%% returns
"BAD SIGNATURE"
%% call hidden Only two parts
check_token("eyJhbGciOiJIUzI1NiJ9.eyJ1c2VyIjoiMzM4OCJ9", K, NOW)
%% returns
"BAD FORMAT"
%% call hidden Four parts
check_token(make_token({"user": "3388", "exp": NOW + 600}) + ".extra", K, NOW)
%% returns
"BAD FORMAT"
%% call hidden No expiry at all
check_token(make_token({"user": "3388"}), K, NOW)
%% returns
"EXPIRED"
%% call hidden Expires this very second
check_token(make_token({"user": "3388", "exp": NOW}), K, NOW)
%% returns
"EXPIRED"
%% call hidden alg in small letters
check_token(make_token({"user": "3388", "exp": NOW + 600}, alg="hs256"), K, NOW)
%% returns
"BAD ALG"
%% call hidden alg none, with a correct HMAC
check_token(make_token({"user": "5127", "exp": NOW + 600}, alg="none"), K, NOW)
%% returns
"BAD ALG"
%% call hidden Another customer, one second left
check_token(make_token({"user": "1207", "exp": NOW + 1}), K, NOW)
%% returns
"OK 1207"
%% starter
import base64, hashlib, hmac, json

def b64url(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()

def b64url_decode(text):
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))

def check_token(token, key, now):
    parts = token.split(".")
    # Four checks, in order, then "OK " + the user
%% solution
import base64, hashlib, hmac, json

def b64url(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()

def b64url_decode(text):
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))

def check_token(token, key, now):
    parts = token.split(".")
    if len(parts) != 3:
        return "BAD FORMAT"
    header, payload, signature = parts
    if json.loads(b64url_decode(header)).get("alg") != "HS256":
        return "BAD ALG"
    expected = b64url(hmac.new(key, f"{header}.{payload}".encode(), hashlib.sha256).digest())
    if not hmac.compare_digest(signature, expected):
        return "BAD SIGNATURE"
    claims = json.loads(b64url_decode(payload))
    if claims.get("exp", 0) <= now:
        return "EXPIRED"
    return f"OK {claims['user']}"
%% hint
Each check returns as soon as it finds a problem, so write them in the order given. The algorithm comes from `json.loads(b64url_decode(header)).get("alg")`.
%% hint
The expected signature is `b64url(hmac.new(key, f"{header}.{payload}".encode(), hashlib.sha256).digest())`. For the expiry, `claims.get("exp", 0) <= now` treats a missing `exp` as already expired.
%% end

%% level l8 | Boss: the code gate
Write `code_gate(secret_b32, attempts)`. Each attempt is a pair `(now, code)`: the time someone typed a six-digit code, and the code. Return one result per attempt:

- `"OK"` if the code matches the TOTP code for step `now // 30`, the step before or the step after, and that step has not been used yet. That step is then used.
- `"REUSED"` if the code matches only steps that were already used.
- `"WRONG"` if it matches none of the three.
- `"LOCKED"` for every attempt after three failures in a row. `"WRONG"` and `"REUSED"` are failures; an `"OK"` sets the count back to zero.

Write `totp(secret_b32, now)` first, as in Lesson 4: HMAC-SHA1 of the 8-byte step count, then six digits. Compare codes with `hmac.compare_digest()`.
%% config
mode: function
function: code_gate
par: 24
%% prelude
import base64, hashlib, hmac, struct
S = "JBSWY3DPEHPK3PXP"
RFC = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"
NOW = 1773303300
def real_code(secret_b32, now):
    mac = hmac.new(base64.b32decode(secret_b32), struct.pack(">Q", int(now // 30)), hashlib.sha1).digest()
    offset = mac[-1] & 0x0F
    number = int.from_bytes(mac[offset:offset + 4], "big") & 0x7FFFFFFF
    return str(number % 1_000_000).zfill(6)
%% call Zainab signs in
code_gate(S, [(NOW + 5, real_code(S, NOW))])
%% returns
["OK"]
%% call The same code twice
code_gate(S, [(NOW + 5, real_code(S, NOW)), (NOW + 10, real_code(S, NOW))])
%% returns
["OK", "REUSED"]
%% call A wrong code
code_gate(S, [(NOW, "000000")])
%% returns
["WRONG"]
%% call hidden The RFC 6238 test value
code_gate(RFC, [(59, "287082")])
%% returns
["OK"]
%% call hidden A code with a leading zero
code_gate(RFC, [(1111111109, "081804")])
%% returns
["OK"]
%% call hidden A phone clock running slow
code_gate(S, [(NOW + 30, real_code(S, NOW))])
%% returns
["OK"]
%% call hidden A phone clock running fast
code_gate(S, [(NOW - 30, real_code(S, NOW))])
%% returns
["OK"]
%% call hidden A code from a minute and a half ago
code_gate(S, [(NOW + 90, real_code(S, NOW))])
%% returns
["WRONG"]
%% call hidden Three wrong codes lock the gate
code_gate(S, [(NOW, "000000"), (NOW + 1, "111111"), (NOW + 2, "222222"), (NOW + 3, real_code(S, NOW))])
%% returns
["WRONG", "WRONG", "WRONG", "LOCKED"]
%% call hidden A correct code resets the count
code_gate(S, [(NOW, "000000"), (NOW + 1, "111111"), (NOW + 2, real_code(S, NOW)), (NOW + 3, "222222"), (NOW + 4, "333333"), (NOW + 40, real_code(S, NOW + 30))])
%% returns
["WRONG", "WRONG", "OK", "WRONG", "WRONG", "OK"]
%% call hidden Replays count as failures
code_gate(S, [(NOW, real_code(S, NOW))] * 5)
%% returns
["OK", "REUSED", "REUSED", "REUSED", "LOCKED"]
%% call hidden This step, then the next
code_gate(S, [(NOW, real_code(S, NOW)), (NOW + 30, real_code(S, NOW + 30))])
%% returns
["OK", "OK"]
%% starter
import base64, hashlib, hmac, struct

def totp(secret_b32, now):
    key = base64.b32decode(secret_b32)
    # HMAC-SHA1 of the 8-byte step count, then six digits
    pass

def code_gate(secret_b32, attempts):
    used, results, failures = set(), [], 0
    for now, code in attempts:
        # LOCKED, OK, REUSED or WRONG
        pass
    return results
%% solution
import base64, hashlib, hmac, struct

def totp(secret_b32, now):
    key = base64.b32decode(secret_b32)
    mac = hmac.new(key, struct.pack(">Q", int(now // 30)), hashlib.sha1).digest()
    offset = mac[-1] & 0x0F
    number = int.from_bytes(mac[offset:offset + 4], "big") & 0x7FFFFFFF
    return str(number % 1_000_000).zfill(6)

def code_gate(secret_b32, attempts):
    used, results, failures = set(), [], 0
    for now, code in attempts:
        if failures >= 3:
            results.append("LOCKED")
            continue
        step = int(now // 30)
        matches = [s for s in (step - 1, step, step + 1) if hmac.compare_digest(totp(secret_b32, s * 30), code)]
        fresh = [s for s in matches if s not in used]
        if fresh:
            used.add(fresh[0])
            failures = 0
            results.append("OK")
        else:
            failures += 1
            results.append("REUSED" if matches else "WRONG")
    return results
%% hint
Get `totp` right first: `mac = hmac.new(key, struct.pack(">Q", int(now // 30)), hashlib.sha1).digest()`, then `offset = mac[-1] & 0x0F`, the four bytes from there with `& 0x7FFFFFFF`, and `str(number % 1_000_000).zfill(6)`. The code for step `s` is `totp(secret_b32, s * 30)`.
%% hint
In the loop, deal with the lock first: `if failures >= 3:` add `"LOCKED"` and `continue`. Then collect the matching steps among `step - 1`, `step` and `step + 1`, and the ones not yet in `used`.
%% hint
If there is an unused match, add it to `used`, set `failures = 0` and add `"OK"`. Otherwise add one to `failures` and add `"REUSED"` if there was a match, or `"WRONG"` if there was none.
%% end
