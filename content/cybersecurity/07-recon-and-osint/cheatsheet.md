---
title: Reconnaissance & OSINT: cheat sheet
---
## Key Outcomes

- Distinguish passive OSINT from active enumeration
- Analyse DNS records and certificate transparency logs for forgotten assets
- Build and deduplicate an authorized asset inventory
- Filter discovered subdomains strictly against scope boundaries

## Quick Lab Command

```shell
dig lab-web-01.internal
```

## Python Defensive Pattern

```python
hosts = ["www.lab.internal", "dev.lab.internal", "www.lab.internal"]
print(sorted(set(hosts)))
```

## Checklist

| Check | Goal |
| --- | --- |
| Scope & Authorization | Confirm written permission before any test |
| Least Privilege | Grant minimum required access and bind internal services locally |
| Automated Verification | Re-run Python checks after every configuration or code change |
