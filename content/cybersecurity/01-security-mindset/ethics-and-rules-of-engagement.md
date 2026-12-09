---
title: Ethics, Law & Rules of Engagement
---
Ethical hacking is defined by **explicit written authorization** and **Rules of Engagement (RoE)**. Before running a single scan, a security professional verifies which hosts, IP ranges, and testing windows are approved.

In this lesson you will examine how **Ethics, Law & Rules of Engagement** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Without clear scope boundaries, even a well-intentioned check against a production host or third-party service can violate computer misuse laws or disrupt live users.
%% end

%% blueteam Blue Team · Defensive Engineering
Always automate scope checks in your tooling so out-of-scope targets are rejected before any request is sent.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat scope.txt
```

Now run the live Python example below to see how security engineers automate this check:

```python run
scope = {"lab-web-01.internal", "10.10.20.5"}
target = "lab-web-01.internal"
print("IN SCOPE" if target in scope else "BLOCKED")
```

%% question q-ethics-and-rules-of-engagement-check | choice
Which defensive principle best applies to **Ethics, Law & Rules of Engagement**?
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

%% exercise ex-scope-check | Verify authorized scope
Check whether `target` is in `allowed` and print `AUTHORIZED` or `BLOCKED`.
%% starter
allowed = {"lab-web-01.internal", "lab-api-01.internal"}
target = "prod-db.external"
# Print AUTHORIZED if target is in allowed, otherwise BLOCKED
%% solution
allowed = {"lab-web-01.internal", "lab-api-01.internal"}
target = "prod-db.external"
print("AUTHORIZED" if target in allowed else "BLOCKED")
%% tests
expect_output("BLOCKED")
check(uses("If", "IfExp"), "checks scope with a condition")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Understand written authorization, scope boundaries, and responsible disclosure.
- **Red Team view:** Without clear scope boundaries, even a well-intentioned check against a production host or third-party service can violate computer misuse laws or disrupt live users.
- **Blue Team view:** Always automate scope checks in your tooling so out-of-scope targets are rejected before any request is sent.
- Automated verification in Python turns manual security checks into repeatable controls.
