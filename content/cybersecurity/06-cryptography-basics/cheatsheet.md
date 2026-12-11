---
title: "Cryptography Basics: cheat sheet"
---
## Three different things

| | Key? | Reversible? | Use it for | Examples |
| --- | --- | --- | --- | --- |
| **Encoding** | no | by anyone | carrying bytes as text | Base64, hex |
| **Encryption** | yes | only with the key | keeping data secret | AES, RSA |
| **Hashing** | no | never | fingerprints, integrity | SHA-256, SHA-512 |

Base64 hides nothing: `echo bWFuZ29lcy0yMDI0 | base64 -d` prints `mangoes-2024`.

## Fingerprints

```shell
sha256sum downloads/pos-update.bin          # fingerprint a file
cd downloads                                # then, as its own command:
sha256sum -c pos-update.bin.sha256          # check files against a list: OK or FAILED
echo -n "garri" | sha256sum                 # -n: no newline, which would change the result
openssl dgst -sha256 file.txt               # the same, with openssl
```

```python
import hashlib
hashlib.sha256("text".encode()).hexdigest()          # text must become bytes first
hashlib.sha256(open(name, "rb").read()).hexdigest()  # files: read as bytes with "rb"
fingerprint == published.strip().lower()             # clean copied values before comparing
```

| Hex length | Hash | Safe for security? |
| --- | --- | --- |
| 32 | MD5 | no: collisions |
| 40 | SHA-1 | no: collisions |
| 64 | SHA-256 | yes |
| 128 | SHA-512 | yes |

A fingerprint proves **sameness**, not **who**: read it from a source the attacker cannot change.

## Keys and HMAC

```python
import secrets, hmac, hashlib
secrets.token_hex(32)                   # 64 hex characters = 256-bit key; never random.*
secrets.token_bytes(16)                 # raw random bytes
tag = hmac.new(key, data.encode(), hashlib.sha256).hexdigest()    # key and data as bytes
hmac.compare_digest(tag, expected)      # constant time; never ==
data, tag = cookie.rsplit(".", 1)       # data.tag cookies: split at the LAST dot
```

```shell
openssl rand -hex 32                                            # a random key
echo -n "user=amara;role=staff" | openssl dgst -sha256 -hmac "kitchen-key"
```

Keys: random, one per job, never in code, Git or the web root, and **rotated** after any exposure.

## Key pairs, signatures and certificates

| Action | Key used |
| --- | --- |
| Lock a message for someone | their **public** key |
| Unlock a message sent to you | your **private** key |
| Sign | your **private** key |
| Check a signature | the signer's **public** key |

```python
pow(m, e, n)              # toy RSA lock (public key e, n)
pow(c, d, n)              # toy RSA unlock (private key d)
pow(e, -1, phi)           # the d that undoes e
```

`openssl s_client -connect HOST:443` shows the **Certificate chain**: `s:` subject, `i:` issuer, `v:` validity dates. Trust needs: the right name, every issuer equal to the next certificate's subject, a root in the **trust store**, and today within every certificate's dates.

## TLS checks

```shell
openssl s_client -connect HOST:443 -brief           # version, cipher suite, verification
openssl s_client -connect HOST:443 -tls1_3 -brief   # does it offer TLS 1.3?
openssl s_client -connect HOST:443 -tls1 -cipher "DEFAULT:@SECLEVEL=0" -brief   # old TLS 1.0?
grep ssl_ /etc/nginx/sites-enabled/shop             # which versions nginx allows
```

| Version | Verdict |
| --- | --- |
| SSL 2.0, 3.0, TLS 1.0, 1.1 | finding: remove |
| TLS 1.2 | fine |
| TLS 1.3 | best |

Fix for nginx: `ssl_protocols TLSv1.2 TLSv1.3;`. Watch certificate expiry: `(date.fromisoformat(not_after) - date.fromisoformat(today)).days`, and alert under 30 days.

## Mistakes reviewers find

- `random` for tokens or keys: use `secrets`.
- Keys and passwords in readable files: `.env` in the web root, keys in Git.
- MD5, SHA-1, DES, RC4, TLS 1.0 and 1.1, 1024-bit RSA.
- Home-made ciphers, reused XOR keys, Base64 called "encryption".
- `verify=False`, `curl -k`, clicking through certificate warnings: trust the internal CA instead.
- Comparing secrets with `==`.
- The padlock means **encrypted**, not **honest**: phishing sites have certificates too.
