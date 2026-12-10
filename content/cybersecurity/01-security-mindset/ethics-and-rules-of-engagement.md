---
title: Ethics, Law & Rules of Engagement
---
Ethical hacking is defined by **explicit written authorization** and **Rules of Engagement (RoE)**. Before running a single scan, a security professional verifies which hosts, IP ranges, and testing windows are approved.

In this lesson you will examine how **Ethics, Law & Rules of Engagement** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Without clear scope boundaries, even a well-intentioned check against a production host or third-party service can violate computer misuse laws or disrupt live users.
%% end

%% blueteam Blue Team · Defensive Engineering
Always automate scope checks in your tooling so out-of-scope targets are rejected before any request is sent.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat scope.txt
```

Now run the live Python example below to see how security engineers automate this check:

```python run
scope = {"lab-web-01.internal", "10.10.20.5"}
target = "lab-web-01.internal"
print("IN SCOPE" if target in scope else "BLOCKED")
```

%% question q-ethics-and-rules-of-engagement-check | choice
Which defensive principle best applies to **Ethics, Law & Rules of Engagement**?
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

%% exercise ex-scope-check | Verify authorized scope
Check whether `target` is in `allowed` and print `AUTHORIZED` or `BLOCKED`.
%% starter
allowed = {"lab-web-01.internal", "lab-api-01.internal"}
target = "prod-db.external"
# Print AUTHORIZED if target is in allowed, otherwise BLOCKED
%% solution
allowed = {"lab-web-01.internal", "lab-api-01.internal"}
target = "prod-db.external"
print("AUTHORIZED" if target in allowed else "BLOCKED")
%% tests
expect_output("BLOCKED")
check(uses("If", "IfExp"), "checks scope with a condition")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end


## Permission comes before technique

Imagine Amara is asked to assess a website for a local organisation. A colleague sends her a message saying, "The site belongs to us, so go ahead." That message is not enough. Amara needs to know who has authority to approve the work, which organisation and systems are included, what testing is allowed, and when the permission applies.

**Authorisation** is explicit permission from someone with the authority to grant it. A professional assessment records that permission before testing begins. Good intentions do not create permission, and technical access does not prove that an activity is authorised.

The written agreement should identify the systems in scope, excluded systems, approved dates and times, permitted techniques, emergency contacts, data-handling expectations and reporting process. If the work changes, the scope must be reviewed and approved again. A new host or service is not automatically included because it looks related to the original target.

```python run
scope = {"training-web-01", "training-api-01"}
target = "training-web-01"
print("IN SCOPE" if target in scope else "STOP")
```

The program checks membership in a set. In a real assessment, the scope record should come from an approved source and should be checked before any tool sends a request.

## Rules of Engagement are working instructions

**Rules of Engagement (RoE)** turn written authorisation into practical boundaries. They explain how the assessment will be carried out and what the team must do if something unexpected happens.

For example, an organisation may allow testing of a training website but exclude its payment provider. It may approve testing during a quiet maintenance window and prohibit actions that could interrupt service. The assessor needs to understand those limits before choosing a method.

A useful RoE document answers these questions:

- Which exact hosts, applications, accounts or networks are included?
- Which systems, people or third-party services are excluded?
- What dates, times and source addresses are approved?
- Which techniques are permitted, restricted or prohibited?
- Who can pause the work, and how should an urgent issue be reported?
- How will evidence be stored, protected and deleted?

The answers should be specific enough that two people can independently decide whether a proposed action is allowed. A phrase such as "test our network" is too broad to be a reliable boundary.

```python run
approved_targets = ["training-web-01", "training-api-01"]
excluded_targets = ["payroll-provider"]
target = "payroll-provider"
if target in excluded_targets:
    print("EXCLUDED")
elif target in approved_targets:
    print("IN SCOPE")
else:
    print("NOT APPROVED")
