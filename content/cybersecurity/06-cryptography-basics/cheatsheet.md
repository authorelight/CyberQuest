---
title: Cryptography Basics: cheat sheet
---
## Key Outcomes

- Distinguish hashing (integrity) from encryption (confidentiality) and encoding (Base64)
- Compute and verify SHA-256 digests and HMAC signatures in Python
- Explain symmetric (AES) vs. asymmetric (RSA/ECC) cryptography and TLS handshakes
- Recognize common crypto pitfalls like unsalted hashes, ECB mode, and timing leaks

## Quick Lab Command

```shell
cat notes.md
```

## Python Defensive Pattern

```python
import hashlib
print(hashlib.sha256(b"cyberquest").hexdigest()[:16])
```

## Checklist

| Check | Goal |
| --- | --- |
| Scope & Authorization | Confirm written permission before any test |
| Least Privilege | Grant minimum required access and bind internal services locally |
| Automated Verification | Re-run Python checks after every configuration or code change |
