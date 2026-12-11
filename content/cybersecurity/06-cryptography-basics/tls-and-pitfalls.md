---
title: "TLS and Common Crypto Mistakes"
---
Customers sign in to the TundeMart shop and type in their phone numbers and delivery addresses; staff sign in to the staging site to test new features. Zainab's last question for the cryptography review is short: "Are those connections safe?"

Answering it takes everything in this module at once. **TLS** (Transport Layer Security), the protocol behind every `https://` address and padlock icon, combines fingerprints, symmetric encryption, tamper checks and certificates. In this lesson you will see how a TLS connection is set up, test which TLS versions TundeMart's servers accept, check when their certificates expire, and then go through the mistakes that break cryptography in real systems. Almost none of them involve clever mathematics; they are settings, shortcuts and habits.

## What happens behind the padlock

Before a single web page is sent, the browser and the server hold a short conversation called the **TLS handshake**. It takes a fraction of a second:

1. **Hello.** The browser lists the TLS versions and **cipher suites** (combinations of algorithms) it supports.
2. **Choice and certificate.** The server picks the newest version and strongest suite they both support, and sends its certificate chain.
3. **Checks.** The browser checks the chain, the name and the dates, as you did in the last lesson. Any failure gives a full-page warning.
4. **Key agreement.** Both sides agree on a fresh symmetric key for this connection only, without ever sending it.
5. **Encryption.** From then on, AES protects every byte, with a built-in tag, much like HMAC, that catches tampering.

Step 4 sounds impossible: how can two computers agree on a secret while someone listens to every word? The trick is called **Diffie-Hellman key exchange**:

```python run
import secrets

p, g = 4294967291, 5

browser_secret = secrets.randbelow(p)
server_secret = secrets.randbelow(p)

sent_by_browser = pow(g, browser_secret, p)
sent_by_server = pow(g, server_secret, p)
print("An eavesdropper sees:", p, g, sent_by_browser, sent_by_server)

browser_key = pow(sent_by_server, browser_secret, p)
server_key = pow(sent_by_browser, server_secret, p)
print("Same key on both sides:", browser_key == server_key)
```

`p` and `g` are public numbers everyone knows. `secrets.randbelow(p)` picks an unpredictable number below `p`, which each side keeps to itself. Each side sends `g` raised to its secret, then combines the number it receives with its own secret, and both arrive at the same key. An eavesdropper sees all four public numbers, but finding either secret from them is infeasible at real sizes. Modern TLS uses a faster version built on elliptic curves, called **X25519**.

Because every connection gets a fresh key that is thrown away afterwards, someone who steals the server's private key next year still cannot unlock traffic they recorded today. That property is called **forward secrecy**.

## Reading a TLS connection

Ask the staging server for a short summary of its connection:

```shell sim label="Analyst workstation"
openssl s_client -connect staging.tundemart.internal:443 -brief
```

- `Protocol version: TLSv1.3` is the newest version of TLS.
- `Ciphersuite: TLS_AES_256_GCM_SHA384` means AES with a 256-bit key in **GCM** mode, which encrypts and detects tampering together, with SHA-384 used inside the handshake.
- `Verification: OK` means the certificate chain checked out.
- `Server Temp Key: X25519` is the key agreement from step 4.

Summaries like this suit code well, because every line is `name: value`. Here are the staging and shop servers side by side:

```python run
def parse_brief(text):
    info = {}
    for line in text.splitlines():
        if ": " in line:
            name, value = line.split(": ", 1)
            info[name] = value
    return info

staging = parse_brief("Protocol version: TLSv1.3\nCiphersuite: TLS_AES_256_GCM_SHA384\nVerification: OK")
shop = parse_brief("Protocol version: TLSv1.2\nCiphersuite: ECDHE-RSA-AES256-GCM-SHA384\nVerification: OK")

for server, info in [("staging", staging), ("shop", shop)]:
    print(f"{server:<8} {info['Protocol version']:<8} {info['Ciphersuite']}")
```

`split(": ", 1)` splits at the first `": "` only, so a value containing a colon stays whole.

%% question q-tls-padlock | choice
The phishing site from Chidi's text message shows a valid padlock in the browser. What does the padlock prove?
%% choice
The site belongs to TundeMart
%% choice
A certificate authority checked that the site is honest
%% choice correct
The connection is encrypted, to whoever controls that site's name
%% choice
The site is safe for typing in passwords
%% explain
A certificate authority only checks that the requester controls the name, so phishing sites get certificates in minutes, for free. The padlock means nobody in between can read or change the traffic. It says nothing about who is on the other end, which is why the name itself matters most.
%% end

