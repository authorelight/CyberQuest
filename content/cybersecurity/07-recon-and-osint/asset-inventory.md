---
title: Asset Inventory & Shadow IT
---
You cannot protect what you do not know you own. Comparing discovered hosts against the official asset inventory immediately highlights **shadow IT**.

In this lesson you will examine how **Asset Inventory & Shadow IT** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Unmanaged servers rarely receive timely security patches or centralized logging.
%% end

%% blueteam Blue Team · Defensive Engineering
Use set difference (`discovered - known`) in automated jobs to alert security teams whenever an untracked host appears.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
dig lab-web-01.internal
```

Now run the live Python example below to see how security engineers automate this check:

```python run
known = {"web.lab.internal", "api.lab.internal"}
discovered = {"web.lab.internal", "test.lab.internal"}
print("Shadow IT:", sorted(discovered - known))
```

%% question q-asset-inventory-check | choice
Which defensive principle best applies to **Asset Inventory & Shadow IT**?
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

%% exercise ex-shadow-it | Find untracked hosts
Print the sorted list of hosts in `discovered` that are not in `known`.
%% starter
known = {"a.internal", "b.internal"}
discovered = {"b.internal", "c.internal"}
# Print sorted shadow IT hosts
%% solution
known = {"a.internal", "b.internal"}
discovered = {"b.internal", "c.internal"}
print(sorted(discovered - known))
%% tests
expect_output("['c.internal']")
check(calls("sorted"), "sorts output")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Compare discovered assets against the official CMDB to spot unknowns.
- **Red Team view:** Unmanaged servers rarely receive timely security patches or centralized logging.
- **Blue Team view:** Use set difference (`discovered - known`) in automated jobs to alert security teams whenever an untracked host appears.
- Automated verification in Python turns manual security checks into repeatable controls.
