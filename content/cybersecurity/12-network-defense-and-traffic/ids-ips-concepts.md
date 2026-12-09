---
title: Intrusion Detection (IDS vs. IPS)
---
An **IDS** inspects a copy of traffic and raises alerts without slowing packets down. An **IPS** sits inline and can drop malicious traffic automatically—but a false positive can block legitimate users.

In this lesson you will examine how **Intrusion Detection (IDS vs. IPS)** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Attackers try to evade simple signature rules using encoding or splitting payloads across packets.
%% end

%% blueteam Blue Team · Defensive Engineering
Pair signature rules (known bad indicators) with behavioral anomaly detection (unusual volumes or destinations).
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
ss -tuln
```

Now run the live Python example below to see how security engineers automate this check:

```python run
signatures = ["/.env", "/wp-login.php", "../"]
req = "GET /.env HTTP/1.1"
print("IDS ALERT?", any(s in req for s in signatures))
```

%% question q-ids-ips-concepts-check | choice
Which defensive principle best applies to **Intrusion Detection (IDS vs. IPS)**?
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

%% exercise ex-ids-match | Match an IDS signature
Print `ALERT` if any item in `sigs` is a substring of `req`, else `CLEAN`.
%% starter
sigs = ["/.env", "../"]
req = "GET /index.html"
# Print ALERT or CLEAN
%% solution
sigs = ["/.env", "../"]
req = "GET /index.html"
print("ALERT" if any(s in req for s in sigs) else "CLEAN")
%% tests
expect_output("CLEAN")
check(calls("any"), "uses any()")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Compare passive alerting with inline blocking and tune false positives.
- **Red Team view:** Attackers try to evade simple signature rules using encoding or splitting payloads across packets.
- **Blue Team view:** Pair signature rules (known bad indicators) with behavioral anomaly detection (unusual volumes or destinations).
- Automated verification in Python turns manual security checks into repeatable controls.
