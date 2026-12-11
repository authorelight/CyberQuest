---
title: Second Factors, Roles and Leavers
---
Lesson 2 ended with a question: why was Emeka's account reading orders on the dispatch tablet, weeks after he left? Zainab took it down to the dispatch bay this morning.

The riders were surprised anyone asked. Emeka used to supervise dispatch, and his account was the only one that showed the delivery list. When he left in January, he wrote his user name and password on a strip of tape on the back of the tablet so the team could keep working, and they have used it ever since.

Then Musa, one of the riders, went quiet. On Wednesday afternoon he saw Chidi's warning in the staff group chat and tapped the link to see what the fuss was about. A TundeMart staff login page opened. He typed the name and password from the tape. It said "wrong password", so later he tried once more, then gave up. You have seen both visits before:

```shell sim label="Analyst workstation"
grep staff-login evidence/dns.log
grep emeka evidence/auth.log
```

The DNS log from Module 3 shows the dispatch tablet looking up the fake site at 15:20 and again at 16:05. The next morning, at 09:05:40, someone at `198.51.100.77` tried a wrong password for `emeka` on the web server, and four seconds later the right one. One of Musa's two attempts must have had a typing mistake; the attacker tried both. And Emeka had used the same password for his account on the server.

One password, written on tape, typed into a fake page, opened the server. Three things would each have stopped it: a second factor, accounts with the right roles, and closing accounts when people leave. This lesson covers all three.

## Something you know, have or are

There are three kinds of evidence that you are who you say:

- something you **know**: a password or PIN
- something you **have**: a phone with a code app, a security key
- something you **are**: a fingerprint or face

**Multi-factor authentication (MFA)** asks for two different kinds. A stolen password alone then gets the attacker nothing, because they do not have your phone. Two passwords are still one factor.

## How a code app works

The most common second factor is a phone app that shows a six-digit code, changing every 30 seconds. It uses **TOTP**, time-based one-time passwords (RFC 6238). When you switch it on, the site shows a QR code holding a random **secret**, and your app saves it. From then on, both sides take the current time, count how many 30-second steps have passed since 1970, and mix that number with the secret using HMAC, the keyed hash from Module 6. Same secret, same clock, same code, with nothing sent between them.

```python run
import base64, hashlib, hmac, struct

def totp(secret_b32, now, digits=6, step=30):
    key = base64.b32decode(secret_b32)
    counter = int(now // step)
    mac = hmac.new(key, struct.pack(">Q", counter), hashlib.sha1).digest()
    offset = mac[-1] & 0x0F
    number = int.from_bytes(mac[offset:offset + 4], "big") & 0x7FFFFFFF
    return str(number % 10 ** digits).zfill(digits)

RFC_SECRET = base64.b32encode(b"12345678901234567890").decode()
print(RFC_SECRET)
print(totp(RFC_SECRET, 59, digits=8), "should be 94287082")
print(totp(RFC_SECRET, 1111111109, digits=8), "should be 07081804")
```

Line by line:

- The secret is written in **base32**, which uses only capital letters and the digits 2 to 7, so people can type it if the QR code will not scan. `b32decode` turns it back into bytes.
- `now // step` counts whole 30-second steps; `//` divides and drops the remainder.
- `struct.pack(">Q", counter)` writes the count as exactly eight bytes, biggest first, which is the form the standard expects.
- The last four lines turn the 20-byte HMAC into a short number: the last byte picks a place to read four bytes from (`& 0x0F` keeps a value from 0 to 15), `& 0x7FFFFFFF` drops the top bit, `% 10 ** digits` keeps the last six digits, and `zfill` adds leading zeros.

The two results match the test values printed in RFC 6238 itself, which is how you know the code is right. Real apps use the same steps with each person's own secret:

```python run
import base64, hashlib, hmac, secrets, struct, time

def totp(secret_b32, now, digits=6, step=30):
    key = base64.b32decode(secret_b32)
    mac = hmac.new(key, struct.pack(">Q", int(now // step)), hashlib.sha1).digest()
    offset = mac[-1] & 0x0F
    number = int.from_bytes(mac[offset:offset + 4], "big") & 0x7FFFFFFF
    return str(number % 10 ** digits).zfill(digits)

secret = base64.b32encode(secrets.token_bytes(20)).decode()
now = time.time()
print("secret for the QR code:", secret)
print("code now:", totp(secret, now), " in 30 seconds:", totp(secret, now + 30))
```

`time.time()` gives the current time in seconds since 1970. Each run makes a new secret, and the next step's code is different.

