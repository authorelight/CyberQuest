---
title: Hardening SSH & Linux Baselines
---
Two single lines in `/etc/ssh/sshd_config` dramatically reduce server compromise: `PermitRootLogin no` and `PasswordAuthentication no` (requiring cryptographic SSH keys).

In this lesson you will examine how **Hardening SSH & Linux Baselines** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Internet-facing SSH ports receive thousands of automated password guesses every day.
%% end

%% blueteam Blue Team · Defensive Engineering
Enforce key-only SSH authentication, disable direct root login, and keep packages patched automatically.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
id
```

Now run the live Python example below to see how security engineers automate this check:

```python run
sshd = {"PermitRootLogin": "no", "PasswordAuthentication": "no"}
print("SSH Hardened?", sshd["PermitRootLogin"] == "no" and sshd["PasswordAuthentication"] == "no")
```

%% question q-hardening-linux-baselines-check | choice
Which defensive principle best applies to **Hardening SSH & Linux Baselines**?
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

%% exercise ex-sshd-audit | Audit sshd_config
Print `PASS` if `PermitRootLogin` is `'no'` and `PasswordAuthentication` is `'no'`, else `FAIL`.
%% starter
sshd = {"PermitRootLogin": "yes", "PasswordAuthentication": "no"}
# Audit sshd settings
%% solution
sshd = {"PermitRootLogin": "yes", "PasswordAuthentication": "no"}
print("PASS" if sshd["PermitRootLogin"] == "no" and sshd["PasswordAuthentication"] == "no" else "FAIL")
%% tests
expect_output("FAIL")
check(uses("If", "IfExp"), "checks both settings")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Disable root SSH login and password authentication in favor of SSH keys.
- **Red Team view:** Internet-facing SSH ports receive thousands of automated password guesses every day.
- **Blue Team view:** Enforce key-only SSH authentication, disable direct root login, and keep packages patched automatically.
- Automated verification in Python turns manual security checks into repeatable controls.
