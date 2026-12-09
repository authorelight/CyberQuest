---
title: Authorized Scoping & Exclusions
---
Even inside an approved domain, Rules of Engagement often list explicit **exclusions** (such as payment gateways or medical devices) that must never be scanned.

In this lesson you will examine how **Authorized Scoping & Exclusions** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Scanning an excluded host can trigger compliance violations or service outages.
%% end

%% blueteam Blue Team · Defensive Engineering
Subtract the exclusion set from your target list before running any automated tool.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
dig lab-web-01.internal
```

Now run the live Python example below to see how security engineers automate this check:

```python run
targets = {"web.lab.internal", "pay.lab.internal", "api.lab.internal"}
excluded = {"pay.lab.internal"}
print(sorted(targets - excluded))
```

%% question q-authorized-scoping-check | choice
Which defensive principle best applies to **Authorized Scoping & Exclusions**?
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

%% exercise ex-apply-exclusions | Remove excluded hosts
Print the sorted targets after removing `excluded`.
%% starter
targets = {"a.lab", "b.lab", "pay.lab"}
excluded = {"pay.lab"}
# Print sorted allowed targets
%% solution
targets = {"a.lab", "b.lab", "pay.lab"}
excluded = {"pay.lab"}
print(sorted(targets - excluded))
%% tests
expect_output("['a.lab', 'b.lab']")
check(calls("sorted"), "returns sorted list")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Honor exclusion lists so sensitive production hosts are never touched.
- **Red Team view:** Scanning an excluded host can trigger compliance violations or service outages.
- **Blue Team view:** Subtract the exclusion set from your target list before running any automated tool.
- Automated verification in Python turns manual security checks into repeatable controls.
