---
title: Containment & Postmortems
---
During an active incident: **Contain** (isolate the host or revoke compromised sessions without wiping memory/logs), **Eradicate** (patch the root cause), **Recover** (restore from clean backups), and hold a **blameless postmortem**.

In this lesson you will examine how **Containment & Postmortems** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Wiping a server immediately before capturing logs destroys the evidence needed to know how the attacker entered.
%% end

%% blueteam Blue Team · Defensive Engineering
Revoke stolen credentials and block attacker IPs first, preserve forensic logs, then rebuild cleanly from verified images.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat auth.log
```

Now run the live Python example below to see how security engineers automate this check:

```python run
steps = ["Prepare", "Detect", "Contain", "Eradicate", "Recover"]
print(" -> ".join(steps))
```

%% question q-containment-and-postmortems-check | choice
Which defensive principle best applies to **Containment & Postmortems**?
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

%% exercise ex-ir-order | Order IR phases
Print the 3rd phase (`Contain`) from `steps`.
%% starter
steps = ["Prepare", "Detect", "Contain", "Eradicate", "Recover"]
# Print the Containment phase
%% solution
steps = ["Prepare", "Detect", "Contain", "Eradicate", "Recover"]
print(steps[2])
%% tests
expect_output("Contain")
check(calls("print"), "prints Contain")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Contain first, preserve evidence, eradicate root cause, and learn without blame.
- **Red Team view:** Wiping a server immediately before capturing logs destroys the evidence needed to know how the attacker entered.
- **Blue Team view:** Revoke stolen credentials and block attacker IPs first, preserve forensic logs, then rebuild cleanly from verified images.
- Automated verification in Python turns manual security checks into repeatable controls.
