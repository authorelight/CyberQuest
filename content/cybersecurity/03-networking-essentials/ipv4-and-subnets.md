---
title: IPv4 & CIDR Subnets
---
CIDR notation like `10.10.20.0/24` specifies a network prefix and how many bits are fixed. A `/24` leaves 8 host bits (`256` addresses, `254` usable hosts).

In this lesson you will examine how **IPv4 & CIDR Subnets** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Overly broad subnet rules (like allowing `0.0.0.0/0` to an admin port) expose internal management interfaces to the entire internet.
%% end

%% blueteam Blue Team · Defensive Engineering
Segment networks into tight subnets—separate public web tiers, internal application tiers, and restricted database tiers.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
ss -tuln
```

Now run the live Python example below to see how security engineers automate this check:

```python run
import ipaddress
net = ipaddress.ip_network("10.10.20.0/24")
print(net.num_addresses, "total,", net.num_addresses - 2, "usable")
```

%% question q-ipv4-and-subnets-check | choice
Which defensive principle best applies to **IPv4 & CIDR Subnets**?
%% choice
Rely on obscurity and hide configuration details without validating access
%% choice correct
Verify assumptions automatically, apply least privilege, and layer independent controls
%% choice
Disable logging to reduce server overhead during assessments
%% explain
Strong security engineering never relies on obscurity alone. Automated checks, least privilege, and defense in depth ensure mistakes are caught early and contained.
%% end

## Your turn

%% exercise ex-cidr-check | Check IP membership
Using `ipaddress`, print `True` if `10.10.20.5` belongs to `10.10.20.0/24`.
%% starter
import ipaddress
# Check if 10.10.20.5 is in 10.10.20.0/24
%% solution
import ipaddress
print(ipaddress.ip_address("10.10.20.5") in ipaddress.ip_network("10.10.20.0/24"))
%% tests
expect_output("True")
check(calls("ip_network"), "uses ipaddress.ip_network")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Use Python's `ipaddress` module to compute network boundaries accurately.
- **Red Team view:** Overly broad subnet rules (like allowing `0.0.0.0/0` to an admin port) expose internal management interfaces to the entire internet.
- **Blue Team view:** Segment networks into tight subnets—separate public web tiers, internal application tiers, and restricted database tiers.
- Automated verification in Python turns manual security checks into repeatable controls.
