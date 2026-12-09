---
title: Permissions (chmod & chown)
---
Every Linux file has three permission groups: **Owner (u)**, **Group (g)**, and **Others (o)**. Read is `4`, Write is `2`, Execute is `1`. Mode `600` means owner read/write only—ideal for SSH private keys.

In this lesson you will examine how **Permissions (chmod & chown)** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
World-writable files (`xx2`, `xx6`, `xx7`) or readable private keys (`644`) allow local users to tamper with scripts or steal credentials.
%% end

%% blueteam Blue Team · Defensive Engineering
Enforce least privilege: `600` for secrets, `640` for sensitive logs, and `755` for standard executables.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
ls -l
```

Now run the live Python example below to see how security engineers automate this check:

```python run
mode = "640"
owner, group, other = [int(d) for d in mode]
print("World readable?", bool(other & 4))
```

%% question q-permissions-chmod-chown-check | choice
Which defensive principle best applies to **Permissions (chmod & chown)**?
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

%% exercise ex-octal-check | Flag world-writable mode
Given `mode = '777'`, print `UNSAFE` if the last digit has the write bit (`& 2`), else `SAFE`.
%% starter
mode = "777"
# Check if the third octal digit allows write
%% solution
mode = "777"
print("UNSAFE" if int(mode[-1]) & 2 else "SAFE")
%% tests
expect_output("UNSAFE")
check(uses("If", "IfExp"), "uses a condition")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Decode rwx bits and octal modes to spot overly permissive files.
- **Red Team view:** World-writable files (`xx2`, `xx6`, `xx7`) or readable private keys (`644`) allow local users to tamper with scripts or steal credentials.
- **Blue Team view:** Enforce least privilege: `600` for secrets, `640` for sensitive logs, and `755` for standard executables.
- Automated verification in Python turns manual security checks into repeatable controls.
