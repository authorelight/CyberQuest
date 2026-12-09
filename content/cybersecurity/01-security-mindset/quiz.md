---
title: The Security Mindset: module quiz
pass: 70
---
Check your mastery of **The Security Mindset**. Read each question carefully and use the explanations to reinforce both Red Team awareness and Blue Team engineering.

%% question q1 | choice
What is the primary goal of **CIA Triad & Threat Modeling**?
%% choice correct
Learn the three pillars of information security and how defenders map threats before writing code.
%% choice
Skip documentation and test production systems without authorization
%% choice
Disable all security telemetry to maximize raw throughput
%% explain
Learn the three pillars of information security and how defenders map threats before writing code. Always operate within authorized scope and keep clear telemetry.
%% end

%% question q2 | choice
Which statement best reflects the Blue Team approach to **Ethics, Law & Rules of Engagement**?
%% choice
Trust all client-supplied data as long as the UI hides restricted buttons
%% choice correct
Always automate scope checks in your tooling so out-of-scope targets are rejected before any request is sent.
%% choice
Use blocklists only and skip server-side verification
%% explain
Always automate scope checks in your tooling so out-of-scope targets are rejected before any request is sent.
%% end

%% question q3 | multi
Select every practice that strengthens security in **The Security Mindset**.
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
What is the main takeaway from **Safe Labs & Methodology**?
%% choice
Security checks only need to run once a year manually
%% choice correct
Document every command, timestamp, and observation clearly so another engineer can reproduce and verify your remediation.
%% choice
Security headers and access controls are optional on internal networks
%% explain
Document every command, timestamp, and observation clearly so another engineer can reproduce and verify your remediation.
%% end
