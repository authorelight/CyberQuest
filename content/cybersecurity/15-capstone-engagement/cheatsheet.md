---
title: Capstone: Authorized Security Engagement: cheat sheet
---
## Key Outcomes

- Plan and execute a structured, authorized security assessment
- Correlate findings across network, web, crypto, and host layers
- Write concise executive summaries and actionable technical remediation steps
- Verify every fix automatically with a repeatable regression suite

## Quick Lab Command

```shell
help
```

## Python Defensive Pattern

```python
roe = {"signed": True, "scope": ["lab-web-01.internal"], "contact": "secops@lab.internal"}
print("Ready to start?", roe["signed"] and bool(roe["scope"]) and bool(roe["contact"]))
```

## Checklist

| Check | Goal |
| --- | --- |
| Scope & Authorization | Confirm written permission before any test |
| Least Privilege | Grant minimum required access and bind internal services locally |
| Automated Verification | Re-run Python checks after every configuration or code change |
