---
title: "Keys and Secrets: Encryption and HMAC"
---
Amara found a line in Chidi's backup settings: `BACKUP_PASS=bWFuZ29lcy0yMDI0`. "It's encrypted, so it's safe," Chidi said. Ten seconds later Amara read it out loud: `mangoes-2024`.

It was never encrypted. It was **encoded**, which is a completely different thing, and mixing the two up is one of the most common mistakes in security. In this lesson you will sort out **encoding**, **encryption** and **hashing**, see how encryption with a shared key works (and how it fails), learn why the real problem is always where the **key** lives, and use **HMAC**, a fingerprint that only the holder of a secret key can make, to fix the forgeable cookie from Module 4.

## Encoding, encryption and hashing

Three ideas that look alike, because all three turn readable data into gibberish:

| | Needs a key? | Can it be reversed? | What it is for |
| --- | --- | --- | --- |
| **Encoding** (Base64) | no | yes, by anyone | carrying data safely through systems that expect plain letters |
| **Encryption** (AES) | yes | yes, but only with the key | keeping data secret |
| **Hashing** (SHA-256) | no | no | fingerprints: proving data is unchanged |

**Base64** writes any bytes using 64 safe characters (letters, digits, `+` and `/`). It exists so that images and other binary data can travel through email and web forms. It hides nothing:

```shell sim label="Analyst workstation"
echo -n "mangoes-2024" | base64
echo bWFuZ29lcy0yMDI0 | base64 -d
```

```python run
import base64

encoded = base64.b64encode(b"mangoes-2024").decode()
print("Encoded:", encoded)
print("Decoded:", base64.b64decode(encoded).decode())
```

Anyone can reverse Base64 without any key. A password written in Base64 is a password written in plain sight.

%% question q-enc-kind | choice
Which of these can **anyone** turn back into the original, without any key?
%% choice correct
Base64-encoded text
%% choice
AES-encrypted text
%% choice
A SHA-256 fingerprint
%% explain
Encoding is a public recipe: anyone can reverse it. Encryption can only be reversed with the key, and a hash cannot be reversed at all.
%% end

## Encryption with one shared key

**Encryption** scrambles data with a **key**, so that only someone with the key can unscramble (**decrypt**) it. When the same key locks and unlocks, it is called **symmetric** encryption: think of a safe with one combination, known to everyone who may open it. The standard symmetric cipher today is **AES** (Advanced Encryption Standard), with keys of 128 or 256 bits. It protects your phone's storage, Wi-Fi traffic and every HTTPS page.

AES is too intricate to write by hand, but the core idea fits in a few lines. The oldest unbreakable cipher, the **one-time pad**, combines each byte of the message with a byte of a random key using **XOR** (`^` in Python), an operation that flips bits where the key has a 1. Doing the same XOR again flips them back:

```python run
import secrets

message = "Pay Amara 4200 naira".encode()
key = secrets.token_bytes(len(message))

locked = bytes(m ^ k for m, k in zip(message, key))
print("Encrypted:", locked.hex())

unlocked = bytes(c ^ k for c, k in zip(locked, key))
print("Decrypted:", unlocked.decode())
```

`secrets.token_bytes(n)` gives `n` truly unpredictable bytes. `zip()` pairs each message byte with a key byte, and `bytes(...)` collects the results. Run it twice: the encrypted bytes change every time because the key does, but the decrypted message is always the same.

%% question q-enc-xor | predict
What does this program print?

```python
print(5 ^ 3, 6 ^ 3 ^ 3)
```
%% answer
6 6
%% explain
In binary, `5` is `101` and `3` is `011`; XOR keeps a 1 where they differ, giving `110`, which is 6. XOR with the same key twice cancels out, so `6 ^ 3 ^ 3` is 6 again. That is exactly how the one-time pad decrypts.
%% end

The one-time pad has a strict rule in its name: use each key **once**. Watch what happens when two delivery addresses are encrypted with the same key:

```python run
import secrets

key = secrets.token_bytes(64)
first = b"Deliver to: 14 Allen Avenue, Ikeja"
second = b"Deliver to: 7 Bode Thomas Street"

c1 = bytes(a ^ b for a, b in zip(first, key))
c2 = bytes(a ^ b for a, b in zip(second, key))

leak = bytes(a ^ b for a, b in zip(c1, c2))
print(bytes(a ^ b for a, b in zip(leak, first)))
```

XOR-ing the two encrypted messages cancels the key completely. An attacker who knows or guesses the first address now reads the second, without ever seeing the key. Real systems avoid this by never reusing the same key and **nonce** (a "number used once") together, and by using AES through well-tested libraries.

%% redteam Reused keys leak everything
WEP, the first Wi-Fi security standard, was broken largely because it reused key material, and attackers could read networks within minutes. Home-made ciphers fail the same way, which is why "we invented our own encryption" is a finding in every review.
%% end

