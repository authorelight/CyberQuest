---
title: Linux Command Line for Security: cheat sheet
---
## Key Outcomes

- Navigate Linux directories and inspect hidden configuration files
- Read and calculate octal and symbolic file permissions (chmod/chown)
- Filter authentication and web logs using grep and pipelines
- Identify listening services and privileged processes

## Quick Lab Command

```shell
ls -l
```

## Python Defensive Pattern

```python
paths = ["/etc/passwd", "/var/log/auth.log", "/tmp/cache"]
for p in paths:
    print(p.split("/")[1], "->", p)
```

## Checklist

| Check | Goal |
| --- | --- |
| Scope & Authorization | Confirm written permission before any test |
| Least Privilege | Grant minimum required access and bind internal services locally |
| Automated Verification | Re-run Python checks after every configuration or code change |
