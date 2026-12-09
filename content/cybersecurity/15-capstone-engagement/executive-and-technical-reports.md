---
title: Writing Executive & Technical Reports
---
A security assessment only creates value when its findings get fixed. **Executive summaries** focus on business risk and top priorities; **technical findings** include reproduction steps, impact, and exact code/config remediation.

In this lesson you will examine how **Writing Executive & Technical Reports** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Vague advice like 'fix SQL injection' stalls remediation; concrete parameterized code examples get merged the same day.
%% end

%% blueteam Blue Team · Defensive Engineering
Pair every finding with a clear severity, affected asset, root cause, and verifiable remediation test.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
help
```

Now run the live Python example below to see how security engineers automate this check:

```python run
report = {"critical": 1, "high": 2, "medium": 3}
print(f"Summary: {report['critical']} Critical, {report['high']} High, {report['medium']} Medium")
```

%% question q-executive-and-technical-reports-check | choice
Which defensive principle best applies to **Writing Executive & Technical Reports**?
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

%% exercise ex-report-line | Format executive summary
Print `Total findings: 6` by summing the values of `counts`.
%% starter
counts = {"critical": 1, "high": 2, "medium": 3}
# Print Total findings: <sum>
%% solution
counts = {"critical": 1, "high": 2, "medium": 3}
print(f"Total findings: {sum(counts.values())}")
%% tests
expect_output("Total findings: 6")
check(calls("sum"), "uses sum()")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Communicate business risk clearly to leaders and exact fixes to engineers.
- **Red Team view:** Vague advice like 'fix SQL injection' stalls remediation; concrete parameterized code examples get merged the same day.
- **Blue Team view:** Pair every finding with a clear severity, affected asset, root cause, and verifiable remediation test.
- Automated verification in Python turns manual security checks into repeatable controls.
