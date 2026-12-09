---
title: High-Level Attack Lifecycle
---
Frameworks like **MITRE ATT&CK** organize adversary behavior into clear tactics—Initial Access, Execution, Persistence, Privilege Escalation, Lateral Movement, and Exfiltration—giving defenders a shared vocabulary.

In this lesson you will examine how **High-Level Attack Lifecycle** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Stopping an intrusion at any early stage prevents data loss at the final stage.
%% end

%% blueteam Blue Team · Defensive Engineering
Map each detection rule to a tactic so you can see where your monitoring has blind spots.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat auth.log
```

Now run the live Python example below to see how security engineers automate this check:

```python run
tactics = ["Initial Access", "Execution", "Persistence", "Exfiltration"]
print("Stages tracked:", len(tactics))
```

%% question q-attack-lifecycle-check | choice
Which defensive principle best applies to **High-Level Attack Lifecycle**?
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

%% exercise ex-map-tactic | Map event to tactic
Print `Persistence` for a new unauthorized cron job.
%% starter
event_map = {"phish": "Initial Access", "cron": "Persistence"}
# Print the tactic for "cron"
%% solution
event_map = {"phish": "Initial Access", "cron": "Persistence"}
print(event_map["cron"])
%% tests
expect_output("Persistence")
check(calls("print"), "prints tactic")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Recognize Initial Access, Execution, Persistence, and Exfiltration.
- **Red Team view:** Stopping an intrusion at any early stage prevents data loss at the final stage.
- **Blue Team view:** Map each detection rule to a tactic so you can see where your monitoring has blind spots.
- Automated verification in Python turns manual security checks into repeatable controls.
