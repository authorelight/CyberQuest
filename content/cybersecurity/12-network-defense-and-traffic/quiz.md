---
title: Network Defense & Traffic Analysis: module quiz
pass: 70
---
Check your mastery of **Network Defense & Traffic Analysis**. Read each question carefully and use the explanations to reinforce both Red Team awareness and Blue Team engineering.

%% question q1 | choice
What is the primary goal of **Reading Traffic Summaries**?
%% choice correct
Spot port sweeps and unusual outbound connections in flow records.
%% choice
Skip documentation and test production systems without authorization
%% choice
Disable all security telemetry to maximize raw throughput
%% explain
Spot port sweeps and unusual outbound connections in flow records. Always operate within authorized scope and keep clear telemetry.
%% end

%% question q2 | choice
Which statement best reflects the Blue Team approach to **Firewall Policies & Default Deny**?
%% choice
Trust all client-supplied data as long as the UI hides restricted buttons
%% choice correct
Place specific blocks and narrow allow rules at the top, and end every chain with an explicit `DENY ALL`.
%% choice
Use blocklists only and skip server-side verification
%% explain
Place specific blocks and narrow allow rules at the top, and end every chain with an explicit `DENY ALL`.
%% end

%% question q3 | multi
Select every practice that strengthens security in **Network Defense & Traffic Analysis**.
%% choice correct
Verify controls automatically using repeatable Python checks
%% choice correct
Apply defense in depth and least privilege across layers
%% choice
Run intrusive scans against hosts outside your written Rules of Engagement
%% choice correct
Log relevant events clearly so anomalies can be investigated
%% explain
Authorized scope, automated verification, least privilege, and clear logging are core pillars of professional cybersecurity.
%% end

%% question q4 | predict
What does this short security check print?

```python
checks = [True, True, False]
print("PASS" if all(checks) else "FAIL")
```
%% answer
FAIL
%% explain
`all(checks)` returns `True` only when every single check passes. Because the third check is `False`, the expression evaluates to `FAIL`.
%% end

%% question q5 | fill
Fill in the blank so the script prints `SAFE` only when `risk` is less than `4`.

```python
risk = 2
print("SAFE" ___ risk < 4 else "REVIEW")
```
%% answer
if
%% expected
SAFE
%% explain
Python's conditional expression uses `value_if_true if condition else value_if_false`.
%% end

%% question q6 | choice
What is the main takeaway from **Spotting Exfiltration Patterns**?
%% choice
Security checks only need to run once a year manually
%% choice correct
Alert on outbound transfers exceeding baseline thresholds and on DNS queries with unusually long labels (> 40 characters).
%% choice
Security headers and access controls are optional on internal networks
%% explain
Alert on outbound transfers exceeding baseline thresholds and on DNS queries with unusually long labels (> 40 characters).
%% end
