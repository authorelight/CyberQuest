---
title: Planning an Authorized Assessment
---
Every professional engagement begins with a written **Statement of Work** and **Rules of Engagement**: exact in-scope assets, explicit exclusions, emergency contacts, and approved testing hours.

In this lesson you will examine how **Planning an Authorized Assessment** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Starting without an emergency contact makes it impossible to escalate if a critical vulnerability or live intrusion is discovered mid-test.
%% end

%% blueteam Blue Team · Defensive Engineering
Confirm scope in writing and encode it into your scripts before running any diagnostic checks.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
help
```

Now run the live Python example below to see how security engineers automate this check:

```python run
roe = {"signed": True, "scope": ["lab-web-01.internal"], "contact": "secops@lab.internal"}
print("Ready to start?", roe["signed"] and bool(roe["scope"]) and bool(roe["contact"]))
```

%% question q-planning-assessment-check | choice
Which defensive principle best applies to **Planning an Authorized Assessment**?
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

%% exercise ex-roe-ready | Verify RoE readiness
Print `GO` if `signed` is True and `scope` is non-empty, else `HOLD`.
%% starter
roe = {"signed": True, "scope": ["10.10.20.5"]}
# Print GO or HOLD
%% solution
roe = {"signed": True, "scope": ["10.10.20.5"]}
print("GO" if roe["signed"] and roe["scope"] else "HOLD")
%% tests
expect_output("GO")
check(uses("If", "IfExp"), "checks RoE fields")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Assemble scope, contacts, testing window, and rollback rules before day one.
- **Red Team view:** Starting without an emergency contact makes it impossible to escalate if a critical vulnerability or live intrusion is discovered mid-test.
- **Blue Team view:** Confirm scope in writing and encode it into your scripts before running any diagnostic checks.
- Automated verification in Python turns manual security checks into repeatable controls.
