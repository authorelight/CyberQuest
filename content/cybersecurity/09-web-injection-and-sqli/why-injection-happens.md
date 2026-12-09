---
title: Why Injection Happens
---
**Injection** happens whenever an interpreter cannot tell where developer-written code ends and user-supplied data begins. Building SQL with f-strings or `+` lets special characters alter the query's logic.

In this lesson you will examine how **Why Injection Happens** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Characters like single quotes, semicolons, or SQL comments (`--`) can break out of a string literal when inputs are concatenated.
%% end

%% blueteam Blue Team · Defensive Engineering
Never concatenate user input into SQL, shell commands, or LDAP filters. Always separate structure from data using parameterized APIs.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat web.log
```

Now run the live Python example below to see how security engineers automate this check:

```python run
user = "amina"
print("Unsafe pattern: SELECT * FROM users WHERE name = '" + user + "'")
print("Safe pattern:   SELECT * FROM users WHERE name = ?  with params (user,)")
```

%% question q-why-injection-happens-check | choice
Which defensive principle best applies to **Why Injection Happens**?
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

%% exercise ex-spot-unsafe | Detect unsafe SQL pattern
Print `UNSAFE` if `query` uses string formatting (`{` or `%s`) instead of `?`, else `SAFE`.
%% starter
query = "SELECT * FROM users WHERE id = ?"
# Print SAFE if ? in query and { not in query
%% solution
query = "SELECT * FROM users WHERE id = ?"
print("SAFE" if "?" in query and "{" not in query else "UNSAFE")
%% tests
expect_output("SAFE")
check(uses("If", "IfExp"), "checks placeholder")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- See how concatenating untrusted text alters query structure.
- **Red Team view:** Characters like single quotes, semicolons, or SQL comments (`--`) can break out of a string literal when inputs are concatenated.
- **Blue Team view:** Never concatenate user input into SQL, shell commands, or LDAP filters. Always separate structure from data using parameterized APIs.
- Automated verification in Python turns manual security checks into repeatable controls.
