---
title: Passive OSINT Concepts
---
**Passive reconnaissance** relies solely on public data—DNS records, certificate transparency logs, job postings, and public repositories—without touching target servers.

In this lesson you will examine how **Passive OSINT Concepts** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Forgotten staging subdomains (`dev.company.example`) often run outdated software with weaker controls than production.
%% end

%% blueteam Blue Team · Defensive Engineering
Defenders run continuous external attack-surface monitoring on their own domains to find and retire shadow IT first.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
dig lab-web-01.internal
```

Now run the live Python example below to see how security engineers automate this check:

```python run
hosts = ["www.lab.internal", "dev.lab.internal", "www.lab.internal"]
print(sorted(set(hosts)))
```

%% question q-passive-osint-concepts-check | choice
Which defensive principle best applies to **Passive OSINT Concepts**?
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

%% exercise ex-dedup-hosts | Deduplicate discovered hosts
Print the sorted unique hostnames from `raw_hosts`.
%% starter
raw_hosts = ["api.lab.internal", "web.lab.internal", "api.lab.internal"]
# Print sorted unique list
%% solution
raw_hosts = ["api.lab.internal", "web.lab.internal", "api.lab.internal"]
print(sorted(set(raw_hosts)))
%% tests
expect_output("['api.lab.internal', 'web.lab.internal']")
check(calls("set"), "deduplicates with set()")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Gather public context without sending a single packet to the target.
- **Red Team view:** Forgotten staging subdomains (`dev.company.example`) often run outdated software with weaker controls than production.
- **Blue Team view:** Defenders run continuous external attack-surface monitoring on their own domains to find and retire shadow IT first.
- Automated verification in Python turns manual security checks into repeatable controls.