## Checking a code

The server's side has three rules. Accept the current step and one step either side, because phone clocks drift a little. Never accept the same step twice, so a code someone watched you type is worthless. And limit attempts: there are only a million six-digit codes, so unlimited guessing would eventually work.

```python run
import base64, hashlib, hmac, struct

def totp(secret_b32, now, digits=6, step=30):
    key = base64.b32decode(secret_b32)
    mac = hmac.new(key, struct.pack(">Q", int(now // step)), hashlib.sha1).digest()
    offset = mac[-1] & 0x0F
    number = int.from_bytes(mac[offset:offset + 4], "big") & 0x7FFFFFFF
    return str(number % 10 ** digits).zfill(digits)

SECRET = "JBSWY3DPEHPK3PXP"
used_steps = set()

def check_code(code, now):
    step = int(now // 30)
    for s in (step - 1, step, step + 1):
        if s not in used_steps and hmac.compare_digest(totp(SECRET, s * 30), code):
            used_steps.add(s)
            return True
    return False

NOW = 1773303300   # Thursday 09:15 in Lagos
code = totp(SECRET, NOW)
print(check_code(code, NOW + 20))       # typed 20 seconds later
print(check_code(code, NOW + 25))       # the same code again
print(check_code(totp(SECRET, NOW - 600), NOW))   # a code from ten minutes ago
```

`totp(SECRET, s * 30)` makes the code for step `s`, because any time inside a step gives that step's code. The first check passes, the second is a replay and fails, and the third has expired.

The third rule, limiting attempts, matters more than it looks. Here is the arithmetic for an attacker who already has the password and guesses codes:

```python run
accepted_at_once = 3                 # the current step and one either side
guesses_needed = 1_000_000 / accepted_at_once

no_limit = guesses_needed / 100 / 60          # 100 guesses a second, in minutes
with_limit = guesses_needed / (5 * 4 * 24)    # 5 guesses every 15 minutes, in days
print(f"about {guesses_needed:,.0f} guesses on average")
print(f"no limit: about {no_limit:.0f} minutes")
print(f"5 tries every 15 minutes: about {with_limit:.0f} days")
```

`:,.0f` prints a number with commas between the thousands and no decimal places, and `5 * 4 * 24` is five guesses, four times an hour, for 24 hours. Without a limit, the attacker gets in within the hour. With one, it takes nearly two years, and every lock-out along the way is a warning sign that someone has the password.

Now replay Thursday with MFA switched on. Musa typed a password into the fake page at 16:05 on Wednesday. Even if he had also typed a code, that code was dead long before 09:05 the next morning. The attacker would have held a correct password and nothing else.

## Not all second factors are equal

A code app is far better than a password alone, and better than codes sent by SMS, which can be redirected when a criminal persuades a mobile network to move your number to their SIM card. But a code app has a weak spot: a fake page can ask for the code too, and pass it to the real site within seconds, while it is still valid.

%% redteam Fake pages ask for codes too
In July 2022, 76 Cloudflare employees received texts linking to a convincing copy of the company's login page. Three typed in their passwords. The page sent each one, and the code that followed, to the attackers through the messaging app Telegram, in real time. It failed, because Cloudflare does not use codes: every employee has a FIDO2 security key. Twilio, hit by the same campaign around the same time, was breached. A code typed by a person can be relayed. A security key's answer cannot.
%% end

**Security keys** and **passkeys** (the FIDO2 standard) stop relays because the browser tells the key which **origin** is asking, the scheme, host and port from Module 4, and the key's answer is only valid for that origin. Here is a model:

```python run
import hashlib, hmac, secrets

device_key = secrets.token_bytes(32)     # stays inside Zainab's security key
REAL = "https://shop.tundemart.internal"

def key_answers(challenge, origin):
    return hmac.new(device_key, challenge + origin.encode(), hashlib.sha256).digest()

def shop_accepts(challenge, answer):
    expected = hmac.new(device_key, challenge + REAL.encode(), hashlib.sha256).digest()
    return hmac.compare_digest(answer, expected)

challenge = secrets.token_bytes(16)
print("signing in on the real shop:", shop_accepts(challenge, key_answers(challenge, REAL)))
fake = key_answers(challenge, "https://tundemart-staff-login.example")
print("answer captured by the fake page:", shop_accepts(challenge, fake))
```

