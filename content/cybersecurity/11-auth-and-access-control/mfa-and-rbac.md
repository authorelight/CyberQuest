---
title: MFA & Role-Based Access Control
---
**Multi-Factor Authentication (MFA)** protects accounts even if a password is leaked. **RBAC** groups permissions into clean roles (`viewer`, `analyst`, `admin`) so access is auditable and easy to revoke.

In this lesson you will examine how **MFA & Role-Based Access Control** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Hardcoding admin usernames in scattered `if` statements leads to privilege creep and forgotten backdoors.
%% end

%% blueteam Blue Team · Defensive Engineering
Centralize role-to-permission mappings and enforce default-deny whenever a role is unknown.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
whoami
```

Now run the live Python example below to see how security engineers automate this check:

```python run
RBAC = {"viewer": {"read"}, "admin": {"read", "write", "delete"}}
print("viewer can delete?", "delete" in RBAC.get("viewer", set()))
```

%% question q-mfa-and-rbac-check | choice
Which defensive principle best applies to **MFA & Role-Based Access Control**?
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

%% exercise ex-rbac-check | Check RBAC permission
Print `True` if `'write'` is in `RBAC['analyst']`, else `False`.
%% starter
RBAC = {"viewer": {"read"}, "analyst": {"read", "write"}}
# Check if analyst has write permission
%% solution
RBAC = {"viewer": {"read"}, "analyst": {"read", "write"}}
print("write" in RBAC.get("analyst", set()))
%% tests
expect_output("True")
check(calls("print"), "prints boolean")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Map permissions to roles rather than ad-hoc user checks.
- **Red Team view:** Hardcoding admin usernames in scattered `if` statements leads to privilege creep and forgotten backdoors.
- **Blue Team view:** Centralize role-to-permission mappings and enforce default-deny whenever a role is unknown.
- Automated verification in Python turns manual security checks into repeatable controls.
