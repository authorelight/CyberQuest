---
title: Patch Management & Baselines
---
Unpatched software is a leading initial-access vector. Comparing version tuples `(major, minor, patch)` lets teams verify compliance reliably.

In this lesson you will examine how **Patch Management & Baselines** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Comparing version strings alphabetically (`'1.10' < '1.2'`) gives the wrong answer—always parse integers.
%% end

%% blueteam Blue Team · Defensive Engineering
Convert version strings into integer tuples (`tuple(map(int, v.split('.')))`) before comparing.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
id
```

Now run the live Python example below to see how security engineers automate this check:

```python run
ver = lambda s: tuple(map(int, s.split(".")))
print("Patched?", ver("1.10.2") >= ver("1.9.5"))
```

%% question q-patch-management-check | choice
Which defensive principle best applies to **Patch Management & Baselines**?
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

%% exercise ex-ver-patch | Compare version tuples
Print `PATCHED` if `1.12.0` is `>= 1.9.4` using integer tuples, else `OUTDATED`.
%% starter
installed = "1.12.0"
minimum = "1.9.4"
# Compare as integer tuples
%% solution
installed = "1.12.0"
minimum = "1.9.4"
to_t = lambda s: tuple(map(int, s.split(".")))
print("PATCHED" if to_t(installed) >= to_t(minimum) else "OUTDATED")
%% tests
expect_output("PATCHED")
check(calls("split"), "parses version parts")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Compare installed package versions against minimum patched versions.
- **Red Team view:** Comparing version strings alphabetically (`'1.10' < '1.2'`) gives the wrong answer—always parse integers.
- **Blue Team view:** Convert version strings into integer tuples (`tuple(map(int, v.split('.')))`) before comparing.
- Automated verification in Python turns manual security checks into repeatable controls.
