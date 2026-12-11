---
title: "Public Keys, Signatures and Certificates"
---
The first lesson ended with a problem. A fingerprint proves that a download matches the published value, but who published the value? If the attackers had run a fake vendor website with their own fingerprint, the tampered tablet app would have passed every check. HMAC from the last lesson needs a secret key shared by both sides, and the vendor cannot share a secret with every shop in the country: one leak, and anyone could sign anything.

The answer is one of the great ideas of the twentieth century: **public-key cryptography**, where each person or company has **two** keys that work as a pair. In this lesson you will see how a key pair works (with a tiny version you can run), how it creates **digital signatures** that anyone can check but only one party can make, how **certificates** tie a key to a name, and why Emeka's login from a stranger's address worked when Chidi's would not have.

## Two keys instead of one

Think of a padlock that snaps shut without a key. You hand out open padlocks to anyone who asks, but you alone keep the key that opens them. Anyone can put a message in a box and snap your padlock on it; only you can open it. In cryptography the padlock is the **public key**, which you share freely, and the key is the **private key**, which never leaves your hands.

The pair also works the other way round, and that is even more useful: something locked with your **private** key can be unlocked by anyone with your public key, which proves that **you** locked it. That is a **signature**.

| | Symmetric (AES, HMAC) | Asymmetric (RSA, elliptic curves) |
| --- | --- | --- |
| Keys | one shared secret | a pair: public and private |
| Who can lock or sign | everyone who holds the secret | only the private key holder |
| Who can check | everyone who holds the secret | anyone with the public key |
| Speed | very fast | much slower |

Because asymmetric cryptography is slow, real systems combine both: a key pair proves identity and agrees on a fresh symmetric key, and AES does the bulk of the work. You will see exactly that inside TLS in the next lesson.

## A key pair you can run

**RSA**, named after its three inventors, is the most famous key-pair system. It rests on one fact: multiplying two large prime numbers is quick, but splitting the result back into those primes is extremely slow. Feel the difference:

```python run
import time

p, q = 1000003, 1000033
start = time.perf_counter()
n = p * q
print("Multiply:", n, f"({time.perf_counter() - start:.6f} seconds)")

start = time.perf_counter()
factor = 3
while n % factor:
    factor += 2
print("Split:", factor, n // factor, f"({time.perf_counter() - start:.2f} seconds)")
```

`time.perf_counter()` reads a precise clock. `n % factor` is the remainder, so the loop keeps trying odd numbers until one divides `n` exactly. Multiplying takes millionths of a second; splitting takes thousands of times longer, for a number of only 13 digits. Every two extra digits make this search about ten times longer, and real RSA numbers have 617 digits. Mathematicians know far cleverer methods than trying every divisor, yet none can split numbers that size.

Here is RSA with tiny primes, small enough to follow:

```python run
p, q = 61, 53
n = p * q
phi = (p - 1) * (q - 1)

e = 17
d = pow(e, -1, phi)

print("Public key:  e =", e, " n =", n)
print("Private key: d =", d)
```

`pow(e, -1, phi)` finds the number `d` that "undoes" `e`; you do not need the mathematics behind it. The public key is the pair `(e, n)`. The private key `d` can only be calculated by someone who knows the primes `61` and `53`. Here anyone could work them out from `3233`, but real RSA keys use primes over 300 digits long, and no computer on Earth can split their product.

Messages are numbers here. `pow(m, e, n)` raises `m` to the power `e` and keeps the remainder after dividing by `n`, which is how RSA locks and unlocks:

```python run
n, e, d = 3233, 17, 2753

for message in [65, 1000, 3000]:
    locked = pow(message, e, n)
    unlocked = pow(locked, d, n)
    print(f"{message:>5} -> locked {locked:>5} -> unlocked {unlocked:>5}")
```

Anyone holding the public key can lock a number; only the holder of `d` gets it back.

%% question q-pk-roundtrip | predict
What does this program print?

```python
n, e, d = 3233, 17, 2753
secret = 42
locked = pow(secret, e, n)
print(pow(locked, d, n) == secret, locked == secret)
```
%% answer
True False
%% explain
Unlocking with the private key `d` always gives back the original number, so the first comparison is `True`. The locked value is a different number (2557), so the second is `False`. You do not need to work out 2557 by hand to answer.
%% end

## Signatures: proof of who

