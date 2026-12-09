---
title: OSI vs. TCP/IP
---
Networks move data in layers. The **TCP/IP model** groups this into four practical layers: **Application** (HTTP, DNS, SSH), **Transport** (TCP, UDP), **Internet** (IP), and **Link** (Ethernet, Wi-Fi).

In this lesson you will examine how **OSI vs. TCP/IP** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Each layer has its own trust assumptions—for instance, ARP on a local Link layer has no built-in authentication.
%% end

%% blueteam Blue Team · Defensive Engineering
Defenders enforce security at multiple layers: TLS at the Application/Transport boundary, firewalls at Internet/Transport, and VLAN segmentation at the Link layer.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
ss -tuln
```

Now run the live Python example below to see how security engineers automate this check:

```python run
layers = ["Application", "Transport", "Internet", "Link"]
print(" -> ".join(layers))
```

%% question q-osi-and-tcpip-check | choice
Which defensive principle best applies to **OSI vs. TCP/IP**?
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

%% exercise ex-tcp-layers | List TCP/IP layers
Join `layers` with ` / ` and print the result.
%% starter
layers = ["Application", "Transport", "Internet", "Link"]
# Print joined with " / "
%% solution
layers = ["Application", "Transport", "Internet", "Link"]
print(" / ".join(layers))
%% tests
expect_output("Application / Transport / Internet / Link")
check(calls("join"), "uses join()")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Follow how an application message becomes packets and frames on the wire.
- **Red Team view:** Each layer has its own trust assumptions—for instance, ARP on a local Link layer has no built-in authentication.
- **Blue Team view:** Defenders enforce security at multiple layers: TLS at the Application/Transport boundary, firewalls at Internet/Transport, and VLAN segmentation at the Link layer.
- Automated verification in Python turns manual security checks into repeatable controls.
