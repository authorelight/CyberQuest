---
title: Network Defense & Traffic Analysis: cheat sheet
---
## Key Outcomes

- Design ordered firewall rule tables with a default-deny policy
- Inspect packet summaries to identify port scans and anomalies
- Explain signature-based vs. anomaly-based IDS/IPS detection
- Detect suspicious outbound traffic and DNS tunneling indicators

## Quick Lab Command

```shell
ss -tuln
```

## Python Defensive Pattern

```python
flows = [("198.51.100.14", 22), ("198.51.100.14", 80), ("198.51.100.14", 443)]
unique_ports = {p for ip, p in flows if ip == "198.51.100.14"}
print("Distinct ports:", len(unique_ports))
```

## Checklist

| Check | Goal |
| --- | --- |
| Scope & Authorization | Confirm written permission before any test |
| Least Privilege | Grant minimum required access and bind internal services locally |
| Automated Verification | Re-run Python checks after every configuration or code change |
