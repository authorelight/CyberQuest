---
title: Preventing Broken Access Control (IDOR)
---
**Insecure Direct Object Reference (IDOR)** happens when an app fetches `/api/invoice/1042` without checking whether the authenticated user is allowed to view invoice `1042`.

In this lesson you will examine how **Preventing Broken Access Control (IDOR)** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Changing an ID in the URL or request body (`1042` → `1043`) is one of the easiest ways attackers access other users' private records.
%% end

%% blueteam Blue Team · Defensive Engineering
Enforce ownership or role checks on the server for every single object lookup—never rely on hidden UI buttons.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
whoami
```

Now run the live Python example below to see how security engineers automate this check:

```python run
records = {101: "amina", 102: "tunde"}
current_user = "amina"
def can_view(doc_id): return records.get(doc_id) == current_user
print(can_view(101), can_view(102))
```

%% question q-broken-access-control-check | choice
Which defensive principle best applies to **Preventing Broken Access Control (IDOR)**?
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

%% exercise ex-idor-guard | Block IDOR access
Write `can_access(user, owner, role)` returning `True` if `user == owner` or `role == 'admin'`, and print `can_access('amina', 'tunde', 'user')`.
%% starter
def can_access(user, owner, role):
    pass
print(can_access("amina", "tunde", "user"))
%% solution
def can_access(user, owner, role):
    return user == owner or role == "admin"
print(can_access("amina", "tunde", "user"))
%% tests
expect_output("False")
expect(can_access("amina", "amina", "user"), True)
expect(can_access("ops", "tunde", "admin"), True)
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Always verify that the logged-in user owns the requested record.
- **Red Team view:** Changing an ID in the URL or request body (`1042` → `1043`) is one of the easiest ways attackers access other users' private records.
- **Blue Team view:** Enforce ownership or role checks on the server for every single object lookup—never rely on hidden UI buttons.
- Automated verification in Python turns manual security checks into repeatable controls.
