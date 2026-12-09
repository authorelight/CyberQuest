---
title: System Hardening & Least Privilege: cheat sheet
---
## Key Outcomes

- Apply the Principle of Least Privilege to users, sudo rules, and services
- Audit SSH daemon configurations against hardened baselines
- Identify risky SUID binaries and writable scheduled tasks (cron)
- Verify host compliance automatically with Python

## Quick Lab Command

```shell
id
```

## Python Defensive Pattern

```python
users = [("root", 0), ("www-data", 33), ("analyst", 1001)]
print("Non-root:", [u for u, uid in users if uid != 0])
```

## Checklist

| Check | Goal |
| --- | --- |
| Scope & Authorization | Confirm written permission before any test |
| Least Privilege | Grant minimum required access and bind internal services locally |
| Automated Verification | Re-run Python checks after every configuration or code change |
