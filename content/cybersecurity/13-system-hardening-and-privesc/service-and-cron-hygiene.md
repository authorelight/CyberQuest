---
title: Service & Cron Hygiene
---
Scheduled tasks (`cron` and `systemd` timers) often run as `root`. If a cron job invokes a script that a non-root user can edit, local privilege escalation becomes straightforward.

In this lesson you will examine how **Service & Cron Hygiene** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Writable cron scripts and unnecessary SUID-root binaries are among the top local privilege escalation findings in Linux audits.
%% end

%% blueteam Blue Team · Defensive Engineering
Ensure every script executed by root is owned by `root:root` with mode `700` or `755` (never writable by group or others).
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
id
```

Now run the live Python example below to see how security engineers automate this check:

```python run
cron_jobs = [("backup.sh", "root", "700"), ("cleanup.sh", "root", "777")]
for name, owner, mode in cron_jobs:
    if int(mode[2]) & 2:
        print("RISK:", name)
```

%% question q-service-and-cron-hygiene-check | choice
Which defensive principle best applies to **Service & Cron Hygiene**?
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

%% exercise ex-cron-check | Spot writable cron script
Print the name of any job in `jobs` where the last digit of mode is `'7'` or `'6'`.
%% starter
jobs = [("a.sh", "700"), ("b.sh", "777")]
# Print risky script names
%% solution
jobs = [("a.sh", "700"), ("b.sh", "777")]
for name, mode in jobs:
    if mode[-1] in ("6", "7"):
        print(name)
%% tests
expect_output("b.sh")
check(uses("For"), "loops over jobs")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Ensure scheduled root jobs never execute world-writable scripts.
- **Red Team view:** Writable cron scripts and unnecessary SUID-root binaries are among the top local privilege escalation findings in Linux audits.
- **Blue Team view:** Ensure every script executed by root is owned by `root:root` with mode `700` or `755` (never writable by group or others).
- Automated verification in Python turns manual security checks into repeatable controls.
