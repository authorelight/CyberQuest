---
title: Firewall Policies & Default Deny
---
Firewalls evaluate rules **in order**: the first matching rule wins. A **default-deny** policy drops all traffic unless an explicit rule permits it.

In this lesson you will examine how **Firewall Policies & Default Deny** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Putting an overly broad `ALLOW ANY` rule above a specific `DENY` rule shadows the deny rule so it never fires.
%% end

%% blueteam Blue Team · Defensive Engineering
Place specific blocks and narrow allow rules at the top, and end every chain with an explicit `DENY ALL`.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
ss -tuln
```

Now run the live Python example below to see how security engineers automate this check:

```python run
rules = [("DENY", 23), ("ALLOW", 443), ("ALLOW", 22)]
def check_port(p):
    for act, rp in rules:
        if rp == p: return act
    return "DENY"
print(check_port(443), check_port(80))
```

%% question q-firewall-default-deny-check | choice
Which defensive principle best applies to **Firewall Policies & Default Deny**?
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

%% exercise ex-fw-eval | Evaluate a firewall rule list
Write `fw(port)` allowing only `22` and `443` and denying all others; print `fw(23)`.
%% starter
def fw(port):
    # Return ALLOW for 22 or 443, else DENY
    pass
print(fw(23))
%% solution
def fw(port):
    return "ALLOW" if port in {22, 443} else "DENY"
print(fw(23))
%% tests
expect_output("DENY")
expect(fw(443), "ALLOW")
expect(fw(80), "DENY")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Evaluate ordered rules top-to-bottom and drop anything unmatched.
- **Red Team view:** Putting an overly broad `ALLOW ANY` rule above a specific `DENY` rule shadows the deny rule so it never fires.
- **Blue Team view:** Place specific blocks and narrow allow rules at the top, and end every chain with an explicit `DENY ALL`.
- Automated verification in Python turns manual security checks into repeatable controls.