## Where the key lives

AES has never been broken in practice. What gets broken is the place the key is kept. A safe is useless if the combination is taped to the door, and TundeMart's database password sat in a file the web server handed to anyone who asked. Prove that without reading the secret, by asking for the headers only:

```shell sim label="Analyst workstation"
curl -I http://shop.tundemart.internal/.env
```

`200 OK` and 88 bytes: the file is downloadable, and the web log showed `203.0.113.45` downloading it at 09:03. Your rules of engagement say to stop at passwords, so you record the exposure without opening the file. The rules for keys and passwords are few and strict:

- Make keys **random**, from a secure source: `openssl rand` or Python's `secrets`, never a word or a date.
- Keep them **out of** code, Git, documents, chat and anything a web server can serve.
- Use **different** keys for different jobs, so one leak does not open everything.
- **Rotate** (replace) a key as soon as it may have been seen. TundeMart's database password must change today.

```shell sim label="Analyst workstation"
openssl rand -hex 32
```

```python run
import secrets

key = secrets.token_hex(32)
print(key, len(key), "hex characters =", len(key) * 4, "bits")
```

32 random bytes are 64 hexadecimal characters, which is 256 bits: the size of an AES-256 key. Every run gives a new one.

## HMAC: a fingerprint only the key holder can make

Remember the Base64 cookie from Module 4: anyone could change `role=staff` to `role=admin`, and a site that trusted it would believe Amara was an administrator. Adding a plain SHA-256 fingerprint would not help, because the attacker would change the data and recompute the fingerprint. What is needed is a fingerprint that **only the server** can make.

**HMAC** (hash-based message authentication code) mixes a secret key into the hash. Without the key, nobody can produce the right value, which proves two things at once: the data is unchanged (**integrity**), and it came from someone holding the key (**authenticity**).

```python run
import hmac
import hashlib

key = b"kitchen-key"
data = "user=amara;role=staff"

tag = hmac.new(key, data.encode(), hashlib.sha256).hexdigest()
print("Tag:", tag)
print("Cookie:", data + "." + tag)
```

`hmac.new(key, message, hashlib.sha256)` takes the key and the message as bytes and the hash to use. The lab's `openssl` computes the same value; compare the two:

```shell sim label="Analyst workstation"
echo -n "user=amara;role=staff" | openssl dgst -sha256 -hmac "kitchen-key"
```

The server checks a cookie by recomputing the tag from the data and comparing:

```python run
import hmac
import hashlib

KEY = b"kitchen-key"

def read_cookie(cookie):
    data, tag = cookie.rsplit(".", 1)
    expected = hmac.new(KEY, data.encode(), hashlib.sha256).hexdigest()
    return data if hmac.compare_digest(tag, expected) else None

real = "user=amara;role=staff.e507948a9279706615758c2e09d6741f662411fcc4da70f890332affec8b49ee"
forged = "user=amara;role=admin.e507948a9279706615758c2e09d6741f662411fcc4da70f890332affec8b49ee"
print(read_cookie(real))
print(read_cookie(forged))
```

The forged cookie keeps the old tag, which no longer matches the changed data, so the server rejects it. The same idea protects **webhooks**: when a payment company tells the shop "order 4471 is paid", it signs the message with HMAC, and the shop must check the tag before shipping anything. Otherwise anyone could send "paid" for free groceries.

%% question q-enc-hmac | choice
Why does a signed cookie use HMAC rather than a plain SHA-256 fingerprint of the data?
%% choice
HMAC values are shorter
%% choice correct
An attacker can recompute a plain fingerprint for forged data, but cannot make an HMAC without the secret key
%% choice
SHA-256 cannot handle text with semicolons
%% explain
A plain hash proves the data is unchanged only if the attacker could not touch the hash too. HMAC needs the secret key, which only the server holds, so a forged cookie cannot carry a valid tag.
%% end

## Comparing secrets safely

Notice `hmac.compare_digest()` above instead of `==`. An ordinary comparison stops at the first character that differs, so a wrong guess fails slightly faster than a guess that is right at the start. That tiny difference in time can leak information:

```python run
def naive_equal(a, b):
    steps = 0
    for x, y in zip(a, b):
        steps += 1
        if x != y:
            return False, steps
    return len(a) == len(b), steps

secret = "e507948a"
for guess in ["00000000", "e0000000", "e5000000", "e5070000"]:
    print(guess, naive_equal(guess, secret))
```

Each correct character makes the comparison take one step longer. An attacker who can measure the time can learn a secret tag one character at a time, like a safe that clicks when one number of the combination is right. `hmac.compare_digest()` always takes the same time, whatever the inputs.

%% blueteam Boring, well-tested tools
Use your language's standard libraries for HMAC and comparisons, and a well-known library for encryption. Never invent a cipher, and never compare secrets with `==`.
%% end

