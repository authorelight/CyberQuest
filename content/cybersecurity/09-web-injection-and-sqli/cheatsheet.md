---
title: Web Injection & SQLi Defense: cheat sheet
---
## Key Outcomes

- Explain how string concatenation mixes code and untrusted data in SQL
- Use parameterized queries in Python's sqlite3 to neutralize SQL injection
- Prevent OS command injection by avoiding shell string interpolation
- Enforce strict allowlist input validation at application boundaries

## Quick Lab Command

```shell
cat web.log
```

## Python Defensive Pattern

```python
user = "amina"
print("Unsafe pattern: SELECT * FROM users WHERE name = '" + user + "'")
print("Safe pattern:   SELECT * FROM users WHERE name = ?  with params (user,)")
```

## Checklist

| Check | Goal |
| --- | --- |
| Scope & Authorization | Confirm written permission before any test |
| Least Privilege | Grant minimum required access and bind internal services locally |
| Automated Verification | Re-run Python checks after every configuration or code change |