## Old versions are a finding

TLS has been revised many times, and each new version removed weaknesses found in the last:

| Version | Released | Status today |
| --- | --- | --- |
| SSL 2.0 and 3.0 | 1995, 1996 | broken, switched off everywhere |
| TLS 1.0 | 1999 | retired in 2021: weak hashes and known attacks |
| TLS 1.1 | 2006 | retired in 2021 |
| TLS 1.2 | 2008 | safe when configured well |
| TLS 1.3 | 2018 | best: faster, and removes the old algorithms entirely |

The card payment industry's security standard, **PCI DSS**, has banned TLS 1.0 for card data since 2018. Test which versions the shop accepts, one at a time:

```shell sim label="Analyst workstation"
openssl s_client -connect shop.tundemart.internal:443 -tls1 -brief
openssl s_client -connect shop.tundemart.internal:443 -tls1 -cipher "DEFAULT:@SECLEVEL=0" -brief
openssl s_client -connect shop.tundemart.internal:443 -tls1_3 -brief
```

The first test fails on **your** side: modern OpenSSL refuses TLS 1.0 itself. `-cipher "DEFAULT:@SECLEVEL=0"` lowers your workstation's security level for that one test, and then the shop happily connects with TLS 1.0, using `MD5-SHA1`, the broken hashes from the first lesson. The third test shows that the shop does not offer TLS 1.3 at all. Now try staging:

```shell sim label="Analyst workstation"
openssl s_client -connect staging.tundemart.internal:443 -tls1 -cipher "DEFAULT:@SECLEVEL=0" -brief
```

Staging refuses with `alert protocol version`, which is exactly the answer you want. Record what each server accepted, and let Python sort the results:

```python run
RETIRED = {"SSLv2", "SSLv3", "TLSv1", "TLSv1.1"}
accepted = {
    "shop.tundemart.internal": ["TLSv1", "TLSv1.1", "TLSv1.2"],
    "staging.tundemart.internal": ["TLSv1.2", "TLSv1.3"],
}

for server, versions in accepted.items():
    old = [v for v in versions if v in RETIRED]
    print(f"{server:<28} retired: {', '.join(old) or 'none':<14} TLS 1.3: {'TLSv1.3' in versions}")
```

`', '.join(old)` joins the list with commas, and `or 'none'` supplies a word when the list is empty. A modern browser would still pick TLS 1.2 with the shop, so why does it matter? Old phones, old payment terminals and attackers' tools can all use the weak versions, and attacks on TLS have repeatedly worked by forcing a **downgrade** to an older version. The cause is one line on the shop server:

```shell sim label="Shop web server" host="web01"
grep ssl_ /etc/nginx/sites-enabled/shop
```

`ssl_protocols TLSv1 TLSv1.1 TLSv1.2;` should become `ssl_protocols TLSv1.2 TLSv1.3;`. That goes in the report as a medium finding, with the exact line to change.

%% redteam Downgrade and wait
Attackers who sit between a victim and a server, on public Wi-Fi for instance, try to push the connection onto the oldest version the server accepts, then use that version's known weaknesses. A server that only speaks TLS 1.2 and 1.3 leaves nothing to downgrade to.
%% end

## Certificates expire

The `ssl_certificate` line above points to the shop's certificate file. Ask the shop for its full certificate details and read the `v:` dates:

```shell sim label="Analyst workstation"
openssl s_client -connect shop.tundemart.internal:443
```

`NotAfter: Mar 28 23:59:59 2026 GMT`. The lab's date is 12 March 2026, so the shop's certificate has 16 days left. On 29 March every visitor would get a full-page warning, and the shop would be offline in all but name. Expired certificates have caused outages at the biggest companies: in December 2018 one expired certificate inside network equipment cut mobile data for tens of millions of people in the UK and Japan for most of a day.

```python run
from datetime import date

certificates = {
    "shop.tundemart.internal": date(2026, 3, 28),
    "staging.tundemart.internal": date(2027, 1, 15),
    "tundemart.example": date(2026, 5, 2),
}
today = date(2026, 3, 12)

for name, expires in certificates.items():
    left = (expires - today).days
    warning = "  <- renew now" if left < 30 else ""
    print(f"{name:<28} {left:>4} days{warning}")
```

Subtracting two dates gives a gap, and `.days` turns it into a number of days. Teams run checks like this every day and get an alert at 30 days. Even better, the public website uses Let's Encrypt, which renews its certificates automatically.

## Mistakes that break cryptography