```

This example checks exclusions before approval. That order matters when an explicit exclusion must override a broad-looking allow-list.

## What happens when scope is unclear?

Stop and ask. Do not treat silence as permission, and do not continue because a deadline is approaching. Record the question, identify the person who can clarify it, and wait for written confirmation.

A scope check is also a safety control for automated tools. A script should reject an unrecognised target rather than assuming that it is acceptable. This does not replace professional judgement, but it prevents a common class of accidental mistakes.

```python run
targets = ["training-web-01", "unknown-host", "training-api-01"]
approved = {"training-web-01", "training-api-01"}
for item in targets:
    if item in approved:
        print(item, "approved")
    else:
        print(item, "blocked")
```

Notice that the program does not attempt to discover what the unknown host is. It reports the uncertainty and refuses to treat it as approved.

## Responsible disclosure and careful evidence

An assessment is not complete when a weakness is found. The finding must be documented and communicated through the agreed process. A useful report describes the affected asset, the evidence collected, the potential impact, the conditions required for the issue to occur and a practical recommendation.

Collect only the evidence needed to support the finding. Avoid copying real customer records or personal information when a harmless demonstration is sufficient. Store evidence in the approved location, restrict access and follow the agreed retention period.

**Responsible disclosure** means reporting a vulnerability to the appropriate owner in a careful and coordinated way. It is not permission to publish sensitive details immediately. Follow the organisation's disclosure process and any applicable legal requirements.

```python run
report_fields = ["asset", "evidence", "impact", "recommendation"]
for field in report_fields:
    print("Document:", field)
```

%% question q-roe-unclear-target | choice
Your approved list names two training hosts. A third host appears in a scan result, but the agreement does not mention it. What should you do?
%% choice
Test it because it appears to belong to the same organisation
%% choice correct
Pause work on that host and request written scope clarification
%% choice
Ask another learner to test it instead
%% explain
A related hostname is not proof of authorisation. Stop and obtain written confirmation from someone authorised to change the scope before testing the additional host.
%% end

## Your turn: practise the boundary

%% exercise ex-scope-multiple-targets | Check a list of targets
For each target, print APPROVED if it appears in allowed, otherwise print BLOCKED. Keep the original order.
%% starter
allowed = {"training-web-01", "training-api-01"}
targets = ["training-web-01", "payroll-provider", "training-api-01"]
# Print one decision for each target
%% solution
allowed = {"training-web-01", "training-api-01"}
targets = ["training-web-01", "payroll-provider", "training-api-01"]
for target in targets:
    print("APPROVED" if target in allowed else "BLOCKED")
%% tests
expect_output("APPROVED\nBLOCKED\nAPPROVED")
check(uses("For"), "checks every target")
%% hint
Use the same membership test as the live example.
%% hint
Loop through targets and print one decision inside the loop.
%% end

%% exercise ex-scope-exclusion-first | Respect an explicit exclusion
Print BLOCKED when target is in excluded, even if it also appears in allowed. Otherwise print APPROVED only when it is in allowed.
%% starter
allowed = {"training-web-01", "shared-service"}
excluded = {"shared-service"}
target = "shared-service"
# Check excluded before allowed
%% solution
allowed = {"training-web-01", "shared-service"}
excluded = {"shared-service"}
target = "shared-service"
if target in excluded:
    print("BLOCKED")
elif target in allowed:
    print("APPROVED")
else:
    print("BLOCKED")
%% tests
expect_output("BLOCKED")
check(uses("If"), "uses a condition")
%% hint
An explicit exclusion must take priority over a general approval.
%% hint
Test membership in excluded first.
%% end

## What you learned

- Understand written authorization, scope boundaries, and responsible disclosure.
- **Red Team view:** Without clear scope boundaries, even a well-intentioned check against a production host or third-party service can violate computer misuse laws or disrupt live users.
- **Blue Team view:** Always automate scope checks in your tooling so out-of-scope targets are rejected before any request is sent.
- Automated verification in Python turns manual security checks into repeatable controls.