The fake page can collect the key's answer and pass it on, but the answer is bound to the fake origin, so the real shop refuses it. Real keys use public-key signatures (Module 6), so the server stores only a public key and nothing worth stealing; HMAC keeps this model short. NIST's 2025 sign-in guidance says that any service which requires two factors must offer at least one phishing-resistant option of this kind.

## Roles: each job gets only what it needs

The second failure was the account itself. The shop has only two kinds of account: customers, and staff who can do everything, from reading every order to changing prices. So the riders, who need today's delivery list, were signed in with full staff powers on a tablet that stays in an open bay all day.

**Role-based access control (RBAC)** fixes this. Permissions belong to **roles**, and people get roles. Each role gets only what that job needs, the principle of **least privilege** from Module 1.

```python run
ROLE_PERMISSIONS = {
    "customer": {"view_own_orders"},
    "dispatch": {"view_todays_deliveries", "mark_delivered"},
    "operations": {"view_all_orders", "edit_prices"},
    "admin": {"view_all_orders", "edit_prices", "manage_accounts"},
}
USER_ROLES = {"zainab": {"operations"}, "chidi": {"admin"}, "musa": {"dispatch"}}

def can(user, permission):
    roles = USER_ROLES.get(user, set())
    return any(permission in ROLE_PERMISSIONS[role] for role in roles)

for user, permission in [("musa", "view_todays_deliveries"), ("musa", "edit_prices"),
                         ("zainab", "edit_prices"), ("emeka", "view_all_orders")]:
    print(f"{user:7} {permission:24} {can(user, permission)}")
```

`any(...)` is `True` if at least one of the user's roles includes the permission. A user with no roles, such as `emeka` once he is removed, gets an empty set from `.get()` and is refused everything: **deny by default**. To change what dispatch can do, you change one role, not every rider.

Personal accounts matter as well. Every action on the tablet was logged as "emeka", so the logs blamed a man who had left. With one account per rider, the log tells the truth about who did what.

## Leavers

The third failure is the simplest. When someone leaves, their access must leave with them, on their last day, everywhere. Look at the server:

```shell sim label="Web server" host="web01"
grep emeka /etc/passwd
grep AllowUsers /etc/ssh/sshd_config
last
```

Emeka's account still has a login shell, `/bin/bash`, and a comment saying he left in January. The SSH settings name him as one of only three users allowed to log in. And `last`, which lists recent logins, shows him logged in right now from `198.51.100.77`. Module 1 found him in a set difference, `accounts - current_staff`; you will check every system at once in the final exercise.

%% blueteam The leaver checklist
On a person's last day: disable their accounts on every system (shop, servers, email, VPN), end their open sessions and remove their SSH keys, change any shared password they knew, collect their devices and remove them from group chats. Once a quarter, compare every system's accounts with the current staff list. Never pass a leaver's account on to the people who still need its access; give those people the right role instead.
%% end

%% question q-mfa-thursday | choice
Suppose Emeka's account had needed a code from a phone app as well as the password. Musa types the password, and a code, into the fake page at 16:05 on Wednesday. What happens at 09:05 on Thursday?
%% choice correct
The login fails: the attacker has the password, but Wednesday's code expired within a minute or so
%% choice
The login succeeds, because the attacker captured both factors
%% choice
The login succeeds, because a code app protects only the shop's web pages
%% choice
The login fails, because a code app makes the password itself unreadable
%% explain
A code is valid for its own 30-second step, plus one step either side, and never twice. A relay attack only works if the fake page passes the code on at once; a code used seventeen hours later is useless. The password itself is still stolen, though, so it must be changed.
%% end

%% question q-mfa-steps | predict
What does this print?

```python
print(*[now // 30 for now in [0, 29, 30, 59, 60]])
```
%% answer
0 0 1 1 2
%% explain
`//` divides and drops the remainder, so every time from 0 to 29 is step 0, 30 to 59 is step 1, and 60 starts step 2. The `*` hands the list's items to `print()` separately, which puts spaces between them.
%% end

%% question q-rbac-tablet | multi
Which changes follow least privilege for the dispatch tablet?
%% choice correct
Give each rider their own account with a dispatch role that sees only today's deliveries
%% choice correct
Disable Emeka's accounts on every system today
%% choice correct
Require a second factor for every staff account
%% choice
Keep using Emeka's account but write a new password on the tape
%% choice
Give the dispatch accounts full staff powers so they never lack a permission
%% explain
Riders need the delivery list and nothing more, under their own names, so the logs tell the truth. A leaver's account must close, not be passed on, and a password on tape is still a password anyone in the bay can read. MFA makes a stolen password alone useless.
%% end

