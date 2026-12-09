---
title: Spotting Exfiltration Patterns
---
Data exfiltration often appears as an unusual spike in outbound bytes to a new external IP, or as abnormally long high-entropy DNS subdomain queries.

In this lesson you will examine how **Spotting Exfiltration Patterns** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
DNS is frequently allowed outbound even from restricted subnets, making it a common covert channel.
%% end

%% blueteam Blue Team · Defensive Engineering
Alert on outbound transfers exceeding baseline thresholds and on DNS queries with unusually long labels (> 40 characters).
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
ss -tuln
```

Now run the live Python example below to see how security engineers automate this check:

```python run
bytes_out = [1200, 4500, 95_000_000]
print("Exfil spikes:", [b for b in bytes_out if b > 10_000_000])
```

%% question q-spotting-exfiltration-check | choice
Which defensive principle best applies to **Spotting Exfiltration Patterns**?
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

%% exercise ex-exfil-flag | Flag large outbound transfer
Print `EXFIL` if `mb_out > 100`, else `NORMAL`.
%% starter
mb_out = 250
# Print EXFIL if > 100 else NORMAL
%% solution
mb_out = 250
print("EXFIL" if mb_out > 100 else "NORMAL")
%% tests
expect_output("EXFIL")
check(uses("If", "IfExp"), "checks threshold")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Detect unusually large outbound transfers and long DNS queries.
- **Red Team view:** DNS is frequently allowed outbound even from restricted subnets, making it a common covert channel.
- **Blue Team view:** Alert on outbound transfers exceeding baseline thresholds and on DNS queries with unusually long labels (> 40 characters).
- Automated verification in Python turns manual security checks into repeatable controls.
