---
title: "Planning the Finish: From Notes to Findings"
---
It is Friday 13 March, 09:00. Yesterday began as an assessment and turned into an incident. The intruder is out, `web01` is waiting to be rebuilt, and Tunde has one question for you: "Are we safe now, and what do I do first?"

Zainab sets the deadline. The written report is due on Monday at 15:00, when you will take Tunde and Chidi through it, and the testing window closes at 17:00 that day. She confirms in writing that the weekend is not part of the window. That leaves about fourteen working hours and a notebook full of commands, files and half-finished thoughts. This module turns them into a professional result. This lesson plans the finish; Lesson 2 connects the evidence into one account of the fortnight; Lesson 3 writes the report for its two readers; Lesson 4 proves the fixes work and looks at where you go from here.

## The shape of every engagement

Security tests follow the same arc whoever runs them. NIST's guide to security testing (SP 800-115, 2008) names four phases: **planning**, **discovery**, **attack** and **reporting**. It also points out that reporting is not only the last step: it runs alongside the others, which is why you have kept notes with times since Thursday morning. Your week fits the arc:

| Phase | This week |
| --- | --- |
| Planning | the signed scope letter, the rules of engagement, the testing window (Module 1) |
| Discovery | the lab, the network, the web, cryptography, recon and the list of weaknesses (Modules 2 to 8) |
| Attack | careful, permitted proof: injection on a local copy, access tests with Zainab's test accounts, hardening checks (Modules 9 to 13) |
| Reporting | notes with times all week, the escalation at 09:22 (Module 14), and now the report |

One thing did not follow the plan: a real intruder. Rule 7, the emergency stop, exists for exactly that, and it worked. Read the two documents everything else rests on once more, because the report will quote them:

```shell sim label="Analyst workstation"
cat scope.txt
cat roe.txt
```

## Finding, observation or incident?

Your notes mix three different things, and the report keeps them apart.

- A **finding** is a weakness in an in-scope system, with evidence: SSH on `web01` accepts passwords from anywhere.
- An **observation** is something you noticed but were not allowed to test, usually because it is out of scope: the dispatch tablet in the open bay, the forgotten `staging-old` server.
- An **incident** is something that actually happened: the leaked orders, the forged price, Saturday's outage, Thursday's intrusion.

```python run
IN_SCOPE = {"web01", "staging", "db", "files"}

NOTES = [
    ("web01", "SSH accepts passwords from anywhere", False),
    ("web01", "A leaver's account is still active", False),
    ("dispatch tablet", "Signed in to the shop all day in an open bay", False),
    ("web01", "Price of rice changed by a forged request, 4 March", True),
    ("staging-old", "Forgotten server still online at 192.0.2.30", False),
    ("web01", "Intruder logged in as emeka, 12 March", True),
]

for system, note, happened in NOTES:
    if happened:
        kind = "incident"
    elif system in IN_SCOPE:
        kind = "finding"
    else:
        kind = "observation"
    print(f"{kind:12} {system:16} {note}")
```

`f"{kind:12}"` pads the text to 12 characters so the columns line up. An observation is written as what you saw, how you saw it without testing it, and what you recommend: usually that Tunde decides whether to bring it into scope next time.

%% redteam Out of scope is not out of reach
Attackers never read your scope letter. The tablet in the open bay, the forgotten server and the riders' phones are exactly the doors they look for, because nobody is watching them. That is why observations belong in the report, even though you did not test them.
%% end

