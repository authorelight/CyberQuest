---
title: Centralized Logging & SIEM
---
A **SIEM** collects logs from servers, firewalls, and apps into one searchable store. Storing timestamps in **UTC ISO-8601** (`2026-11-01T09:04:18Z`) ensures events from different time zones sort cleanly.

In this lesson you will examine how **Centralized Logging & SIEM** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
If logs remain only on the compromised host, an attacker with root access can alter or delete them.
%% end

%% blueteam Blue Team · Defensive Engineering
Forward logs in real time to a write-once central collector and synchronize clocks with NTP.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat auth.log
```

Now run the live Python example below to see how security engineers automate this check:

```python run
events = ["2026-11-01T09:05:00Z sudo", "2026-11-01T09:01:00Z ssh"]
for e in sorted(events):
    print(e)
```

%% question q-centralized-logging-siem-check | choice
Which defensive principle best applies to **Centralized Logging & SIEM**?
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

%% exercise ex-sort-iso | Sort UTC events
Sort `events` chronologically and print the first event.
%% starter
events = ["2026-11-01T10:00:00Z B", "2026-11-01T08:30:00Z A"]
# Print earliest event
%% solution
events = ["2026-11-01T10:00:00Z B", "2026-11-01T08:30:00Z A"]
print(sorted(events)[0])
%% tests
expect_output("2026-11-01T08:30:00Z A")
check(calls("sorted"), "sorts timestamps")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Ship logs off hosts in UTC ISO-8601 format so timelines stay trustworthy.
- **Red Team view:** If logs remain only on the compromised host, an attacker with root access can alter or delete them.
- **Blue Team view:** Forward logs in real time to a write-once central collector and synchronize clocks with NTP.
- Automated verification in Python turns manual security checks into repeatable controls.
