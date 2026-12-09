---
title: Safe API & JSON Handling
---
Modern SIEMs, cloud audit trails, and threat feeds exchange data in **JSON**. Using `.get()` with safe defaults prevents `KeyError` crashes when an event omits optional fields.

In this lesson you will examine how **Safe API & JSON Handling** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Malformed or deeply nested JSON payloads can crash naive parsers that assume every key is present.
%% end

%% blueteam Blue Team · Defensive Engineering
Use `json.loads()` inside `try/except json.JSONDecodeError` and validate expected types before acting on alert fields.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
grep Failed auth.log
```

Now run the live Python example below to see how security engineers automate this check:

```python run
import json
raw = '{"user": "admin", "severity": "high"}'
event = json.loads(raw)
print(event.get("user"), event.get("severity", "low"))
```

%% question q-json-telemetry-check | choice
Which defensive principle best applies to **Safe API & JSON Handling**?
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

%% exercise ex-json-high | Filter high-severity alerts
Parse `raw` JSON list and print the count of events with `severity == 'high'`.
%% starter
import json
raw = '[{"severity": "high"}, {"severity": "low"}, {"severity": "high"}]'
# Parse JSON and count high severity events
%% solution
import json
raw = '[{"severity": "high"}, {"severity": "low"}, {"severity": "high"}]'
print(sum(1 for e in json.loads(raw) if e.get("severity") == "high"))
%% tests
expect_output("2")
check(calls("loads"), "uses json.loads")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Parse JSON security feeds without trusting missing or unexpected keys.
- **Red Team view:** Malformed or deeply nested JSON payloads can crash naive parsers that assume every key is present.
- **Blue Team view:** Use `json.loads()` inside `try/except json.JSONDecodeError` and validate expected types before acting on alert fields.
- Automated verification in Python turns manual security checks into repeatable controls.
