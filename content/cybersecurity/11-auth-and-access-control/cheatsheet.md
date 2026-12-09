---
title: Authentication & Access Control: cheat sheet
---
## Key Outcomes

- Hash passwords with salted PBKDF2-HMAC-SHA256 using Python's hashlib
- Prevent Broken Access Control and IDOR with server-side ownership checks
- Validate JWT structure and reject unsigned (`alg: none`) tokens
- Enforce role-based access control (RBAC) and session expiry

## Quick Lab Command

```shell
whoami
```

## Python Defensive Pattern

```python
import hashlib, secrets
salt = secrets.token_bytes(16)
dk = hashlib.pbkdf2_hmac("sha256", b"P@ssw0rd!", salt, 100000)
print("Derived key bytes:", len(dk))
```

## Checklist

| Check | Goal |
| --- | --- |
| Scope & Authorization | Confirm written permission before any test |
| Least Privilege | Grant minimum required access and bind internal services locally |
| Automated Verification | Re-run Python checks after every configuration or code change |
