---
title: Pipes, grep & Log Filtering
---
Log files grow to millions of lines. Tools like `grep`, `sort`, `uniq -c`, and `awk` let analysts filter noise down to actionable indicators in one pipeline.

In this lesson you will examine how **Pipes, grep & Log Filtering** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Brute-force and credential-stuffing activity leaves bursts of repeated `Failed password` lines from one or a few source IPs.
%% end

%% blueteam Blue Team · Defensive Engineering
Filter for failures first, then correlate with successful logins from the same source IP to see if an attacker got in.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
ls -l
```

Now run the live Python example below to see how security engineers automate this check:

```python run
lines = ["OK analyst", "Failed admin", "Failed root"]
print(len([l for l in lines if "Failed" in l]))
```

%% question q-pipes-grep-and-logs-check | choice
Which defensive principle best applies to **Pipes, grep & Log Filtering**?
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

%% exercise ex-grep-sim | Filter failed logins
Count how many lines in `logs` contain `Failed` and print the number.
%% starter
logs = ["Accepted key", "Failed password", "Failed password", "Session opened"]
# Count lines containing Failed
%% solution
logs = ["Accepted key", "Failed password", "Failed password", "Session opened"]
print(sum(1 for l in logs if "Failed" in l))
%% tests
expect_output("2")
check(calls("print"), "prints count")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Chain commands to isolate failed logins and suspicious requests.
- **Red Team view:** Brute-force and credential-stuffing activity leaves bursts of repeated `Failed password` lines from one or a few source IPs.
- **Blue Team view:** Filter for failures first, then correlate with successful logins from the same source IP to see if an attacker got in.
- Automated verification in Python turns manual security checks into repeatable controls.
