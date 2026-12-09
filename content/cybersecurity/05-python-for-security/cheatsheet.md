---
title: Python for Security Automation: cheat sheet
---
## Key Outcomes

- Parse raw authentication and web server logs into structured Python records
- Use regular expressions to extract IP addresses, hashes, and domains safely
- Process JSON security alerts and summarize top offenders
- Write repeatable defensive audit scripts that run in the browser

## Quick Lab Command

```shell
grep Failed auth.log
```

## Python Defensive Pattern

```python
logs = ["FAIL 198.51.100.14", "OK 10.0.0.5", "FAIL 198.51.100.14"]
counts = {}
for l in logs:
    status, ip = l.split()
    if status == "FAIL":
        counts[ip] = counts.get(ip, 0) + 1
print(counts)
```

## Checklist

| Check | Goal |
| --- | --- |
| Scope & Authorization | Confirm written permission before any test |
| Least Privilege | Grant minimum required access and bind internal services locally |
| Automated Verification | Re-run Python checks after every configuration or code change |