Strong algorithms are rarely what fails. These mistakes are what security reviewers find again and again.

**Predictable "random" numbers.** Python's `random` module is built for games and simulations. Its numbers all follow from a starting value called the **seed**, and anyone who knows or guesses the seed can predict every number:

```python run
import random
import secrets

def token_from(seed):
    random.seed(seed)
    return "".join(random.choice("0123456789abcdef") for _ in range(16))

server_start = 1773302400
print("Server's reset token:   ", token_from(server_start))
print("Attacker's guess:       ", token_from(server_start))
print("With secrets instead:   ", secrets.token_hex(8))
```

`1773302400` is 09:00 Lagos time on 12 March, counted in seconds as computers do: an attacker who knows roughly when the server started needs only a few thousand guesses. Every reset token, session ID, key or password made by a program must come from `secrets` (or `openssl rand`), which uses the operating system's unpredictable source.

%% question q-tls-seed | predict
What does this program print?

```python
import random
random.seed(7)
a = random.randint(1, 1000000)
random.seed(7)
b = random.randint(1, 1000000)
print(a == b)
```
%% answer
True
%% explain
The same seed always produces the same sequence of numbers, so both calls give the same result. That is useful for repeatable simulations, and a disaster for tokens and keys.
%% end

**Keys where anyone can read them.** The database password sat in a `.env` file the website served to anyone. Compare it with how the shop's TLS private key is kept:

```shell sim label="Shop web server" host="web01"
ls -l /etc/ssl
ls /etc/ssl/private
```

The `private` folder belongs to `root` and the `ssl-cert` group, and your account cannot even list it. That is what a key's home should look like: readable only by the program that needs it.

**Old algorithms.** MD5, SHA-1, DES, RC4, TLS 1.0 and 1.1, and RSA keys of 1024 bits are all retired. Passwords need special slow hashes, which you will meet in Module 11.

**Home-made cryptography.** XOR with a reused key, Base64 called "encryption", or a clever scheme invented in-house: each fails in ways the inventor never imagined.

**Switching off the checks.** When a certificate is not trusted, the tempting fix is to turn checking off: `curl -k`, clicking through the browser warning, or this in Python:

```python
requests.get("https://staging.tundemart.internal/api", verify=False)
```

That accepts **any** certificate, including an attacker's, which turns TLS back into a sealed envelope that anyone may swap. The right fix for an internal CA is to trust that CA's certificate, for example `verify="/etc/ssl/certs/tundemart-ca.pem"`.

**Comparing secrets with `==`.** Use `hmac.compare_digest()`, as you saw in the second lesson.

A reviewer reading code looks for these patterns first. A few lines of Python can do the first pass:

```python run
RISKY = {
    "hashlib.md5": "MD5 is broken",
    "hashlib.sha1": "SHA-1 is broken",
    "random.": "random is predictable: use secrets",
    "verify=False": "certificate checks switched off",
}

code = """import hashlib, random, requests
token = str(random.randint(100000, 999999))
digest = hashlib.md5(password.encode()).hexdigest()
requests.post("https://pay.example/api", data=order, verify=False)"""

for number, line in enumerate(code.splitlines(), start=1):
    for pattern, reason in RISKY.items():
        if pattern in line:
            print(f"line {number}: {reason}")
```

`enumerate(..., start=1)` numbers the lines as the loop goes. Three of four lines have a cryptography mistake.

%% blueteam A short crypto checklist
Only TLS 1.2 and 1.3; certificates monitored and renewed automatically; every secret from `secrets` or `openssl rand`; keys outside the web root and out of Git; no `verify=False`; and only well-known libraries.
%% end

## Your turn

%% exercise ex-tls-token | Make a reset token
Print a password-reset token made of 32 random hexadecimal characters, using the `secrets` module.
%% starter
import secrets

# Print a token of 32 hexadecimal characters
%% solution
import secrets

print(secrets.token_hex(16))
%% tests
token = output().strip()
check(len(token) == 32, "the token has 32 characters")
check(all(c in "0123456789abcdef" for c in token), "the token is hexadecimal")
check(calls("token_hex"), "uses secrets.token_hex()")
%% hint
`secrets.token_hex(n)` makes `n` random bytes and writes each as two hexadecimal characters.
%% hint
32 characters need 16 bytes: `secrets.token_hex(16)`.
%% end

%% exercise ex-tls-days | Days until expiry
Write a function `days_left(not_after, today)` that takes two dates written `"YYYY-MM-DD"` and returns the number of days from `today` until the certificate expires. Expired certificates give a negative number.

