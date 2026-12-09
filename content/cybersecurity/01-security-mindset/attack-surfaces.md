---
title: Mapping an Attack Surface
---
An **attack surface** is the sum of every exposed entry point where an untrusted actor can send data or interact with a system: open network ports, web forms, APIs, file uploads, and authentication flows.

In this lesson you will examine how **Mapping an Attack Surface** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Every unnecessary open port, debug route, or default credential expands the surface an adversary can probe.
%% end

%% blueteam Blue Team · Defensive Engineering
Reducing the attack surface—closing unused ports, disabling debug endpoints, and isolating internal databases—eliminates entire classes of risk.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat scope.txt
```

Now run the live Python example below to see how security engineers automate this check:

```python run
ports = [22, 80, 443, 5432]
public = [p for p in ports if p in (80, 443)]
print("Public web ports:", public)
```

%% question q-attack-surfaces-check | choice
Which defensive principle best applies to **Mapping an Attack Surface**?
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

%% exercise ex-surface-count | Count exposed services
Given a list of ports, print how many are outside the approved web set `{80, 443}`.
%% starter
open_ports = [22, 80, 443, 3306, 8080]
approved = {80, 443}
# Count and print how many ports are not in approved
%% solution
open_ports = [22, 80, 443, 3306, 8080]
approved = {80, 443}
print(sum(1 for p in open_ports if p not in approved))
%% tests
expect_output("3")
check(calls("print"), "prints the count")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Identify entry points, exposed services, and trust boundaries in modern systems.
- **Red Team view:** Every unnecessary open port, debug route, or default credential expands the surface an adversary can probe.
- **Blue Team view:** Reducing the attack surface—closing unused ports, disabling debug endpoints, and isolating internal databases—eliminates entire classes of risk.
- Automated verification in Python turns manual security checks into repeatable controls.
