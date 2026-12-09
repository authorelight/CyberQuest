---
title: Client-Side Web Defense: cheat sheet
---
## Key Outcomes

- Explain reflected, stored, and DOM-based XSS and neutralize them with HTML escaping
- Protect state-changing endpoints against CSRF with SameSite cookies and tokens
- Prevent clickjacking using CSP frame-ancestors
- Write strict Content-Security-Policy (CSP) headers

## Quick Lab Command

```shell
curl -I https://lab-web-01.internal
```

## Python Defensive Pattern

```python
import html
untrusted = '<script>alert("xss")</script>'
print(html.escape(untrusted, quote=True))
```

## Checklist

| Check | Goal |
| --- | --- |
| Scope & Authorization | Confirm written permission before any test |
| Least Privilege | Grant minimum required access and bind internal services locally |
| Automated Verification | Re-run Python checks after every configuration or code change |
