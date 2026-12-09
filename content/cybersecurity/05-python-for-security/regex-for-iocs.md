---
title: Regex for Indicators (IOCs)
---
Regular expressions (`re`) let analysts pull **Indicators of Compromise (IOCs)**—such as IPv4 addresses, domains, or 64-character hex SHA-256 hashes—out of unstructured incident reports.

In this lesson you will examine how **Regex for Indicators (IOCs)** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Overly complex nested regexes can suffer from Regular Expression Denial of Service (ReDoS) on adversarial input.
%% end

%% blueteam Blue Team · Defensive Engineering
Keep regex patterns simple, anchored when validating, and avoid nested quantifiers like `(a+)+`.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
grep Failed auth.log
```

Now run the live Python example below to see how security engineers automate this check:

```python run
import re
note = "Alert from 198.51.100.14 targeting 10.10.20.5"
ips = re.findall(r"\b(?:\d{1,3}\.){3}\d{1,3}\b", note)
print(ips)
```

%% question q-regex-for-iocs-check | choice
Which defensive principle best applies to **Regex for Indicators (IOCs)**?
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

%% exercise ex-extract-ips | Extract IPv4 addresses
Use `re.findall` to extract all IPv4 addresses from `text` and print the list.
%% starter
import re
text = "Blocked 203.0.113.7 and 198.51.100.9"
# Extract IPv4 addresses
%% solution
import re
text = "Blocked 203.0.113.7 and 198.51.100.9"
print(re.findall(r"\b(?:\d{1,3}\.){3}\d{1,3}\b", text))
%% tests
expect_output("['203.0.113.7', '198.51.100.9']")
check(calls("findall"), "uses re.findall")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Extract IPv4 addresses and SHA-256 hashes from messy incident notes.
- **Red Team view:** Overly complex nested regexes can suffer from Regular Expression Denial of Service (ReDoS) on adversarial input.
- **Blue Team view:** Keep regex patterns simple, anchored when validating, and avoid nested quantifiers like `(a+)+`.
- Automated verification in Python turns manual security checks into repeatable controls.