## Your turn

%% exercise ex-enc-decode | Decode it
`cookie` holds a Base64 value from a website. Decode it and print the text inside.

```output
user=amara;role=staff
```
%% starter
import base64

cookie = "dXNlcj1hbWFyYTtyb2xlPXN0YWZm"
# Decode the cookie and print the text
%% solution
import base64

cookie = "dXNlcj1hbWFyYTtyb2xlPXN0YWZm"
print(base64.b64decode(cookie).decode())
%% tests
expect_output("user=amara;role=staff")
check(calls("b64decode"), "decodes with base64.b64decode()")
%% hint
`base64.b64decode(cookie)` gives bytes.
%% hint
Turn the bytes into text with `.decode()` before printing.
%% end

%% exercise ex-enc-sign | Sign a message
Write a function `sign(key, message)` that takes a secret key and a message, both as text, and returns the HMAC-SHA256 tag in hexadecimal.

For example, `sign("kitchen-key", "user=amara;role=staff")` returns `"e507948a9279706615758c2e09d6741f662411fcc4da70f890332affec8b49ee"`.
%% starter
import hmac
import hashlib

def sign(key, message):
    # Return the HMAC-SHA256 tag in hexadecimal
    pass
%% solution
import hmac
import hashlib

def sign(key, message):
    return hmac.new(key.encode(), message.encode(), hashlib.sha256).hexdigest()
%% tests
expect(sign("kitchen-key", "user=amara;role=staff"), "e507948a9279706615758c2e09d6741f662411fcc4da70f890332affec8b49ee", "the cookie from the lesson")
expect(sign("kitchen-key", "order=4471;status=paid"), "069de63167052e3eaa4c99d702decf3c77809a4568c0730822d183b6707e19b9", "a payment message")
expect(sign("wrong-key", "user=amara;role=staff"), "1a096e7cc782708741d176fd3d148aa2e0187a74e8bb93ddd05d5da45485a26a", "a different key gives a different tag")
%% hint
`hmac.new()` needs bytes for both the key and the message, so call `.encode()` on each.
%% hint
Pass `hashlib.sha256` as the third argument, then call `.hexdigest()`.
%% end

%% exercise ex-enc-cookie | Challenge: check a signed cookie
Write a function `read_cookie(key, cookie)` for cookies written as `data.tag`, where `tag` is the HMAC-SHA256 of `data` in hexadecimal. Return `data` if the tag is right, and `None` if it is wrong or the cookie has no `.` at all. The data itself may contain dots, so split at the **last** one, and compare with `hmac.compare_digest()`.
%% starter
import hmac
import hashlib

def read_cookie(key, cookie):
    # Split at the last ".", recompute the tag, compare safely
    pass
%% solution
import hmac
import hashlib

def read_cookie(key, cookie):
    if "." not in cookie:
        return None
    data, tag = cookie.rsplit(".", 1)
    expected = hmac.new(key.encode(), data.encode(), hashlib.sha256).hexdigest()
    return data if hmac.compare_digest(tag, expected) else None
%% tests
real = "user=amara;role=staff.e507948a9279706615758c2e09d6741f662411fcc4da70f890332affec8b49ee"
expect(read_cookie("kitchen-key", real), "user=amara;role=staff", "a genuine cookie")
expect(read_cookie("kitchen-key", real.replace("staff", "admin")), None, "a forged role")
expect(read_cookie("other-key", real), None, "signed with a different key")
expect(read_cookie("kitchen-key", "user=amara;role=staff"), None, "no tag at all")
import hmac as _h, hashlib as _hl
dotted = "site=shop.tundemart.internal"
expect(read_cookie("k", dotted + "." + _h.new(b"k", dotted.encode(), _hl.sha256).hexdigest()), dotted, "data with dots in it")
check("compare_digest" in source(), "compares tags with hmac.compare_digest()")
%% hint
Return `None` straight away when `"." not in cookie`.
%% hint
`cookie.rsplit(".", 1)` splits at the last dot only, so dots inside the data survive.
%% hint
Recompute the tag from the data with the key, then `return data if hmac.compare_digest(tag, expected) else None`.
%% end

## What you learned

- **Encoding** (Base64) is reversible by anyone, **encryption** needs a key to reverse, and **hashing** cannot be reversed. A Base64 password is not protected.
- **Symmetric** encryption uses one shared key to lock and unlock; **AES** is the standard. XOR with a random one-time key shows the idea, and reusing a key leaks messages.
- Strong cryptography fails through **keys**: make them random (`openssl rand`, `secrets`), keep them out of files the web serves, use one per job and rotate them after exposure.
- **HMAC** is a fingerprint mixed with a secret key: it proves data is unchanged **and** came from a key holder. Signed cookies and payment webhooks depend on it.
- Compare secrets with `hmac.compare_digest()`, never `==`, so timing leaks nothing.
