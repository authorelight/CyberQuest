---
title: "Cryptography Basics: module quiz"
pass: 70
---
Twelve questions on the whole module: fingerprints, encoding and encryption, HMAC, key pairs and certificates, TLS and the common mistakes. Several show a short program; work out what each line does before you answer.

%% question q1 | choice
Chidi's backup settings contain `BACKUP_PASS=bWFuZ29lcy0yMDI0`. How well is that password protected?
%% choice
Well: it has been encrypted with AES
%% choice
Well: it is a SHA-256 fingerprint, which cannot be reversed
%% choice correct
Not at all: it is Base64, which anyone can decode without a key
%% choice
Partly: it can only be read with the backup key
%% explain
Base64 is an encoding, a public recipe for writing bytes as letters, with no key. `echo bWFuZ29lcy0yMDI0 | base64 -d` prints `mangoes-2024`. Encryption needs a key to reverse; hashing cannot be reversed at all.
%% end

%% question q2 | predict
What does this program print?

```python
import hashlib
a = hashlib.sha256(b"TundeMart").hexdigest()
b = hashlib.sha256(b"TundeMart").hexdigest()
c = hashlib.md5(b"TundeMart").hexdigest()
print(a == b, len(a), len(c))
```
%% answer
True 64 32
%% explain
The same input always gives the same fingerprint, so `a == b` is `True`. A SHA-256 fingerprint is 64 hexadecimal characters and an MD5 fingerprint 32, whatever the input. The length is often the quickest way to tell which hash was used.
%% end

%% question q3 | multi
Select every statement that is true of a SHA-256 fingerprint.
%% choice correct
Changing a single byte of the input changes the whole fingerprint
%% choice correct
It is 64 hexadecimal characters long, whether the input is one word or a whole film
%% choice
With the right key, it can be turned back into the original data
%% choice
It proves who created the file
%% explain
The avalanche effect and the fixed size are what make fingerprints useful. Hashes have no key and cannot be reversed, and a fingerprint proves only that two pieces of data are identical: an attacker who controls where it is published can publish a fingerprint of their own file.
%% end

%% question q4 | fill
Fill in the blank so the program prints the first eight characters of the HMAC-SHA256 tag from the lesson, `e507948a`.

```python
import hmac, hashlib
tag = hmac.new(b"kitchen-key", b"user=amara;role=staff", hashlib.___).hexdigest()
print(tag[:8])
```
%% answer
sha256
%% expected
e507948a
%% explain
`hmac.new()` takes the key, the message and the hash function to build on. With `hashlib.sha256` it produces HMAC-SHA256, the same value `openssl dgst -sha256 -hmac` prints.
%% end

%% question q5 | choice
A payment company sends the shop's server a message: "order 4471 is paid". Why must the shop check the message's HMAC tag before shipping the groceries?
%% choice
The tag makes the message arrive faster
%% choice correct
Without it, anyone who finds the shop's address could send a fake "paid" message
%% choice
The tag hides the order number from the payment company
%% choice
Servers cannot read messages that have no tag
%% explain
Only the payment company and the shop hold the shared key, so only they can produce a valid tag. Checking it proves the message is genuine and unchanged; skipping the check means free groceries for anyone who can send a web request.
%% end

%% question q6 | order
Put the lines in order so the program checks a signed cookie safely and prints `VALID user=amara;role=staff`. One line does not belong.
%% lines
import hmac, hashlib
data, tag = "user=amara;role=staff.e507948a9279706615758c2e09d6741f662411fcc4da70f890332affec8b49ee".rsplit(".", 1)
expected = hmac.new(b"kitchen-key", data.encode(), hashlib.sha256).hexdigest()
if hmac.compare_digest(tag, expected):
    print("VALID", data)
%% distractors
if tag == expected:
%% expected
VALID user=amara;role=staff
%% explain
Split at the last dot, recompute the tag from the data with the secret key, then compare. `tag == expected` would print the same thing here, but an ordinary comparison stops at the first wrong character, and that timing difference can leak the right tag one character at a time. `hmac.compare_digest()` always takes the same time.
%% end

%% question q7 | multi
Select everything that must be kept secret.
%% choice correct
The private key the vendor uses to sign the tablet app
%% choice correct
The HMAC key the shop uses to sign its cookies
%% choice
The shop's TLS certificate
%% choice
The vendor's public key
%% choice correct
The AES key that encrypts the nightly backups
%% explain
Private keys and shared symmetric keys (HMAC and AES) let whoever holds them sign or decrypt, so they must stay secret. Certificates and public keys are designed to be handed to everyone: they only let people check signatures and lock messages for the owner.
%% end

%% question q8 | predict
What does this program print?

```python
n, e, d = 3233, 17, 2753
locked = pow(1000, e, n)
print(pow(locked, d, n), pow(locked, e, n) == 1000)
```
%% answer
1000 False
%% explain
Only the private key `d` undoes the public key `e`, so unlocking gives back `1000`. Applying the public key a second time locks the number again instead of unlocking it, so the comparison is `False`.
%% end

%% question q9 | choice
The public website's certificate is signed by Let's Encrypt R11, and R11's certificate is signed by ISRG Root X1. Why does a customer's browser trust the website?
%% choice
Let's Encrypt contacts the browser to vouch for each website
%% choice correct
ISRG Root X1 is in the browser's trust store, and every signature in the chain checks out
%% choice
The website's own certificate states that it is trustworthy
%% choice
The padlock image is built into the website's page
%% explain
Trust flows down a chain: the browser already trusts the root, the root's signature vouches for R11, and R11's signature vouches for the website. If any signature, name or date fails, the browser shows a warning instead.
%% end

%% question q10 | fill
Fill in the blank so the program makes a reset token of 32 hexadecimal characters and prints `32`.

```python
import secrets
token = secrets.___(16)
print(len(token))
```
%% answer
token_hex
%% expected
32
%% explain
`secrets.token_hex(16)` makes 16 unpredictable bytes and writes each as two hexadecimal characters, giving 32. Tokens made with the `random` module can be predicted by anyone who guesses its seed.
%% end

%% question q11 | multi
A reviewer reads this code from the shop. Select every line that is a cryptography mistake.
%% choice correct
`token = str(random.randint(100000, 999999))`
%% choice correct
`digest = hashlib.md5(data).hexdigest()`
%% choice correct
`requests.get(url, verify=False)`
%% choice
`ok = hmac.compare_digest(tag, expected)`
%% explain
`random` is predictable, MD5 is broken for security, and `verify=False` accepts any certificate, including an attacker's. `hmac.compare_digest()` is the safe way to compare secrets, so that line is correct.
%% end

%% question q12 | predict
What does this program print?

```python
from datetime import date
left = (date(2026, 3, 28) - date(2026, 3, 12)).days
print(left, left < 30)
```
%% answer
16 True
%% explain
From 12 to 28 March is 16 days, the time left on the shop's certificate on the lab's date. Teams alert well before 30 days, so `left < 30` means it is time to renew.
%% end
