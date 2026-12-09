---
title: SOC Logging & Incident Response: cheat sheet
---
## Key Outcomes

- Correlate timestamped events across web and authentication logs
- Triage alerts into true positives, benign positives, and false positives
- Map observed events to incident lifecycle phases
- Follow the NIST incident response cycle: Prepare, Detect, Contain, Eradicate, Recover

## Quick Lab Command

```shell
cat auth.log
```

## Python Defensive Pattern

```python
events = ["2026-11-01T09:05:00Z sudo", "2026-11-01T09:01:00Z ssh"]
for e in sorted(events):
    print(e)
```

## Checklist

| Check | Goal |
| --- | --- |
| Scope & Authorization | Confirm written permission before any test |
| Least Privilege | Grant minimum required access and bind internal services locally |
| Automated Verification | Re-run Python checks after every configuration or code change |