A **digital signature** reverses the padlock. The vendor fingerprints the release, then transforms the fingerprint with its **private** key. Anyone can undo that with the vendor's **public** key and compare it with their own fingerprint of the file. If they match, two things are proven: the file is unchanged, and only the holder of the private key could have signed it.

```python run
import hashlib

n, e, d = 3233, 17, 2753

def toy_hash(text):
    return int(hashlib.sha256(text.encode()).hexdigest(), 16) % n

release = "Release 2.4.1 is genuine"
signature = pow(toy_hash(release), d, n)
print("Signature:", signature)

for text in [release, "Release 2.4.1 is genuine!"]:
    valid = pow(signature, e, n) == toy_hash(text)
    print(f"{text!r}: {'VALID' if valid else 'INVALID'}")
```

`int(..., 16)` reads the hexadecimal fingerprint as a whole number, and `% n` shrinks it to fit our tiny key. The signature checks out for the real text, and fails as soon as one character is added. Signatures protect software updates on every phone and laptop, Linux packages, email and documents. Chidi's tablets should refuse any app that is not signed by the vendor's key, whatever website it came from.

%% redteam Steal the signing key
If attackers steal a company's private signing key, their malware arrives "signed by" that company and passes every check. The Stuxnet attack in 2010 used signing keys stolen from two hardware companies. Signing keys belong in locked-down hardware, used by as few people as possible.
%% end

## Certificates: whose key is this?

A signature is only as good as the public key you check it with. Anyone can make a key pair, including the attackers, and their signatures are perfectly valid for **their** public key:

```python run
import hashlib

def toy_hash(text, n):
    return int(hashlib.sha256(text.encode()).hexdigest(), 16) % n

def verify(text, signature, e, n):
    return pow(signature, e, n) == toy_hash(text, n)

vendor = {"e": 17, "n": 3233}
attacker = {"e": 5, "n": 8633, "d": 5069}

fake = "Release 2.4.2 for the counter tablets"
signature = pow(toy_hash(fake, attacker["n"]), attacker["d"], attacker["n"])

print("With the attacker's public key:", verify(fake, signature, attacker["e"], attacker["n"]))
print("With the vendor's public key:  ", verify(fake, signature, vendor["e"], vendor["n"]))
```

The tablets reject the fake release, as long as they check with the **vendor's** public key. So everything depends on one question: is this public key really the vendor's? If an attacker can hand you **their** public key labelled "TundeMart", their signatures will look valid. A **certificate** solves this: it is a document holding a name, a public key and validity dates, **signed by a certificate authority** (CA), an organisation that checks who controls a name before signing. Your browser and operating system come with a list of about 150 root CAs they trust, called the **trust store**.

Ask the public TundeMart website for its certificate:

```shell sim label="Analyst workstation"
openssl s_client -connect www.tundemart.example:443
```

Read the **Certificate chain** from the bottom up:

- `s:` is the **subject** (whose certificate it is) and `i:` the **issuer** (who signed it).
- Certificate `0` belongs to `tundemart.example`, signed by **Let's Encrypt R11**, a free CA used by millions of websites.
- Certificate `1` belongs to R11, signed by **ISRG Root X1**, a root that is in every trust store.
- `v:` gives the validity dates: this certificate expires on 2 May 2026, as Let's Encrypt certificates last about three months.

That is a **chain of trust**: you trust the root, the root vouches for R11, and R11 vouches for `tundemart.example`. `Verification: OK` near the end means every link checked out. Here is the same walk in Python:

```python run
chain = [
    {"subject": "tundemart.example", "issuer": "Let's Encrypt R11"},
    {"subject": "Let's Encrypt R11", "issuer": "ISRG Root X1"},
]
trusted_roots = {"ISRG Root X1", "DigiCert Global Root G2"}

for cert in chain:
    print(f"{cert['subject']} is signed by {cert['issuer']}")

top = chain[-1]["issuer"]
print("Ends at a trusted root:", top in trusted_roots)
```

`chain[-1]` is the last item of the list. A real check also verifies every signature and the dates, and makes sure each link's issuer is the next certificate's subject.

The staging server shows a different arrangement:

```shell sim label="Analyst workstation"
openssl s_client -connect staging.tundemart.internal:443
```

Its certificate is signed by **TundeMart Internal CA**, a CA the company runs itself for internal servers. Your workstation trusts it because Chidi installed it on every staff computer. A customer's phone has never heard of it, so it would show a warning, which is why internal CAs are only for internal sites.

