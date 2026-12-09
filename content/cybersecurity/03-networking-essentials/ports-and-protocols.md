---
title: Ports & Protocols
---
Ports route traffic to the right service on a host: `22` (SSH), `53` (DNS), `80` (HTTP), `443` (HTTPS). Legacy cleartext protocols like Telnet (`23`) and plain FTP (`21`) send credentials without encryption.

In this lesson you will examine how **Ports & Protocols** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Anyone on a shared network path can read cleartext credentials from Telnet, HTTP, or unencrypted FTP.
%% end

%% blueteam Blue Team · Defensive Engineering
Replace Telnet with SSH (`22`), HTTP with HTTPS (`443`), and FTP with SFTP (`22`).
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
ss -tuln
```

Now run the live Python example below to see how security engineers automate this check:

```python run
cleartext = {21, 23, 80}
for port in [22, 23, 443]:
    print(port, "INSECURE" if port in cleartext else "ENCRYPTED")
```

%% question q-ports-and-protocols-check | choice
Which defensive principle best applies to **Ports & Protocols**?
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

%% exercise ex-port-audit | Flag cleartext ports
Print a sorted list of cleartext ports found in `open_ports`.
%% starter
open_ports = [443, 23, 22, 21]
cleartext = {21, 23, 80}
# Print sorted cleartext ports present in open_ports
%% solution
open_ports = [443, 23, 22, 21]
cleartext = {21, 23, 80}
print(sorted([p for p in open_ports if p in cleartext]))
%% tests
expect_output("[21, 23]")
check(calls("sorted"), "sorts the result")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Distinguish encrypted protocols from legacy cleartext services.
- **Red Team view:** Anyone on a shared network path can read cleartext credentials from Telnet, HTTP, or unencrypted FTP.
- **Blue Team view:** Replace Telnet with SSH (`22`), HTTP with HTTPS (`443`), and FTP with SFTP (`22`).
- Automated verification in Python turns manual security checks into repeatable controls.
