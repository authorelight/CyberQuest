---
title: Parsing Structured Logs
---
Manual log reading does not scale. With Python, a few lines of string splitting and dictionary counting turn thousands of log entries into a ranked list of suspicious sources.

In this lesson you will examine how **Parsing Structured Logs** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Attack scripts generate rhythmic bursts of errors (`401`, `403`, `404`) that stand out immediately once grouped by IP.
%% end

%% blueteam Blue Team · Defensive Engineering
Always normalize timestamps and handle malformed lines gracefully so a single weird entry never crashes your parser.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
grep Failed auth.log
```

Now run the live Python example below to see how security engineers automate this check:

```python run
logs = ["FAIL 198.51.100.14", "OK 10.0.0.5", "FAIL 198.51.100.14"]
counts = {}
for l in logs:
    status, ip = l.split()
    if status == "FAIL":
        counts[ip] = counts.get(ip, 0) + 1
print(counts)
```

%% question q-parsing-structured-logs-check | choice
Which defensive principle best applies to **Parsing Structured Logs**?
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

%% exercise ex-count-ips | Count failed IPs
Count how many `FAIL` entries come from `198.51.100.14` and print the count.
%% starter
logs = ["FAIL 198.51.100.14", "FAIL 203.0.113.2", "FAIL 198.51.100.14"]
# Print count for 198.51.100.14
%% solution
logs = ["FAIL 198.51.100.14", "FAIL 203.0.113.2", "FAIL 198.51.100.14"]
print(sum(1 for l in logs if l == "FAIL 198.51.100.14"))
%% tests
expect_output("2")
check(calls("print"), "prints count")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Turn raw text logs into dictionaries for fast aggregation.
- **Red Team view:** Attack scripts generate rhythmic bursts of errors (`401`, `403`, `404`) that stand out immediately once grouped by IP.
- **Blue Team view:** Always normalize timestamps and handle malformed lines gracefully so a single weird entry never crashes your parser.
- Automated verification in Python turns manual security checks into repeatable controls.