For example, `days_left("2026-03-28", "2026-03-12")` returns `16`.
%% starter
from datetime import date

def days_left(not_after, today):
    # Turn both texts into dates, then subtract
    pass
%% solution
from datetime import date

def days_left(not_after, today):
    return (date.fromisoformat(not_after) - date.fromisoformat(today)).days
%% tests
expect(days_left("2026-03-28", "2026-03-12"), 16, "the shop's certificate")
expect(days_left("2027-01-15", "2026-03-12"), 309, "the staging certificate")
expect(days_left("2026-03-12", "2026-03-12"), 0, "the last day")
expect(days_left("2026-03-28", "2026-04-01"), -4, "already expired")
%% hint
`date.fromisoformat("2026-03-28")` turns the text into a date.
%% hint
Subtract today from the expiry date and take `.days` of the result.
%% end

%% exercise ex-tls-config | Challenge: review a TLS configuration
Write a function `tls_findings(config)` that reviews the text of an nginx site configuration and returns a list of findings:

- If no line starts with `listen` and contains `443`, the site has no HTTPS: return `["NO HTTPS"]`.
- If HTTPS is on but there is no `ssl_protocols` line, return `["NO ssl_protocols"]`, because the versions then depend on defaults.
- Otherwise, add `"OLD PROTOCOL <version>"` for each of `SSLv2`, `SSLv3`, `TLSv1` and `TLSv1.1` listed on the `ssl_protocols` line, in the order listed, then `"NO TLSv1.3"` if `TLSv1.3` is not listed.

Lines may start with spaces, and the `ssl_protocols` line ends with `;`.
%% starter
def tls_findings(config):
    # Look for the listen 443 line, then read the ssl_protocols line
    pass
%% solution
def tls_findings(config):
    lines = [line.strip() for line in config.splitlines()]
    if not any(line.startswith("listen") and "443" in line for line in lines):
        return ["NO HTTPS"]
    for line in lines:
        if line.startswith("ssl_protocols"):
            versions = line.rstrip(";").split()[1:]
            findings = []
            for version in versions:
                if version in ("SSLv2", "SSLv3", "TLSv1", "TLSv1.1"):
                    findings.append("OLD PROTOCOL " + version)
            if "TLSv1.3" not in versions:
                findings.append("NO TLSv1.3")
            return findings
    return ["NO ssl_protocols"]
%% tests
shop = "server {\n    listen 80;\n    listen 443 ssl;\n    ssl_certificate /etc/ssl/certs/shop.crt;\n    ssl_protocols TLSv1 TLSv1.1 TLSv1.2;\n}\n"
expect(tls_findings(shop), ["OLD PROTOCOL TLSv1", "OLD PROTOCOL TLSv1.1", "NO TLSv1.3"], "the shop's configuration")
expect(tls_findings(shop.replace("TLSv1 TLSv1.1 TLSv1.2", "TLSv1.2 TLSv1.3")), [], "the fixed configuration")
expect(tls_findings("server {\n    listen 80;\n    root /var/www/html;\n}\n"), ["NO HTTPS"], "plain HTTP only")
expect(tls_findings("server {\n    listen 443 ssl;\n}\n"), ["NO ssl_protocols"], "versions left to defaults")
expect(tls_findings("server {\n  listen 443 ssl;\n  ssl_protocols SSLv3 TLSv1.2 TLSv1.3;\n}\n"), ["OLD PROTOCOL SSLv3"], "an ancient version")
%% hint
Strip each line first: `[line.strip() for line in config.splitlines()]`. Then check whether any line starts with `listen` and contains `443`.
%% hint
On the `ssl_protocols` line, `line.rstrip(";").split()[1:]` gives the list of versions without the setting's name.
%% hint
Return `["NO ssl_protocols"]` only after the loop has looked at every line without finding one.
%% end

## What you learned

- **TLS** protects every HTTPS connection: a handshake checks the certificate, **key exchange** agrees on a fresh key without sending it, and AES with tamper detection protects the data. Fresh keys give **forward secrecy**.
- The padlock proves the connection is encrypted, not that the site is honest: phishing sites have valid certificates too.
- `openssl s_client -tls1`, `-tls1_1` and `-tls1_3` test which versions a server accepts. The shop accepts TLS 1.0 and 1.1 and lacks 1.3, because of one `ssl_protocols` line; staging is configured well.
- Certificates expire: the shop's has 16 days left. Monitor expiry dates and renew automatically.
- Most cryptography fails through mistakes: `random` instead of `secrets`, keys in readable files, old algorithms, home-made schemes, `verify=False` and comparing secrets with `==`.