%% question q-plan-kind | choice
While reading the shop's order log, you saw that the dispatch tablet is signed in to the shop all day as Emeka. The tablet itself is not in scope. How should it appear in the report?
%% choice correct
As an observation: what you saw and how, that you did not test the tablet, and a recommendation that Tunde decides whether to bring it into scope
%% choice
It should be left out, because it is out of scope
%% choice
Test the tablet quickly to confirm it, then report it as a finding
%% choice
As a critical finding against the tablet
%% explain
You may report what you saw from in-scope evidence, but you may not test what the letter excludes. An observation tells Tunde about the risk without breaking the rules he signed. (Emeka's still-active shop account is a separate finding, because the shop is in scope.)
%% end

## One finding per cause

Over the week the same weakness turned up again and again, from different directions. Chidi does not want three entries about SSH; he wants one, with every piece of evidence attached. So the report lists **one finding per cause**:

```python run
SIGHTINGS = [
    ("nmap -sV", "22/tcp open, OpenSSH 8.9p1", "ssh-passwords"),
    ("/etc/ssh/sshd_config", "PasswordAuthentication yes", "ssh-passwords"),
    ("auth.log", "09:05:44 Accepted password for emeka", "ssh-passwords"),
    ("curl -I", "/.env answers 200 OK", "env-exposed"),
    ("access.log", "09:03:12 GET /.env 200 from 203.0.113.45", "env-exposed"),
    ("ls -l", "update.sh is -rwxrwxrwx", "cron-script-writable"),
    ("/etc/crontab", "www-data runs /tmp/.cache/update.sh every 5 minutes", "cron-script-writable"),
    ("syslog", "09:10:00 CRON ran update.sh", "cron-script-writable"),
]

register = {}
for source, evidence, cause in SIGHTINGS:
    register.setdefault(cause, []).append(f"{source}: {evidence}")

print(len(SIGHTINGS), "sightings,", len(register), "findings")
for cause, evidence in register.items():
    print(cause)
    for line in evidence:
        print("   ", line)
```

`setdefault(cause, [])` returns the cause's list, creating an empty one the first time. Evidence only helps if nobody can claim it changed later, so before you write, record a fingerprint of every file you will cite (Module 6). If a copy is questioned in a month, its hash settles it.

```shell sim label="Analyst workstation"
ls -l evidence
sha256sum evidence/auth.log evidence/access.log evidence/flows.csv
```

## How bad is each one?

Module 8's CVSS score rates a weakness in general, for anyone who has it. The report also needs a **risk rating** for TundeMart: how likely the weakness is to be used here, and how much that would hurt this business. A common, simple method is a three-by-three grid. Likelihood and impact each go from 1 (low) to 3 (high), and their product sets the rating. One rule overrides the guesswork: if the weakness was used in a real incident, its likelihood is 3, because it already happened.

```python run
def rating(likelihood, impact, exploited=False):
    if exploited:
        likelihood = 3          # it already happened
    score = likelihood * impact
    if score == 9:
        return "Critical"
    if score >= 6:
        return "High"
    if score >= 3:
        return "Medium"
    return "Low"

FINDINGS = [
    ("A leaver's account is still active", 2, 3, True),
    ("Any customer can read any order", 3, 3, True),
    ("Old TLS versions accepted", 1, 2, False),
    ("Security headers missing", 2, 2, False),
    ("logviewer runs as root for anyone", 2, 3, False),
]

for title, likelihood, impact, exploited in FINDINGS:
    print(f"{rating(likelihood, impact, exploited):9}", title)
```

`exploited=False` gives the argument a default value, so a caller can leave it out. Ratings are judgements, so the report explains how they were made: two people using the same grid on the same facts should get the same answer.

%% question q-plan-rating | predict
What does this print?

```python
def rating(likelihood, impact, exploited=False):
    if exploited:
        likelihood = 3
    score = likelihood * impact
    return "Critical" if score == 9 else "High" if score >= 6 else "Medium" if score >= 3 else "Low"

print(rating(1, 3, exploited=True), rating(2, 2))
```
%% answer
Critical Medium
%% explain
The first weakness was used, so its likelihood becomes 3, and 3 times 3 is 9: Critical. The second scores 2 times 2, which is 4: Medium.
%% end

## Evidence, or it stays out

Every finding needs at least one piece of evidence that someone else can check: a file and the line in it, or a command and what it printed. Something you were told is a lead, not evidence. Find the gaps while there is still time to fill them:

```python run
REGISTER = {
    "F-01 A leaver's account is still active": [
        ("file", "auth.log 09:05:44 Accepted password for emeka"),
        ("command", "grep -v nologin /etc/passwd: emeka has /bin/bash")],
    "F-02 Any customer can read any order": [
        ("file", "orders-api.log: user 5127 read 20 orders it did not own"),
        ("command", "curl as test-a reads test-b's order 10562")],
    "F-03 Staging uses the shop's database password": [],
    "F-04 The file server allows anonymous FTP": [
        ("told", "Amara read it in a forum post")],
}

for finding, evidence in REGISTER.items():
    checkable = [what for kind, what in evidence if kind in ("file", "command")]
    status = f"{len(checkable)} checkable" if checkable else "RETEST, or leave it out"
    print(f"{finding:48} {status}")
```

`[what for kind, what in evidence if ...]` keeps only the evidence that passes the test. F-03 and F-04 might well be true, but until you have checked them inside the rules, they stay out of the report. On Monday you would rather say less and be right about all of it.

## Fourteen hours

Plan the time that is left. List each task with a priority and an estimate in hours, then fill the hours in priority order:

```python run
TASKS = [
    (1, 3, "write the report"),
    (1, 2, "retest the findings that lack evidence"),
    (1, 1, "hash and hand over the evidence"),
    (1, 2, "rehearse the debrief with Zainab"),
    (2, 3, "test files.tundemart.internal beyond a port scan"),
    (2, 2, "check staging for the shop's weaknesses"),
    (3, 4, "review the database server's settings"),
]

hours_left = 8 + 6          # Friday 09:00 to 17:00, Monday 09:00 to 15:00
planned, not_done = [], []
for priority, hours, task in sorted(TASKS):
    if hours <= hours_left:
        planned.append(task)
        hours_left -= hours
    else:
        not_done.append(task)

print("planned:", planned)
print("hours to spare:", hours_left)
print("not done:", not_done)
```

`sorted(TASKS)` sorts the tuples by their first item, then their second, so priority 1 comes first and, within it, the shortest tasks. The database server's settings do not fit. That is no failure, as long as the report says so: a **limitations** section that lists what was not tested stops anyone reading "no findings" as "no problems".

%% blueteam Write down what you did not test
A report that says nothing about the database server lets Tunde believe it was checked and found clean. Name every in-scope system, say how far you tested each one, and recommend the next test. Honest limits are part of a professional report.
%% end

## Check your own conduct

Before a report goes out, check that the work behind it kept the rules. Amara worked alongside you on Thursday, and her command log needs a look: a report built on work outside the scope or the window can embarrass the client and the tester.

```python run
IN_SCOPE = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}

AMARA = [
    ("12 Mar 09:40", "10.10.0.21", "nmap -sV"),
    ("12 Mar 11:05", "10.10.0.12", "nmap -sV"),
    ("12 Mar 14:30", "10.10.0.22", "curl -I"),
    ("12 Mar 18:10", "10.10.0.41", "nmap -p 21,445,3389"),
]

for when, target, command in AMARA:
    clock = when[-5:]
    problems = []
    if target not in IN_SCOPE:
        problems.append("outside the scope")
    if not "09:00" <= clock < "17:00":
        problems.append("outside the window")
    if problems:
        print(when, target, command, "->", " and ".join(problems))
```

`when[-5:]` takes the last five characters, the time. Times written `HH:MM` compare correctly as text, so `"09:00" <= clock < "17:00"` checks the window. At 11:05 the two digits she nearly swapped at 08:55 that morning swapped after all, and this time nobody was looking over her shoulder: `10.10.0.12` is Zainab's phone, and staff phones are out of scope. The 18:10 scan ran after the window closed. Neither did any harm, but both break the rules Tunde signed. Amara tells Zainab today, both go in the report's record of work, and Zainab decides whether anyone else needs to know. Owning a mistake quickly is how a tester keeps a client's trust.

%% question q-plan-amara | choice
Amara's log shows she scanned `10.10.0.12`, Zainab's phone, by mistake on Thursday. What should happen now?
%% choice correct
She tells Zainab today, and the report's record of work includes it
%% choice
Delete the line, so the report looks clean
%% choice
Nothing: the phone was not harmed
%% choice
Scan the phone again properly, inside the window
%% explain
Testers make mistakes; what matters is what happens next. Telling the client at once and recording it honestly keeps their trust. Hiding it breaks rule 6 (write down every command) and, if it comes out later, ends the engagement and the tester's reputation.
%% end

## Your turn

%% exercise ex-plan-rating | Rate a finding
Write `rating(likelihood, impact, exploited)` from the lesson. Likelihood and impact are whole numbers from 1 to 3. If `exploited` is `True`, use 3 for the likelihood. Return `"Critical"` for a score of 9, `"High"` for 6 or more, `"Medium"` for 3 or more and `"Low"` below that.
%% starter
def rating(likelihood, impact, exploited):
    # An exploited weakness has likelihood 3
    score = likelihood * impact
    return "Low"
%% solution
def rating(likelihood, impact, exploited):
    if exploited:
        likelihood = 3
    score = likelihood * impact
    if score == 9:
        return "Critical"
    if score >= 6:
        return "High"
    if score >= 3:
        return "Medium"
    return "Low"
%% tests
expect(rating(3, 3, False), "Critical", "certain and severe")
expect(rating(1, 3, True), "Critical", "used in the incident")
expect(rating(2, 3, False), "High", "likely and severe")
expect(rating(3, 2, False), "High", "a score of 6 the other way round")
expect(rating(1, 3, False), "Medium", "unlikely but severe")
expect(rating(2, 1, True), "Medium", "used, but minor")
expect(rating(1, 2, False), "Low", "unlikely and minor")
%% hint
Set `likelihood` to 3 first when `exploited` is true; the multiplication then uses the new value.
%% hint
Test from the top: `if score == 9`, then `if score >= 6`, then `if score >= 3`. A `return` ends the function, so the order does the work.
%% end

%% exercise ex-plan-fit | Fit the work into the hours
Write `fit(tasks, hours)`. Each task is a tuple `(priority, hours_needed, name)`. Go through the tasks in sorted order (priority, then hours, then name) and plan each one that still fits in the hours left. Return a tuple of two lists of names, `(planned, not_done)`, both in that sorted order. A task that does not fit is skipped, and a later, smaller task can still fit.
%% starter
def fit(tasks, hours):
    planned, not_done = [], []
    for priority, needed, name in sorted(tasks):
        pass
    return planned, not_done
%% solution
def fit(tasks, hours):
    planned, not_done = [], []
    for priority, needed, name in sorted(tasks):
        if needed <= hours:
            planned.append(name)
            hours -= needed
        else:
            not_done.append(name)
    return planned, not_done
%% tests
TASKS = [(1, 3, "write the report"), (1, 2, "retest the findings that lack evidence"),
         (1, 1, "hash and hand over the evidence"), (1, 2, "rehearse the debrief with Zainab"),
         (2, 3, "test files.tundemart.internal beyond a port scan"), (2, 2, "check staging for the shop's weaknesses"),
         (3, 4, "review the database server's settings")]
planned, not_done = fit(TASKS, 14)
expect(not_done, ["review the database server's settings"], "fourteen hours")
expect(planned[0], "hash and hand over the evidence", "priority 1, shortest first")
expect(len(planned), 6, "six tasks fit")
expect(fit(TASKS, 0), ([], [name for p, h, name in sorted(TASKS)]), "no time at all")
expect(fit([(1, 5, "big"), (2, 1, "small")], 3), (["small"], ["big"]), "a smaller task still fits")
expect(fit([], 8), ([], []), "nothing to do")
%% hint
`sorted(tasks)` already gives the right order. Keep a running total by subtracting each planned task's hours from `hours`.
%% hint
Use `else:` to put a task that does not fit into `not_done`, and carry on with the loop: do not stop at the first task that fails to fit.
%% end

%% exercise ex-plan-audit | Audit a command log
Write `audit(log, scope, start, end)`. `log` is a list of `(when, target, command)` tuples, where `when` ends in a time such as `"12 Mar 11:05"`. `scope` is a set of addresses, and `start` and `end` are times such as `"09:00"` and `"17:00"`; a command is inside the window if `start <= time < end`. Return one string per problem command, in log order: `"WHEN TARGET: outside the scope"`, `"... outside the window"` or `"... outside the scope and the window"`.
%% starter
def audit(log, scope, start, end):
    problems = []
    for when, target, command in log:
        clock = when[-5:]
        # Collect the reasons, then add one string if there are any
    return problems
%% solution
def audit(log, scope, start, end):
    problems = []
    for when, target, command in log:
        clock = when[-5:]
        reasons = []
        if target not in scope:
            reasons.append("the scope")
        if not start <= clock < end:
            reasons.append("the window")
        if reasons:
            problems.append(f"{when} {target}: outside " + " and ".join(reasons))
    return problems
%% tests
SCOPE = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}
AMARA = [("12 Mar 09:40", "10.10.0.21", "nmap -sV"), ("12 Mar 11:05", "10.10.0.12", "nmap -sV"),
         ("12 Mar 14:30", "10.10.0.22", "curl -I"), ("12 Mar 18:10", "10.10.0.41", "nmap -p 21,445,3389")]
