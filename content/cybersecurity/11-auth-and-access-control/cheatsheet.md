---
title: "Authentication and Access Control: cheat sheet"
---
## Words

| Word | Meaning |
| --- | --- |
| Authentication | proving who you are: logging in |
| Authorisation, access control | deciding what a signed-in person may see and do |
| Dictionary attack | hashing likely passwords and comparing them with a stolen table |
| Salt | random bytes stored with each hash, so equal passwords give different hashes |
| Key stretching | a deliberately slow hash (Argon2id, scrypt, bcrypt, PBKDF2), so every guess costs time |
| Broken access control | the server hands over a record or an action without checking the person may have it |
| IDOR | insecure direct object reference: changing an ID in a request reaches someone else's record |
| Horizontal / vertical | another user's data at your level / the powers of a higher role |
| Session ID | a random ticket in a cookie; whoever holds it **is** that user |
| Bits | unpredictability; each hexadecimal character is 4 bits. At least 64, better 128 |
| Session fixation | an ID planted or seen before login that still works after it |
| JWT (JSON Web Token) | `header.payload.signature` in base64url; the claims are readable by anyone |
| `exp` | a token's expiry, in seconds since 1 January 1970 |
| MFA | two different kinds of evidence: something you know, have or are |
| TOTP | a six-digit code from a shared secret and the current 30-second step (RFC 6238) |
| Security key, passkey (FIDO2) | sign-in bound to the site's origin, so a fake page cannot relay it |
| RBAC | role-based access control: permissions belong to roles, people get roles |
| Least privilege, deny by default | each role gets only what the job needs; anything not granted is refused |
| Leaver | someone who has left; their access must leave with them |

## Storing passwords (OWASP)

| Choice | Settings |
| --- | --- |
| Argon2id | 19 MiB of memory, 2 iterations, 1 thread |
| scrypt | N = 2^17, r = 8, p = 1 |
| bcrypt | cost 10 or more; older systems; reads only the first 72 bytes |
| PBKDF2-HMAC-SHA256 | 600,000 rounds; where only FIPS-approved methods are allowed |

- A new random salt for every password (16 bytes from `secrets`).
- Store the method, rounds, salt and hash together: `pbkdf2_sha256$600000$<salt>$<hash>`.
- Compare with `hmac.compare_digest()`. Raise the rounds over time and re-hash at each person's next login.
- Linux keeps its hashes in `/etc/shadow` (readable by root only); `$y$` means yescrypt.

## Password rules (NIST SP 800-63B-4, 2025)

- At least 15 characters when the password is the only factor, 8 with MFA; allow at least 64.
- Refuse common, leaked and obvious passwords (the user name, the shop's name).
- No composition rules (one capital, one symbol...), no scheduled changes. Change on evidence of theft.
- Allow pasting and password managers. Limit failed attempts.

## Access control checklist

1. Nobody signed in: `401`.
2. Signed in, but the record is not theirs and no role allows it: `404` (or `403` when its existence is no secret).
3. Check on the server, on every request. Hidden buttons and unlisted addresses are not checks.
4. One check function, used everywhere; deny by default.
5. Log reads of other people's records and alert on many in a row.
6. Test with two accounts you own: can test-a read test-b's order?

## Sessions

| Rule | Why |
| --- | --- |
| 128-bit IDs from `secrets` | cannot be guessed |
| A new ID at login | stops session fixation |
| Idle timeout (30 minutes) and absolute timeout (8 hours) | limits what a stolen ticket can do |
| Delete the server's record at logout | copies of the cookie stop working |
| `HttpOnly; Secure; SameSite`, never in the address | keeps the ID from scripts, plain HTTP, other sites and logs |

## Checking a JWT

1. Three parts, or refuse.
2. The algorithm is the one **the server** chose: never `none`, never read from the token.
3. The signature matches, compared with `hmac.compare_digest()`.
4. `exp` is in the future; refuse a token without one.
5. No secrets in the payload, and short lifetimes, because a JWT cannot be ended early without a list of cancelled tokens.

## Second factors

| Factor | Against a fake page that relays everything |
| --- | --- |
| Code by text message | relayed in seconds; numbers can be moved to a criminal's SIM |
| Code from an app (TOTP) | relayed in seconds while still valid |
| Security key or passkey (FIDO2) | resists: the answer only works for the real origin |

Checking TOTP: accept the current step and one either side, never the same step twice, and limit attempts.

## Leaver checklist

- On the last day, disable their accounts on every system: shop, servers, email, VPN.
- End their sessions, remove their SSH keys, change shared passwords they knew.
- Collect their devices and remove them from group chats.
- Give whoever needs their access a role of their own, never the leaver's account.
- Every quarter, compare every system's accounts with the staff list.

## Lab commands

```shell sim label="Analyst workstation"
grep "user=5127" evidence/orders-api.log
cat test-accounts.txt
curl -s -b "session=9d41c07be2" http://shop.tundemart.internal/api/orders/10562
curl -sI https://staging.tundemart.internal/ | grep -i set-cookie
grep emeka evidence/auth.log
```

```shell sim label="Web server" host="web01"
grep emeka /etc/passwd
grep AllowUsers /etc/ssh/sshd_config
last
```

## Python patterns

```python
import base64, hashlib, hmac, json, secrets, string, struct

salt = secrets.token_bytes(16)
digest = hashlib.pbkdf2_hmac("sha256", b"a long passphrase", salt, 600_000)
stored = f"pbkdf2_sha256$600000${salt.hex()}${digest.hex()}"

method, rounds, salt_hex, hash_hex = stored.split("$")
again = hashlib.pbkdf2_hmac("sha256", b"a long passphrase", bytes.fromhex(salt_hex), int(rounds))
print(hmac.compare_digest(again.hex(), hash_hex))      # True

sid = secrets.token_hex(16)                             # a 128-bit session ID
print(4 * len(sid) if all(c in string.hexdigits for c in sid) else 0)   # 128

def b64url_decode(text):
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))
token = "eyJhbGciOiJIUzI1NiJ9.eyJ1c2VyIjoiMzM4OCJ9.sig"
print(json.loads(b64url_decode(token.split(".")[1])))   # {'user': '3388'}: no key needed

def totp(secret_b32, now):
    mac = hmac.new(base64.b32decode(secret_b32), struct.pack(">Q", int(now // 30)), hashlib.sha1).digest()
    offset = mac[-1] & 0x0F
    number = int.from_bytes(mac[offset:offset + 4], "big") & 0x7FFFFFFF
    return str(number % 1_000_000).zfill(6)
print(totp("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", 59))     # 287082 (RFC 6238)

ROLES = {"dispatch": {"view_todays_deliveries"}, "operations": {"view_all_orders", "edit_prices"}}
USERS = {"musa": {"dispatch"}}
def can(user, permission):
    return any(permission in ROLES.get(role, set()) for role in USERS.get(user, set()))
print(can("musa", "edit_prices"), can("emeka", "view_all_orders"))   # False False
```
