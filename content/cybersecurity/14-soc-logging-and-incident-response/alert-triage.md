---
title: Alert Triage & False Positives
---
A single failed login is noise. Fifty failed logins followed by a **successful login** from the same IP is a high-priority **true positive** that demands immediate containment.

In this lesson you will examine how **Alert Triage & False Positives** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Drowning analysts in low-fidelity alerts slows response when a real incident occurs.
%% end

%% blueteam Blue Team · Defensive Engineering
Correlate failure bursts with subsequent successes to raise high-confidence alerts.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat auth.log
```

Now run the live Python example below to see how security engineers automate this check:

```python run
events = [("198.51.100.14", "FAIL"), ("198.51.100.14", "FAIL"), ("198.51.100.14", "OK")]
fails = {ip for ip, st in events if st == "FAIL"}
oks = {ip for ip, st in events if st == "OK"}
print("Compromised candidates:", sorted(fails & oks))
```

%% question q-alert-triage-check | choice
Which defensive principle best applies to **Alert Triage & False Positives**?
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

%% exercise ex-correlate | Correlate FAIL and OK
Print the sorted IPs that appear in both `failed_ips` and `success_ips`.
%% starter
failed_ips = {"198.51.100.14", "203.0.113.9"}
success_ips = {"10.0.0.5", "198.51.100.14"}
# Print sorted intersection
%% solution
failed_ips = {"198.51.100.14", "203.0.113.9"}
success_ips = {"10.0.0.5", "198.51.100.14"}
print(sorted(failed_ips & success_ips))
%% tests
expect_output("['198.51.100.14']")
check(calls("sorted"), "sorts result")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Separate real compromises from noisy scanners using correlation.
- **Red Team view:** Drowning analysts in low-fidelity alerts slows response when a real incident occurs.
- **Blue Team view:** Correlate failure bursts with subsequent successes to raise high-confidence alerts.
- Automated verification in Python turns manual security checks into repeatable controls.
