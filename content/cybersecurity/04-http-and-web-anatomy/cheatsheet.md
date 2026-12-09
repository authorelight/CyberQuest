---
title: HTTP & Web Anatomy: cheat sheet
---
## Key Outcomes

- Read HTTP request/response structures, methods, and status codes
- Audit HTTP security headers (HSTS, CSP, X-Content-Type-Options)
- Configure secure session cookie flags (HttpOnly, Secure, SameSite)
- Explain Same-Origin Policy (SOP) and Cross-Origin Resource Sharing (CORS)

## Quick Lab Command

```shell
curl -I https://lab-web-01.internal
```

## Python Defensive Pattern

```python
codes = [200, 302, 403, 500]
for c in codes:
    print(c, "ERROR" if c >= 400 else "OK")
```

## Checklist

| Check | Goal |
| --- | --- |
| Scope & Authorization | Confirm written permission before any test |
| Least Privilege | Grant minimum required access and bind internal services locally |
| Automated Verification | Re-run Python checks after every configuration or code change |