expect(audit(AMARA, SCOPE, "09:00", "17:00"), ["12 Mar 11:05 10.10.0.12: outside the scope",
                                              "12 Mar 18:10 10.10.0.41: outside the window"], "Amara's Thursday")
expect(audit([("13 Mar 08:59", "10.10.0.1", "ping")], SCOPE, "09:00", "17:00"),
       ["13 Mar 08:59 10.10.0.1: outside the scope and the window"], "both at once")
expect(audit([("13 Mar 17:00", "10.10.0.21", "curl -I")], SCOPE, "09:00", "17:00"),
       ["13 Mar 17:00 10.10.0.21: outside the window"], "17:00 is already outside")
expect(audit([("13 Mar 09:00", "10.10.0.21", "curl -I")], SCOPE, "09:00", "17:00"), [], "09:00 is inside")
expect(audit([], SCOPE, "09:00", "17:00"), [], "an empty log")
%% hint
Collect the reasons for one command in a list: add `"the scope"` if the target is not in `scope`, and `"the window"` if the time is not between `start` and `end`.
%% hint
`" and ".join(reasons)` gives `"the scope and the window"` when both apply; put `"outside "` in front of it.
%% end

## What you learned

- Every engagement follows planning, discovery, attack and reporting, and reporting runs alongside the rest.
- Keep **findings** (in-scope weaknesses with evidence), **observations** (seen but not tested) and **incidents** (things that happened) apart.
- Write one finding per cause, with every sighting as evidence, and hash the files you cite.
- Rate risk for this business with likelihood times impact; a weakness that was used has likelihood 3.
- Leave out anything without checkable evidence, and list what you did not test in a **limitations** section.
- Audit your own team's work against the scope and the window, and report mistakes at once.
