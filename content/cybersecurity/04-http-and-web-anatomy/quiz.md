---
title: HTTP & Web Anatomy: module quiz
pass: 70
---
Check your mastery of **HTTP & Web Anatomy**. Read each question carefully and use the explanations to reinforce both Red Team awareness and Blue Team engineering.

%% question q1 | choice
What is the primary goal of **HTTP Methods & Status Codes**?
%% choice correct
Understand GET vs. POST and what 2xx, 3xx, 4xx, and 5xx responses reveal.
%% choice
Skip documentation and test production systems without authorization
%% choice
Disable all security telemetry to maximize raw throughput
%% explain
Understand GET vs. POST and what 2xx, 3xx, 4xx, and 5xx responses reveal. Always operate within authorized scope and keep clear telemetry.
%% end

%% question q2 | choice
Which statement best reflects the Blue Team approach to **Request & Response Headers**?
%% choice
Trust all client-supplied data as long as the UI hides restricted buttons
%% choice correct
Set baseline security headers globally at the reverse proxy or middleware layer so every route inherits them.
%% choice
Use blocklists only and skip server-side verification
%% explain
Set baseline security headers globally at the reverse proxy or middleware layer so every route inherits them.
%% end

%% question q3 | multi
Select every practice that strengthens security in **HTTP & Web Anatomy**.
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
What is the main takeaway from **Same-Origin Policy & CORS**?
%% choice
Security checks only need to run once a year manually
%% choice correct
Validate incoming `Origin` headers against an explicit server-side allowlist—never reflect untrusted origins.
%% choice
Security headers and access controls are optional on internal networks
%% explain
Validate incoming `Origin` headers against an explicit server-side allowlist—never reflect untrusted origins.
%% end
