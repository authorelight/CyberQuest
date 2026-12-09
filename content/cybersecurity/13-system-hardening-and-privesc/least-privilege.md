---
title: Principle of Least Privilege
---
**Least privilege** ensures that if an account or service is compromised, the blast radius stays small. Web servers should never run as `root`, and engineers should use scoped `sudo` rather than shared root passwords.

In this lesson you will examine how **Principle of Least Privilege** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Overly permissive `NOPASSWD: ALL` sudo rules turn any minor foothold into immediate full-system control.
%% end

%% blueteam Blue Team · Defensive Engineering
Audit `/etc/sudoers` regularly and restrict sudo entries to specific commands with explicit paths.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
id
```

Now run the live Python example below to see how security engineers automate this check:

```python run
users = [("root", 0), ("www-data", 33), ("analyst", 1001)]
print("Non-root:", [u for u, uid in users if uid != 0])
```

%% question q-least-privilege-check | choice
Which defensive principle best applies to **Principle of Least Privilege**?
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

%% exercise ex-check-uid | Ensure non-root service
Print `HARDENED` if `uid != 0`, else `ROOT_RISK`.
%% starter
uid = 1001
# Check that uid is not 0
%% solution
uid = 1001
print("HARDENED" if uid != 0 else "ROOT_RISK")
%% tests
expect_output("HARDENED")
check(uses("If", "IfExp"), "checks uid")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Grant every user and service only the minimum access needed for its job.
- **Red Team view:** Overly permissive `NOPASSWD: ALL` sudo rules turn any minor foothold into immediate full-system control.
- **Blue Team view:** Audit `/etc/sudoers` regularly and restrict sudo entries to specific commands with explicit paths.
- Automated verification in Python turns manual security checks into repeatable controls.