## Your turn

%% exercise ex-mfa-totp | Make the six-digit code
Write `totp(secret_b32, now)` that returns the six-digit TOTP code (as text, with leading zeros) for the base32 secret at time `now`, using 30-second steps and HMAC-SHA1, as in the lesson.
%% starter
import base64, hashlib, hmac, struct

def totp(secret_b32, now):
    key = base64.b32decode(secret_b32)
    counter = int(now // 30)
    # HMAC-SHA1 of the 8-byte counter, then the four steps that make six digits
    pass
%% solution
import base64, hashlib, hmac, struct

def totp(secret_b32, now):
    key = base64.b32decode(secret_b32)
    counter = int(now // 30)
    mac = hmac.new(key, struct.pack(">Q", counter), hashlib.sha1).digest()
    offset = mac[-1] & 0x0F
    number = int.from_bytes(mac[offset:offset + 4], "big") & 0x7FFFFFFF
    return str(number % 1_000_000).zfill(6)
%% tests
S = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"
expect(totp(S, 59), "287082", "RFC 6238, 59 seconds")
expect(totp(S, 1111111109), "081804", "a code with a leading zero")
expect(totp(S, 1234567890), "005924", "two leading zeros")
expect(totp(S, 2000000000), "279037", "the year 2033")
expect(totp(S, 30), totp(S, 59), "the same step gives the same code")
check(totp(S, 59) != totp(S, 60), "the next step gives a new code")
%% hint
`hmac.new(key, struct.pack(">Q", counter), hashlib.sha1).digest()` gives the 20-byte HMAC.
%% hint
`offset = mac[-1] & 0x0F`, then `int.from_bytes(mac[offset:offset + 4], "big") & 0x7FFFFFFF`, then `str(number % 1_000_000).zfill(6)`.
%% end

%% exercise ex-rbac-can | Deny by default
Write `can(user, permission, user_roles, role_permissions)`. `user_roles` maps users to a set of role names and `role_permissions` maps role names to a set of permissions. Return `True` only if one of the user's roles grants the permission. Unknown users, and roles missing from `role_permissions`, grant nothing.
%% starter
def can(user, permission, user_roles, role_permissions):
    roles = user_roles.get(user, set())
    # True if any of these roles includes the permission
%% solution
def can(user, permission, user_roles, role_permissions):
    roles = user_roles.get(user, set())
    return any(permission in role_permissions.get(role, set()) for role in roles)
%% tests
RP = {"dispatch": {"view_todays_deliveries", "mark_delivered"}, "operations": {"view_all_orders", "edit_prices"}}
UR = {"musa": {"dispatch"}, "zainab": {"operations"}, "kemi": {"dispatch", "operations"}, "temp": {"intern"}}
expect(can("musa", "view_todays_deliveries", UR, RP), True, "a rider sees the delivery list")
expect(can("musa", "edit_prices", UR, RP), False, "a rider cannot change prices")
expect(can("kemi", "edit_prices", UR, RP), True, "one of two roles is enough")
expect(can("emeka", "view_all_orders", UR, RP), False, "an unknown user gets nothing")
expect(can("temp", "view_all_orders", UR, RP), False, "a role nobody defined grants nothing")
%% hint
Use `role_permissions.get(role, set())` so a missing role becomes an empty set instead of an error.
%% hint
`return any(permission in role_permissions.get(role, set()) for role in roles)`.
%% end

%% exercise ex-mfa-check | Check a code, once
Write `check_code(secret_b32, code, now, used)`. `used` is a set of time steps whose codes were already accepted. Return `True` if `code` matches the code for step `now // 30`, or the step before or after it, and that step is not in `used`; add the matching step to `used` before returning. Otherwise return `False`. Compare codes with `hmac.compare_digest()`. A `totp(secret_b32, now)` function is ready for you.
%% starter
import base64, hashlib, hmac, struct

def totp(secret_b32, now):
    key = base64.b32decode(secret_b32)
    mac = hmac.new(key, struct.pack(">Q", int(now // 30)), hashlib.sha1).digest()
    offset = mac[-1] & 0x0F
    number = int.from_bytes(mac[offset:offset + 4], "big") & 0x7FFFFFFF
    return str(number % 1_000_000).zfill(6)

def check_code(secret_b32, code, now, used):
    step = int(now // 30)
    # Try step - 1, step and step + 1
%% solution
import base64, hashlib, hmac, struct

def totp(secret_b32, now):
    key = base64.b32decode(secret_b32)
    mac = hmac.new(key, struct.pack(">Q", int(now // 30)), hashlib.sha1).digest()
    offset = mac[-1] & 0x0F
    number = int.from_bytes(mac[offset:offset + 4], "big") & 0x7FFFFFFF
    return str(number % 1_000_000).zfill(6)

def check_code(secret_b32, code, now, used):
    step = int(now // 30)
    for s in (step - 1, step, step + 1):
        if s not in used and hmac.compare_digest(totp(secret_b32, s * 30), code):
            used.add(s)
            return True
    return False
%% tests
S, NOW = "JBSWY3DPEHPK3PXP", 1773303300
used = set()
expect(check_code(S, totp(S, NOW), NOW + 5, used), True, "the current code")
expect(check_code(S, totp(S, NOW), NOW + 10, used), False, "the same code a second time")
expect(check_code(S, totp(S, NOW - 30), NOW, set()), True, "the previous step, for a slow clock")
expect(check_code(S, totp(S, NOW + 30), NOW, set()), True, "the next step, for a fast clock")
expect(check_code(S, totp(S, NOW - 600), NOW, set()), False, "a code from ten minutes ago")
expect(check_code(S, "000000" if totp(S, NOW) != "000000" else "111111", NOW, set()), False, "a wrong code")
fresh = set()
check_code(S, totp(S, NOW), NOW, fresh)
expect(fresh, {NOW // 30}, "the accepted step is recorded")
check(calls("compare_digest"), "compare codes with hmac.compare_digest()")
%% hint
Loop over `(step - 1, step, step + 1)`. The code for step `s` is `totp(secret_b32, s * 30)`.
%% hint
Inside the loop: `if s not in used and hmac.compare_digest(totp(secret_b32, s * 30), code):`, then `used.add(s)` and `return True`. After the loop, `return False`.
%% end

%% exercise ex-leavers | Challenge: the quarterly account review
Write `stale_accounts(systems, staff, service)`. `systems` maps a system's name to the set of account names on it; `staff` is the set of current staff and `service` the set of approved non-person accounts (such as `www-data`). Return a sorted list of strings `"SYSTEM: ACCOUNT"` for every account that is in neither set. Compare names ignoring capitals, but report each account as the system writes it.
%% starter
def stale_accounts(systems, staff, service):
    known = {name.lower() for name in staff | service}
    found = []
    # Check every account on every system
    return sorted(found)
%% solution
def stale_accounts(systems, staff, service):
    known = {name.lower() for name in staff | service}
    found = []
    for system, accounts in systems.items():
        for account in accounts:
            if account.lower() not in known:
                found.append(f"{system}: {account}")
    return sorted(found)
%% tests
SYSTEMS = {
    "shop": {"tunde", "zainab", "chidi", "emeka"},
    "web01": {"chidi", "emeka", "www-data", "analyst"},
    "email": {"tunde", "zainab", "chidi", "emeka", "musa", "kemi"},
}
STAFF = {"tunde", "zainab", "chidi", "musa"}
SERVICE = {"www-data", "analyst"}
expect(stale_accounts(SYSTEMS, STAFF, SERVICE), ["email: emeka", "email: kemi", "shop: emeka", "web01: emeka"], "TundeMart's systems")
expect(stale_accounts({"vpn": {"Emeka", "ZAINAB"}}, STAFF, SERVICE), ["vpn: Emeka"], "capitals are ignored, and the name is reported as written")
expect(stale_accounts({"shop": {"tunde"}}, STAFF, SERVICE), [], "nothing to remove")
expect(stale_accounts({}, STAFF, SERVICE), [], "no systems")
%% hint
`staff | service` joins the two sets, and the starter turns every name into lower case. Then test `account.lower() not in known`.
%% hint
Two loops: `for system, accounts in systems.items():` and inside it `for account in accounts:`. Add `f"{system}: {account}"` to `found` for each account nobody knows.
%% end

## What you learned

- Thursday's break-in came from one password, written on tape for a leaver's account, typed into a fake page, and reused on the server.
- **MFA** asks for two kinds of evidence. TOTP apps make six-digit codes from a shared secret and the time; servers accept a small window, never the same step twice, and limit attempts.
- Fake pages can relay passwords and codes in real time. **Security keys and passkeys** bind their answer to the site's origin, so a relayed answer is refused.
- **RBAC** gives roles only the permissions their job needs, denies everything else by default, and personal accounts keep the logs honest.
- When people leave, close every account on their last day, and review every system's accounts against the staff list regularly.
