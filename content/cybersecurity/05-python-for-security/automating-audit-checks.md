---
title: Automating Audit Checks
---
Manual audits drift over time. Encoding security baselines as automated Python checks lets teams verify configurations on every deployment.

In this lesson you will examine how **Automating Audit Checks** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Configuration drift—like a temporary debug flag left enabled after troubleshooting—is one of the most common causes of breaches.
%% end

%% blueteam Blue Team · Defensive Engineering
Run automated baseline checks in CI/CD so insecure defaults fail the build before reaching production.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
grep Failed auth.log
```

Now run the live Python example below to see how security engineers automate this check:

```python run
cfg = {"tls": True, "debug": False, "mfa": True}
passed = cfg["tls"] and not cfg["debug"] and cfg["mfa"]
print("BASELINE:", "PASS" if passed else "FAIL")
```

%% question q-automating-audit-checks-check | choice
Which defensive principle best applies to **Automating Audit Checks**?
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

%% exercise ex-baseline-check | Audit config dictionary
Print `PASS` if `tls` is True and `debug` is False, else `FAIL`.
%% starter
cfg = {"tls": True, "debug": True}
# Print PASS or FAIL
%% solution
cfg = {"tls": True, "debug": True}
print("PASS" if cfg["tls"] and not cfg["debug"] else "FAIL")
%% tests
expect_output("FAIL")
check(uses("If", "IfExp"), "checks both keys")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Turn a manual security checklist into a repeatable Python pass/fail report.
- **Red Team view:** Configuration drift—like a temporary debug flag left enabled after troubleshooting—is one of the most common causes of breaches.
- **Blue Team view:** Run automated baseline checks in CI/CD so insecure defaults fail the build before reaching production.
- Automated verification in Python turns manual security checks into repeatable controls.
