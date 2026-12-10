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


## Why the three pillars matter

Imagine Tunde runs a small shop and keeps customer orders, supplier details and payment records on a laptop. One afternoon, someone opens the customer list without permission. The information has been exposed, even if nobody changes it. That is a **confidentiality** problem.

Now imagine a faulty update changes the amount a customer owes from ₦18,500 to ₦185,000. The information is still private, but it is no longer accurate. That is an **integrity** problem. If the laptop stops working on a busy Saturday and nobody can check orders or confirm payments, the shop has an **availability** problem.

These examples show why the CIA triad is not three abstract words to memorise. It is a way to describe what has gone wrong and what a control needs to protect. A single incident can affect more than one pillar. A ransomware incident, for example, may prevent access to files and threaten the confidentiality of information copied before the files were locked.

A useful first step is to describe the asset, the unwanted event and the business impact. Avoid jumping straight to a tool or a product. A firewall may help with some network threats, but it will not correct an employee's mistaken spreadsheet formula.

\`\`\`python run
incident = "customer records exposed"
pillar = "Confidentiality"
print("Incident:", incident)
print("Affected pillar:", pillar)
\`\`\`

The labels in this example are assigned by the analyst. Python does not understand the incident automatically. The human still needs to investigate the facts and choose a defensible classification.

## Identify the asset before the threat

A **threat** is something that could cause harm. A **vulnerability** is a weakness that a threat could exploit. **Risk** considers the likelihood of that event and the impact if it happens. These terms are related, but they are not interchangeable.

For example, a lost laptop is a threat event. Leaving the laptop without disk encryption is a weakness that could make the event more damaging. The risk depends on what the laptop contains, how likely it is to be lost or stolen, and what safeguards are in place.

Start a threat discussion with an asset: customer records, a payment service, staff accounts or a backup. Then ask what could go wrong, which weakness might make it possible, and which CIA pillar would be affected. This keeps the discussion connected to real consequences rather than a long list of frightening technical terms.

\`\`\`python run
assets = ["customer records", "payment service", "backup files"]
for asset in assets:
    print("Review asset:", asset)
\`\`\`

Notice that the program repeats the same instruction for each item. The important security habit is the inventory: you cannot protect an asset that nobody knows exists.

A threat model is a structured way to think through these questions before an incident occurs. It does not predict every attack. It helps a team make its assumptions visible, decide what deserves attention and record why a control was selected.

## Match controls to the pillar

Controls should address the problem they are intended to reduce. Access permissions and encryption can support confidentiality. Checksums, version history and controlled change processes can help protect integrity. Backups, redundancy and recovery plans can improve availability.

No control is perfect. Encryption does not stop an authorised user from sending a file to the wrong person. A backup is not useful if nobody has tested whether it can be restored. A checksum can reveal that a file changed, but it does not tell you whether the change was malicious or accidental.

This is why security teams use **defence in depth**. It means placing more than one suitable safeguard around important assets. If one safeguard fails, another may prevent or reveal the damage. The controls should be independent enough to avoid sharing the same weakness.

\`\`\`python run
controls = {
    "Confidentiality": "access permissions",
    "Integrity": "change verification",
    "Availability": "tested backups"
}
for pillar, control in controls.items():
    print(pillar, ":", control)
\`\`\`

The dictionary connects each pillar to one example control. In a real design, a team would record several controls, owners and checks for each important asset.

## Use evidence, not assumptions

Threat modelling is not a guessing competition. A useful assessment records what is known, what is assumed and what still needs checking. If a team believes that only managers can view payroll records, it should verify the actual permissions rather than treating the policy document as proof.

A simple checklist can make this habit repeatable. The example below counts the checks that have been completed. It does not prove that the checks were designed well, but it makes incomplete work visible.

\`\`\`python run
checks = [True, True, False, True]
completed = sum(checks)
print("Completed:", completed)
print("Remaining:", len(checks) - completed)
\`\`\`

A count is a starting point, not a risk score. A team should not treat four small checks as equal to one critical control. Record the importance and evidence for each check separately.

%% question q-cia-evidence-check | choice
A team discovers that a backup exists, but nobody has tested restoring it. Which CIA pillar is most directly at risk?
%% choice
Confidentiality, because the backup must be encrypted
%% choice correct
Availability, because the team has not confirmed that it can recover the service
%% choice
Integrity, because every backup is automatically inaccurate
%% explain
A backup supports availability only when it can be restored when needed. Encryption may support confidentiality, and integrity checks may help establish whether the backup has changed, but neither proves that recovery will work.
%% end

## Your turn: extend the investigation

%% exercise ex-cia-multiple-incidents | Classify several incidents
Print one CIA pillar for each incident, in the same order: a private file is viewed without permission, a record is changed without approval, and a service becomes unreachable.
%% starter
incidents = ["viewed", "changed", "unreachable"]
# Print the matching CIA pillar for each incident
%% solution
incidents = ["viewed", "changed", "unreachable"]
pillars = {
    "viewed": "Confidentiality",
    "changed": "Integrity",
    "unreachable": "Availability"
}
for incident in incidents:
    print(pillars[incident])
%% tests
expect_output("Confidentiality\nIntegrity\nAvailability")
check(calls("print"), "prints the classifications")
check(uses("For"), "checks each incident")
%% hint
Match each event to the property it harms: secrecy, accuracy or access.
%% hint
Use a dictionary whose keys are the incident labels.
%% end

%% exercise ex-cia-control-match | Match a control to its purpose
Print the control that best supports availability in this list: access list, tested backup, change log.
%% starter
controls = ["access list", "tested backup", "change log"]
# Print the availability control
%% solution
controls = ["access list", "tested backup", "change log"]
print(controls[1])
%% tests
expect_output("tested backup")
check(calls("print"), "prints the selected control")
%% hint
Availability is about being able to use a service when it is needed.
%% hint
The backup is the second item in the list.
%% end

## What you learned

- Learn the three pillars of information security and how defenders map threats before writing code.
- **Red Team view:** Attackers rarely break strong encryption directly; they look for the weakest assumption around confidentiality, integrity, or availability—such as a misconfigured bucket or an unvalidated input.
- **Blue Team view:** Defenders apply **defense in depth**, layering independent controls so a single mistake is detected quickly and contained before causing wide impact.
- Automated verification in Python turns manual security checks into repeatable controls.
