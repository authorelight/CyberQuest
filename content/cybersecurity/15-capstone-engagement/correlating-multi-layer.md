---
title: Correlating Multi-Layer Findings
---
Real incidents rarely rely on one isolated bug. Often a minor information leak combines with a missing security header or weak access control to create high impact.

In this lesson you will examine how **Correlating Multi-Layer Findings** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Chaining a leaked internal endpoint with a missing authorization check turns two Medium findings into a Critical exposure.
%% end

%% blueteam Blue Team · Defensive Engineering
Evaluate findings both individually and as attack paths so defenders break the chain at the earliest, highest-leverage link.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
help
```

Now run the live Python example below to see how security engineers automate this check:

```python run
chain = ["Exposed /debug", "Missing Auth", "Read Config"]
print("Attack path length:", len(chain))
```

%% question q-correlating-multi-layer-check | choice
Which defensive principle best applies to **Correlating Multi-Layer Findings**?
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

%% exercise ex-chain-score | Score a chained risk
Print `CRITICAL` if `len(chain) >= 2` and `'Missing Auth' in chain`, else `MEDIUM`.
%% starter
chain = ["Exposed /debug", "Missing Auth"]
# Evaluate chained severity
%% solution
chain = ["Exposed /debug", "Missing Auth"]
print("CRITICAL" if len(chain) >= 2 and "Missing Auth" in chain else "MEDIUM")
%% tests
expect_output("CRITICAL")
check(uses("If", "IfExp"), "checks chain condition")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Connect how small weaknesses chain together across layers.
- **Red Team view:** Chaining a leaked internal endpoint with a missing authorization check turns two Medium findings into a Critical exposure.
- **Blue Team view:** Evaluate findings both individually and as attack paths so defenders break the chain at the earliest, highest-leverage link.
- Automated verification in Python turns manual security checks into repeatable controls.
