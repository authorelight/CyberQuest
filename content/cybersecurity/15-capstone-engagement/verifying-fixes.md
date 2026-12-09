---
title: Verifying Fixes & Regression Checks
---
The engagement finishes only after **remediation verification**: re-running each check against the patched system to confirm the flaw is closed without breaking functionality.

In this lesson you will examine how **Verifying Fixes & Regression Checks** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Partial fixes—like filtering one keyword instead of parameterizing a query—fail re-testing immediately.
%% end

%% blueteam Blue Team · Defensive Engineering
Convert every verified finding into an automated unit or CI test so the vulnerability can never regress.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
help
```

Now run the live Python example below to see how security engineers automate this check:

```python run
checks = {"sqli_param": True, "cookie_flags": True, "ssh_hardened": True}
print("ALL REMEDIATED" if all(checks.values()) else "OPEN ITEMS")
```

%% question q-verifying-fixes-check | choice
Which defensive principle best applies to **Verifying Fixes & Regression Checks**?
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

%% exercise ex-verify-all | Verify all remediations
Print `CLOSED` if all values in `retest` are True, else `OPEN`.
%% starter
retest = {"hsts": True, "csp": True, "rbac": True}
# Print CLOSED if all True else OPEN
%% solution
retest = {"hsts": True, "csp": True, "rbac": True}
print("CLOSED" if all(retest.values()) else "OPEN")
%% tests
expect_output("CLOSED")
check(calls("all"), "uses all()")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Re-test every remediated control and turn it into an automated check.
- **Red Team view:** Partial fixes—like filtering one keyword instead of parameterizing a query—fail re-testing immediately.
- **Blue Team view:** Convert every verified finding into an automated unit or CI test so the vulnerability can never regress.
- Automated verification in Python turns manual security checks into repeatable controls.
