---
title: Networking Essentials: cheat sheet
---
## Key Outcomes

- Explain how data is encapsulated across the TCP/IP layers
- Calculate IPv4 network ranges and usable hosts from CIDR notation
- Identify common TCP/UDP ports and encrypted vs. cleartext protocols
- Trace DNS resolution and recognise network boundary risks

## Quick Lab Command

```shell
ss -tuln
```

## Python Defensive Pattern

```python
layers = ["Application", "Transport", "Internet", "Link"]
print(" -> ".join(layers))
```

## Checklist

| Check | Goal |
| --- | --- |
| Scope & Authorization | Confirm written permission before any test |
| Least Privilege | Grant minimum required access and bind internal services locally |
| Automated Verification | Re-run Python checks after every configuration or code change |