%% question q-pk-browser | choice
A customer opens a page whose certificate is signed by "TundeMart Internal CA". Why does their phone show a warning?
%% choice
Internal CAs use weaker keys
%% choice correct
That CA is not in the phone's trust store, so the chain does not end at a root it trusts
%% choice
The certificate has expired
%% choice
Phones cannot read certificates from Nigeria
%% explain
Trust comes from the chain ending at a root in the device's trust store. Staff computers have the internal CA installed; customers' phones do not, so the chain leads nowhere they trust.
%% end

## Keys that log people in

The same idea secures logins to servers. With **SSH key login**, Chidi's laptop holds a private key and the server holds his public key; the server sends a random challenge and his laptop signs it. His private key never crosses the network, and a stolen password is useless. Look at who logged in to the shop server, and how:

```shell sim label="Shop web server" host="web01"
grep Accepted /var/log/auth.log
grep -i "Authentication" /etc/ssh/sshd_config
```

The login method is the seventh word of each line, so Python can flag password logins across thousands of lines:

```python run
lines = [
    "Mar 12 08:58:01 web01 sshd[1201]: Accepted publickey for chidi from 10.10.0.7 port 51122 ssh2",
    "Mar 12 09:05:44 web01 sshd[1290]: Accepted password for emeka from 198.51.100.77 port 52211 ssh2",
    "Mar 12 09:10:11 web01 sshd[1301]: Accepted publickey for analyst from 10.10.0.5 port 50010 ssh2",
]
for line in lines:
    words = line.split()
    method, user, address = words[6], words[8], words[10]
    flag = "  <- password login" if method == "password" else ""
    print(f"{user:<8} {method:<10} {address}{flag}")
```

Chidi and the analyst account used `publickey`. Emeka used a `password`, from `198.51.100.77`, an outside address, weeks after his account should have been closed. Anyone who learned that password could log in from anywhere in the world, and the server still accepts passwords for every account (`PasswordAuthentication yes`). Turning that off is part of the hardening work in Module 13.

%% question q-pk-share | multi
Which of these can Amara safely publish on the TundeMart website?
%% choice correct
The shop's TLS certificate
%% choice correct
The public key from her SSH key pair
%% choice
The private key that signs the tablet app
%% choice
The HMAC key that signs the shop's cookies
%% explain
Certificates and public keys are designed to be shared: they only let people lock messages for you and check your signatures. A private key or a shared HMAC key lets whoever holds it sign as you, so both must stay secret.
%% end

%% blueteam Look after key pairs
Prefer key logins to passwords, protect private keys with a passphrase, and remove the public keys of people who leave. Keep a list of which keys and certificates exist, who owns them and when they expire.
%% end

## Your turn

%% exercise ex-pk-lock | Lock a number
Using the toy public key `e = 17`, `n = 3233`, lock the message `65` and print the result.

```output
2790
```
%% starter
n, e = 3233, 17
message = 65
# Lock the message with the public key and print it
%% solution
n, e = 3233, 17
message = 65
print(pow(message, e, n))
%% tests
expect_output("2790")
check(calls("pow"), "locks the number with pow()")
%% hint
Locking raises the message to the power `e` and keeps the remainder after dividing by `n`.
%% hint
`pow(message, e, n)` does both in one step.
%% end

%% exercise ex-pk-verify | Check a signature
Write a function `verify_toy(text, signature, e, n)` that returns `True` if `signature` is a valid toy signature of `text` for the public key `(e, n)`. As in the lesson, the toy fingerprint of a text is its SHA-256 fingerprint read as a whole number, with the remainder after dividing by `n`.
%% starter
import hashlib

def verify_toy(text, signature, e, n):
    # Undo the signature with the public key and compare fingerprints
    pass
%% solution
import hashlib

def verify_toy(text, signature, e, n):
    fingerprint = int(hashlib.sha256(text.encode()).hexdigest(), 16) % n
    return pow(signature, e, n) == fingerprint
%% tests
expect(verify_toy("Release 2.4.1 is genuine", 19, 17, 3233), True, "the vendor's signature")
expect(verify_toy("Release 2.4.1 is genuine!", 19, 17, 3233), False, "a changed message")
expect(verify_toy("Release 2.4.1 is genuine", 20, 17, 3233), False, "a wrong signature")
%% hint
The toy fingerprint is `int(hashlib.sha256(text.encode()).hexdigest(), 16) % n`.
%% hint
Undo the signature with `pow(signature, e, n)` and compare it with the fingerprint.
%% end

