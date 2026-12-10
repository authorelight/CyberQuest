---
title: Safe Labs & Methodology
---
Professional security engineers test ideas in isolated sandboxes—never on live networks they do not own. In this course, your browser provides both a **simulated security terminal** and a **Python 3.14 (Pyodide) sandbox**.

In this lesson you will examine how **Safe Labs & Methodology** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
A repeatable methodology (Scope → Enumerate → Analyze → Verify → Report) prevents missed findings and accidental disruption.
%% end

%% blueteam Blue Team · Defensive Engineering
Document every command, timestamp, and observation clearly so another engineer can reproduce and verify your remediation.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat scope.txt
```

Now run the live Python example below to see how security engineers automate this check:

```python run
phases = ["Scope", "Enumerate", "Analyze", "Verify", "Report"]
for i, p in enumerate(phases, 1):
    print(f"{i}. {p}")
```

%% question q-lab-safety-and-tooling-check | choice
Which defensive principle best applies to **Safe Labs & Methodology**?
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

%% exercise ex-phase-list | Print assessment phases
Print the first and last phase of `phases` separated by ` -> `.
%% starter
phases = ["Scope", "Enumerate", "Analyze", "Verify", "Report"]
# Print: Scope -> Report
%% solution
phases = ["Scope", "Enumerate", "Analyze", "Verify", "Report"]
print(f"{phases[0]} -> {phases[-1]}")
%% tests
expect_output("Scope -> Report")
check(calls("print"), "uses print()")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end


## A safe environment is part of the method

A security lab should let you practise without placing real people, services or information at risk. The browser-based terminal in this course is simulated. It provides a controlled set of diagnostic commands and sample files. It is not a connection to the public internet or to your personal computer.

The Python environment is also isolated. It is useful for learning programming, checking logic and analysing sample data. It does not provide unrestricted access to the network or the operating system. These limits are intentional: a learning environment should make it possible to practise safely and repeatably.

Before starting any practical task, read its scope and instructions. Confirm that the target is part of the exercise, use only the supplied data, and stop if the environment behaves differently from what the lesson describes. Do not paste real passwords, customer information or private organisational data into a training exercise.

```python run
lab_rules = [
    "Use supplied targets only",
    "Use sample data",
    "Record observations",
    "Stop when scope is unclear"
]
for number, rule in enumerate(lab_rules, 1):
    print(number, rule)
```

The list gives a short pre-flight check. In a professional engagement, the approved Rules of Engagement provide the authoritative instructions.

## Follow a repeatable workflow

A structured assessment reduces missed steps. This course uses five broad phases: **Scope**, **Enumerate**, **Analyse**, **Verify** and **Report**.

Scope confirms permission and boundaries. Enumeration identifies the assets and services that are approved for review. Analysis considers what the observations mean and which risks may exist. Verification checks whether a suspected issue is real, using only permitted methods. Reporting explains the evidence, impact and recommended action.

The phases are not a licence to perform every possible test. Each activity must remain within the written authorisation. If verification would require an action that is not allowed, document the limitation and ask for approval rather than improvising.

```python run
phases = ["Scope", "Enumerate", "Analyse", "Verify", "Report"]
for phase in phases:
    print("Next phase:", phase)
```

A process is useful only when the team records what it did. Keep notes that another person can understand: the approved target, time, tool or command, result, interpretation and any follow-up action.

## Keep evidence useful and safe

Good notes separate observation from interpretation. "The server returned status 403" is an observation. "The server is secure" is a conclusion that the observation alone cannot support.

Record enough context to reproduce a harmless check, but do not collect more information than the assessment needs. Avoid storing secrets in notes. If a result contains personal or confidential information, follow the agreed evidence-handling process and restrict access.

```python run
observations = [
    "Approved host: training-web-01",
    "Check: review supplied response sample",
    "Result: access denied",
    "Next step: confirm expected role"
]
for note in observations:
    print(note)
```

A clear record helps another analyst review the finding. It also helps the system owner understand what needs to change and how the fix can be verified.

## Know when to stop

Stop the activity if the target is not in scope, the test begins to affect service availability, real personal data appears unexpectedly, or the instructions conflict. Preserve the relevant non-sensitive notes and contact the person named in the Rules of Engagement.

Do not try to solve an unexpected problem by increasing the intensity of a test. A safe assessment is judged by the quality of its evidence and recommendations, not by how much activity it generates.

```python run
stop_reasons = ["out-of-scope target", "unexpected personal data", "service disruption"]
for reason in stop_reasons:
    print("Pause and report:", reason)
```


A second important habit is to distinguish a tool's output from the conclusion you draw from it. A command may report that a port is open, but that does not prove that the service is vulnerable. A browser may display an access-denied page, but that does not prove that every protected route is correctly secured. Record the observation first, then explain what it does and does not establish.

When you are unsure, write down the uncertainty. A professional report can state that a question remains unverified and recommend a safe next step. Honest limits make a report more useful, not less valuable. They prevent readers from treating an assumption as a confirmed finding.

%% question q-lab-stop-condition | choice
During a practice task, a result suggests that the target may be a live third-party service rather than the supplied lab host. What is the correct response?
%% choice
Continue carefully because the first request has already been sent
%% choice correct
Stop, preserve the relevant notes and ask for scope clarification
%% choice
Try a different tool to confirm ownership
%% explain
An uncertain target is not authorised by default. Stop the activity and use the agreed contact to clarify scope before doing anything further.
%% end

## Your turn: build a safe checklist

%% exercise ex-lab-checklist | Print the workflow
Print each phase in order, with its position starting at 1.
%% starter
phases = ["Scope", "Enumerate", "Analyse", "Verify", "Report"]
# Print each phase with its number
%% solution
phases = ["Scope", "Enumerate", "Analyse", "Verify", "Report"]
for number, phase in enumerate(phases, 1):
    print(number, phase)
%% tests
expect_output("1 Scope\n2 Enumerate\n3 Analyse\n4 Verify\n5 Report")
check(uses("For"), "visits every phase")
%% hint
Use enumerate with a starting number of 1.
%% hint
Print the number and phase inside the loop.
%% end

%% exercise ex-lab-stop-flag | Decide whether to stop
Print STOP when scope is unclear. Otherwise print CONTINUE.
%% starter
scope_clear = False
# Print STOP or CONTINUE
%% solution
scope_clear = False
if scope_clear:
    print("CONTINUE")
else:
    print("STOP")
%% tests
expect_output("STOP")
check(uses("If"), "checks the scope flag")
%% hint
The variable records whether the scope is clear.
%% hint
Use an if statement and print STOP in the false branch.
%% end

## What you learned

- Practice using the simulated lab shell and Python sandbox safely.
- **Red Team view:** A repeatable methodology (Scope → Enumerate → Analyze → Verify → Report) prevents missed findings and accidental disruption.
- **Blue Team view:** Document every command, timestamp, and observation clearly so another engineer can reproduce and verify your remediation.
- Automated verification in Python turns manual security checks into repeatable controls.
