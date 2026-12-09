---
title: DNS, DHCP & ARP
---
**DNS** translates human-readable domains (`lab-web-01.internal`) into IP addresses. **DHCP** assigns IPs automatically, and **ARP** maps IPv4 addresses to local MAC addresses.

In this lesson you will examine how **DNS, DHCP & ARP** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Malware often uses DNS lookups to locate command-and-control servers or smuggle data inside long subdomains.
%% end

%% blueteam Blue Team · Defensive Engineering
Logging every DNS query on your network gives SOC analysts early visibility into suspicious domains and beaconing.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
ss -tuln
```

Now run the live Python example below to see how security engineers automate this check:

```python run
query = "a1b2c3d4e5f6.c2.example.invalid"
label = query.split(".")[0]
print("Subdomain length:", len(label))
```

%% question q-dns-dhcp-and-arp-check | choice
Which defensive principle best applies to **DNS, DHCP & ARP**?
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

%% exercise ex-dns-label | Measure DNS label length
Print the length of the leftmost label in `domain`.
%% starter
domain = "api-v2.lab.internal"
# Print length of the first dot-separated label
%% solution
domain = "api-v2.lab.internal"
print(len(domain.split(".")[0]))
%% tests
expect_output("6")
check(calls("split"), "splits on dots")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- See how names resolve to IPs and why DNS logs are gold for defenders.
- **Red Team view:** Malware often uses DNS lookups to locate command-and-control servers or smuggle data inside long subdomains.
- **Blue Team view:** Logging every DNS query on your network gives SOC analysts early visibility into suspicious domains and beaconing.
- Automated verification in Python turns manual security checks into repeatable controls.