%% exercise ex-pk-chain | Challenge: walk a certificate chain
Write a function `chain_ok(name, certs, trusted, today)` that decides whether a website's certificate chain can be trusted. `certs` is a list of dictionaries, starting with the website's own certificate, each with the keys `"subject"`, `"issuer"`, `"not_before"` and `"not_after"`. Dates are written `"YYYY-MM-DD"`, so they compare correctly as text. `trusted` is a set of trusted root names.

Return `True` only if all of these hold:

- the first certificate's subject is `name`
- each certificate's issuer is the subject of the next one
- the last certificate's issuer is in `trusted`
- `today` is within every certificate's dates (both ends included)
%% starter
def chain_ok(name, certs, trusted, today):
    # Check the name, each link, the root and the dates
    pass
%% solution
def chain_ok(name, certs, trusted, today):
    if certs[0]["subject"] != name:
        return False
    for i in range(len(certs) - 1):
        if certs[i]["issuer"] != certs[i + 1]["subject"]:
            return False
    if certs[-1]["issuer"] not in trusted:
        return False
    for cert in certs:
        if not cert["not_before"] <= today <= cert["not_after"]:
            return False
    return True
%% tests
leaf = {"subject": "tundemart.example", "issuer": "R11", "not_before": "2026-02-01", "not_after": "2026-05-02"}
mid = {"subject": "R11", "issuer": "ISRG Root X1", "not_before": "2024-03-13", "not_after": "2027-03-12"}
roots = {"ISRG Root X1"}
expect(chain_ok("tundemart.example", [leaf, mid], roots, "2026-03-12"), True, "the public website today")
expect(chain_ok("shop.example", [leaf, mid], roots, "2026-03-12"), False, "the wrong name")
expect(chain_ok("tundemart.example", [leaf, mid], roots, "2026-05-03"), False, "the day after it expires")
expect(chain_ok("tundemart.example", [leaf, mid], roots, "2026-05-02"), True, "the last valid day")
expect(chain_ok("tundemart.example", [leaf, mid], {"DigiCert Global Root G2"}, "2026-03-12"), False, "an untrusted root")
broken = dict(mid, subject="R10")
expect(chain_ok("tundemart.example", [leaf, broken], roots, "2026-03-12"), False, "a broken link")
ca = {"subject": "TundeMart Internal CA", "issuer": "TundeMart Internal CA", "not_before": "2024-01-10", "not_after": "2034-01-09"}
staging = {"subject": "staging.tundemart.internal", "issuer": "TundeMart Internal CA", "not_before": "2026-01-15", "not_after": "2027-01-15"}
expect(chain_ok("staging.tundemart.internal", [staging, ca], {"TundeMart Internal CA"}, "2026-03-12"), True, "a staff computer trusting the internal CA")
expect(chain_ok("tundemart.example", [leaf], roots, "2026-03-12"), False, "a chain missing its middle certificate")
%% hint
Check the first subject, then loop with `for i in range(len(certs) - 1)` comparing `certs[i]["issuer"]` with `certs[i + 1]["subject"]`.
%% hint
`certs[-1]["issuer"] not in trusted` catches a chain that ends somewhere untrusted.
%% hint
Python can check a range in one expression: `cert["not_before"] <= today <= cert["not_after"]`.
%% end

## What you learned

- **Public-key cryptography** uses a key pair: the **public key** is shared freely, the **private key** never leaves its owner. Anyone can lock for the owner; only the owner can unlock.
- **RSA** rests on how hard it is to split a product of two huge primes; `pow(m, e, n)` locks and `pow(c, d, n)` unlocks in the toy version.
- A **digital signature** is a fingerprint transformed with a private key: anyone can check it with the public key, and it proves both integrity and who signed.
- A **certificate** ties a name to a public key and is signed by a **certificate authority**; trust flows down a **chain** from a root in your **trust store**. `openssl s_client` shows the chain, issuers and expiry dates.
- Internal CAs are fine for staff systems and cause warnings for everyone else.
- **SSH keys** beat passwords: Emeka's password login from an outside address would have failed if the server accepted keys only.
