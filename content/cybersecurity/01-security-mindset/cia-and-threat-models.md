---
title: CIA Triad & Threat Modeling
---
Every security decision protects at least one of three core properties: **Confidentiality** (only authorized parties can read data), **Integrity** (data cannot be altered without detection), and **Availability** (systems stay reachable when needed).

In this lesson you will examine how **CIA Triad & Threat Modeling** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Attackers rarely break strong encryption directly; they look for the weakest assumption around confidentiality, integrity, or availability—such as a misconfigured bucket or an unvalidated input.
%% end

%% blueteam Blue Team · Defensive Engineering
Defenders apply **defense in depth**, layering independent controls so a single mistake is detected quickly and contained before causing wide impact.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat scope.txt
```

Now run the live Python example below to see how security engineers automate this check:

```python run
pillar = "Integrity"
print(f"Protecting accuracy belongs to: {pillar}")
```

%% question q-cia-and-threat-models-check | choice
Which defensive principle best applies to **CIA Triad & Threat Modeling**?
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

%% exercise ex-cia-tag | Classify a CIA pillar
Print `Integrity` when a script checks for tampered files.
%% starter
# Print the CIA pillar that protects data from unauthorized changes
%% solution
print("Integrity")
%% tests
expect_output("Integrity")
check(calls("print"), "uses print()")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Learn the three pillars of information security and how defenders map threats before writing code.
- **Red Team view:** Attackers rarely break strong encryption directly; they look for the weakest assumption around confidentiality, integrity, or availability—such as a misconfigured bucket or an unvalidated input.
- **Blue Team view:** Defenders apply **defense in depth**, layering independent controls so a single mistake is detected quickly and contained before causing wide impact.
- Automated verification in Python turns manual security checks into repeatable controls.
