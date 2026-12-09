---
title: Reading Traffic Summaries
---
Network flow logs summarize who talked to whom, on which port, and how many bytes moved. Even without decrypting TLS payloads, flow metadata reveals scans and beaconing.

In this lesson you will examine how **Reading Traffic Summaries** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
A single external IP touching 50 distinct destination ports in 10 seconds is a classic horizontal/vertical port scan.
%% end

%% blueteam Blue Team · Defensive Engineering
Count distinct destination ports per source IP in sliding time windows to trigger scan alerts.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
ss -tuln
```

Now run the live Python example below to see how security engineers automate this check:

```python run
flows = [("198.51.100.14", 22), ("198.51.100.14", 80), ("198.51.100.14", 443)]
unique_ports = {p for ip, p in flows if ip == "198.51.100.14"}
print("Distinct ports:", len(unique_ports))
```

%% question q-reading-traffic-summaries-check | choice
Which defensive principle best applies to **Reading Traffic Summaries**?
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

%% exercise ex-scan-ports | Count distinct ports per IP
Print the number of unique destination ports in `ports`.
%% starter
ports = [22, 80, 443, 80, 8080]
# Print count of unique ports
%% solution
ports = [22, 80, 443, 80, 8080]
print(len(set(ports)))
%% tests
expect_output("4")
check(calls("set"), "uses set()")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Spot port sweeps and unusual outbound connections in flow records.
- **Red Team view:** A single external IP touching 50 distinct destination ports in 10 seconds is a classic horizontal/vertical port scan.
- **Blue Team view:** Count distinct destination ports per source IP in sliding time windows to trigger scan alerts.
- Automated verification in Python turns manual security checks into repeatable controls.
