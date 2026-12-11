---
title: From Checks to a Findings Report
---
The triage bot can now read logs, pull indicators out of bulletins and rank alerts. Zainab is pleased, and also a little overwhelmed. "Three programs printing three different things is not a report. Every morning I want one page that says what is wrong, how bad it is, and where the proof is. And if one part breaks, I still want the rest."

That page is called a **findings report**, and it is how security work gets acted on. In this lesson you will give every check the same shape (a function that takes evidence and returns **findings**), run them all together without letting one failure stop the others, sort the results worst first and write the page to a file. You will also test the checks themselves, because a check that never fires is worse than no check at all: it makes people feel safe.

## What a finding looks like

A **finding** is one problem, written so that someone who was not there can act on it. Three parts are enough to start:

- **severity**: how bad it is, using the same words as the alerts (`low`, `medium`, `high`, `critical`)
- **title**: what is wrong, in one line
- **evidence**: where the proof is, so anyone can check it

In Python a finding is a dictionary with exactly those keys. Giving **every** finding the same keys is what lets one piece of code sort, count and print findings from any check.

```python run
finding = {"severity": "high",
           "title": "Database port open to the whole internet",
           "evidence": "sudo ufw status: 3306/tcp ALLOW IN Anywhere"}

print(f"[{finding['severity'].upper()}] {finding['title']}")
print(f"    Evidence: {finding['evidence']}")
```

`.upper()` returns the text in capital letters, which makes the severity stand out at the start of each line.

## A check is a function

A **check** takes evidence and returns a list of findings. An empty list means "this check found nothing". Here is the password-guessing check, using the SSH log from the first lesson:

%% file auth.log
Mar 12 08:58:01 web01 sshd[1201]: Accepted publickey for chidi from 10.10.0.7 port 51122 ssh2
Mar 12 09:02:14 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2
Mar 12 09:02:16 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2
Mar 12 09:02:19 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2
Mar 12 09:02:21 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2
Mar 12 09:02:24 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2
Mar 12 09:02:30 web01 sshd[1255]: Failed password for invalid user test from 203.0.113.45 port 40124 ssh2
Mar 12 09:02:33 web01 sshd[1255]: Failed password for invalid user oracle from 203.0.113.45 port 40124 ssh2
Mar 12 09:02:37 web01 sshd[1257]: Failed password for chidi from 203.0.113.45 port 40130 ssh2
Mar 12 09:03:02 web01 sshd[1260]: Failed password for invalid user admin from 203.0.113.46 port 51001 ssh2
Mar 12 09:05:40 web01 sshd[1290]: Failed password for emeka from 198.51.100.77 port 52211 ssh2
Mar 12 09:05:44 web01 sshd[1290]: Accepted password for emeka from 198.51.100.77 port 52211 ssh2
Mar 12 09:06:02 web01 sudo:    emeka : user NOT in sudoers ; TTY=pts/1 ; PWD=/home/emeka ; USER=root ; COMMAND=/bin/bash
Mar 12 09:10:11 web01 sshd[1301]: Accepted publickey for analyst from 10.10.0.5 port 50010 ssh2
%% end

```python run
from collections import Counter

def check_failed_logins(lines, limit=5):
    counts = Counter()
    for line in lines:
        if "Failed password" in line:
            counts[line.rsplit(" from ", 1)[1].split()[0]] += 1
    findings = []
    for ip, count in counts.items():
        if count >= limit:
            findings.append({"severity": "medium",
                             "title": f"Password guessing from {ip}",
                             "evidence": f"{count} failed logins in auth.log"})
    return findings

print(check_failed_logins(open("auth.log").read().splitlines()))
```

`limit=5` gives the parameter a **default value**: callers may leave it out, or pass another number to make the check stricter or looser. The **threshold** of five is a judgement call, and good reports say what it was.

Checks can read any kind of evidence. Here is the shop server's firewall, as `sudo ufw status` prints it:

```shell sim label="The shop server" host="web01"
sudo ufw status
```

```python run
STATUS = """Status: active

To                         Action      From
--                         ------      ----
22/tcp                     ALLOW IN    Anywhere
80/tcp                     ALLOW IN    Anywhere
443/tcp                    ALLOW IN    Anywhere
3306/tcp                   ALLOW IN    Anywhere
8080/tcp                   ALLOW IN    Anywhere"""

def check_firewall(status):
    findings = []
    for line in status.splitlines():
        parts = line.split()
        if parts and parts[0][0].isdigit() and parts[-1] == "Anywhere":
            port = int(parts[0].split("/")[0])
            if port not in (80, 443):
                findings.append({"severity": "high",
                                 "title": f"Port {port} open to the whole internet",
                                 "evidence": "ufw: " + " ".join(parts)})
    return findings

for finding in check_firewall(STATUS):
    print(finding["title"])
```

Only rule lines start with a digit, so `parts[0][0].isdigit()` skips the headings and the blank line (`parts and ...` first checks that the line is not empty). A shop's website should be open to everyone on ports 80 and 443; SSH, the database and Chidi's forgotten server should not.

%% question q-find-empty | choice
The firewall check returns an empty list for a server. What does that tell you?
%% choice
The server is secure
%% choice correct
This check ran and found none of the problems it looks for
%% choice
The check is broken
%% explain
A check only looks for what it was written to find. An empty list from the firewall check says nothing about passwords, files or anything else. Reports should list which checks ran, so readers know what "nothing found" covers.
%% end

## Running every check

Python functions are values, like numbers and text: you can store them in a list and call them later. That makes "run every check" a short loop. Each check is paired with the evidence it reads, and each runs inside `try`, so a broken check becomes a finding of its own instead of stopping the report:

```python run
def check_world_writable(paths):
    findings = []
    for path in paths:
        severity = "high" if path.endswith(".sh") else "medium"
        findings.append({"severity": severity, "title": f"Anyone can change {path}",
                         "evidence": "find / -perm -o+w -type f"})
    return findings

def check_env_file(status):
    if status == 200:
        return [{"severity": "high", "title": "The .env file can be downloaded",
                 "evidence": "curl -I http://shop.tundemart.internal/.env: 200 OK"}]
    return []

def check_backups(listing):
    return listing["backup.sh"]

writable = ["/tmp/.cache/update.sh", "/usr/local/bin/backup.sh"]
jobs = [(check_world_writable, writable), (check_env_file, 200), (check_backups, {})]

findings = []
for check, evidence in jobs:
    try:
        findings += check(evidence)
    except Exception as error:
        findings.append({"severity": "unknown", "title": f"Check {check.__name__} failed",
                         "evidence": repr(error)})

for finding in findings:
    print(f"{finding['severity']:<8} {finding['title']}")
```

The paths come from the lab's `find / -perm -o+w -type f` on the shop server, which lists every file anyone may change. A script anyone can edit is worse than a text file anyone can edit, because the script's contents will be **run**, so `.sh` files get `high`: `"high" if ... else "medium"` picks one of two values in a single line. `findings += ...` adds a check's whole list to the end of `findings`. `check.__name__` is the function's own name, and `except Exception` catches any kind of error. The broken backup check shows up as a finding marked `unknown`, which (as in the last lesson) ranks above everything, so somebody notices.

## Sorting and summarising

Readers want the worst first, and a one-line summary at the top. Sort with a **key function** that returns a pair: the rank (negative, so higher severities come first) and the title (so ties come out in alphabetical order):

```python run
from collections import Counter

RANK = {"low": 1, "medium": 2, "high": 3, "critical": 4}

def order(finding):
    return (-RANK.get(finding["severity"], 5), finding["title"])

findings = [
    {"severity": "medium", "title": "Password guessing from 203.0.113.45"},
    {"severity": "high", "title": "Port 3306 open to the whole internet"},
    {"severity": "high", "title": "Anyone can change /tmp/.cache/update.sh"},
    {"severity": "medium", "title": "sudo refused for emeka"},
]

counts = Counter()
for finding in findings:
    counts[finding["severity"]] += 1
print("Counts:", dict(counts))

for finding in sorted(findings, key=order):
    print(f"[{finding['severity'].upper()}] {finding['title']}")
```

Python compares pairs (and longer **tuples**) item by item: first the ranks, and only when those are equal, the titles. `dict(counts)` prints the counter as a plain dictionary; turning those counts into a tidy summary line, worst first, is part of this lesson's challenge.

%% question q-find-order | predict
What does this program print?

```python
RANK = {"medium": 2, "high": 3}
findings = [("medium", "B"), ("high", "C"), ("medium", "A")]

def order(finding):
    return (-RANK[finding[0]], finding[1])

print([finding[1] for finding in sorted(findings, key=order)])
```
%% answer
['C', 'A', 'B']
%% explain
The keys are `(-2, "B")`, `(-3, "C")` and `(-2, "A")`. Sorting from smallest puts `-3` first, so the high finding `C` leads; the two medium findings tie on `-2` and are ordered by title, `A` before `B`.
%% end

## Writing the report

A report people can open, forward and file is better than text that scrolls past. **Markdown**, the plain-text format with `#` headings and `|` tables, reads well as text and turns into a neat page in most tools:

```python run
findings = [
    {"severity": "high", "title": "Port 3306 open to the whole internet", "evidence": "ufw: 3306/tcp ALLOW IN Anywhere"},
    {"severity": "medium", "title": "Password guessing from 203.0.113.45", "evidence": "8 failed logins in auth.log"},
]

lines = ["# Morning security report: 12 March 2026", "",
         "| Severity | Finding | Evidence |", "| --- | --- | --- |"]
for finding in findings:
    lines.append(f"| {finding['severity'].upper()} | {finding['title']} | {finding['evidence']} |")

with open("report.md", "w") as report:
    report.write("\n".join(lines) + "\n")

print(open("report.md").read())
```

`open("report.md", "w")` opens a file for **writing**, creating it or replacing what was there, and `with` closes it when the indented lines finish. Here the file lives in this page's memory; on a server, the same code writes a real file that a scheduled job could email to Zainab every morning.

%% blueteam Evidence in every line
A finding without evidence starts an argument; a finding with evidence starts a fix. Name the file, command or alert behind each line, and keep the raw evidence somewhere safe.
%% end

## Testing the checks

How do you know a check works? Give it evidence where you **know** the answer. `assert` stops the program with an error when its condition is false, which makes it a quick way to write tests:

```python run
def check_failed_logins(lines, limit=5):
    counts = {}
    for line in lines:
        if "Failed password" in line:
            ip = line.rsplit(" from ", 1)[1].split()[0]
            counts[ip] = counts.get(ip, 0) + 1
    return [ip for ip, count in counts.items() if count >= limit]

bad = ["Failed password for root from 192.0.2.9 port 4022 ssh2"] * 6
quiet = ["Failed password for root from 192.0.2.9 port 4022 ssh2"] * 4
clean = ["Accepted publickey for chidi from 10.10.0.7 port 51122 ssh2"]

assert check_failed_logins(bad) == ["192.0.2.9"], "should catch six failures"
assert check_failed_logins(quiet) == [], "four failures are under the limit"
assert check_failed_logins(clean) == [], "a normal login is not an attack"
print("All three tests passed")
```

`["..."] * 6` makes a list holding the same line six times. Each `assert` checks one behaviour: it fires when it should, it stays quiet below the limit and it ignores normal activity. When someone changes the check next month, these three lines catch mistakes in a second.

%% redteam Living under the threshold
Attackers who expect a limit of five failed logins per address make four guesses from each of hundreds of addresses. Each address looks harmless; together they guess thousands of passwords. Checks that also count failures per **account** catch this.
%% end

## Your turn

%% exercise ex-find-line | Print a finding
`finding` holds one finding. Print it on one line as the severity in capitals inside square brackets, the title, and the evidence in round brackets.

```output
[HIGH] Exposed .env file (GET /.env returned 200)
```
%% starter
finding = {"severity": "high", "title": "Exposed .env file", "evidence": "GET /.env returned 200"}
# Print the finding on one line
%% solution
finding = {"severity": "high", "title": "Exposed .env file", "evidence": "GET /.env returned 200"}
print(f"[{finding['severity'].upper()}] {finding['title']} ({finding['evidence']})")
%% tests
expect_output("[HIGH] Exposed .env file (GET /.env returned 200)")
check("upper" in source(), "turns the severity into capitals with .upper()")
%% hint
`finding['severity'].upper()` gives `HIGH`.
%% hint
Build the line with an f-string. Inside an f-string written with double quotes, use single quotes for the keys: `f"[{finding['severity'].upper()}] ..."`.
%% end

%% exercise ex-find-sudo | Write a check
Write a check `check_sudo(lines)` that takes lines of the SSH log and returns a finding for each line containing `user NOT in sudoers`:

- `"severity"`: `"medium"`
- `"title"`: `"sudo refused for "` followed by the user, which is the sixth word of the line (index 5 after `split()`)
- `"evidence"`: the time, the third word of the line

For the attached log, the result is `[{"severity": "medium", "title": "sudo refused for emeka", "evidence": "09:06:02"}]`.
%% starter
def check_sudo(lines):
    # One finding for each refused sudo
    pass
%% solution
def check_sudo(lines):
    findings = []
    for line in lines:
        if "user NOT in sudoers" in line:
            words = line.split()
            findings.append({"severity": "medium", "title": "sudo refused for " + words[5], "evidence": words[2]})
    return findings
%% tests
log = open("auth.log").read().splitlines()
expect(check_sudo(log), [{"severity": "medium", "title": "sudo refused for emeka", "evidence": "09:06:02"}], "the attached log")
expect(check_sudo(log[:5]), [], "no refused sudo")
two = ["Mar 12 10:00:01 web01 sudo:    amara : user NOT in sudoers ; TTY=pts/2 ; PWD=/home/amara ; USER=root ; COMMAND=/bin/ls",
       "Mar 12 10:04:30 web01 sudo:    emeka : user NOT in sudoers ; TTY=pts/1 ; PWD=/home/emeka ; USER=root ; COMMAND=/bin/bash"]
expect(check_sudo(two), [{"severity": "medium", "title": "sudo refused for amara", "evidence": "10:00:01"}, {"severity": "medium", "title": "sudo refused for emeka", "evidence": "10:04:30"}], "two refusals")
%% hint
Loop over the lines and keep those that contain `"user NOT in sudoers"`.
%% hint
`words = line.split()` puts the time at `words[2]` and the user at `words[5]`. Append a dictionary with the three keys.
%% end

%% exercise ex-find-report | Challenge: the morning page
Write a function `report(findings)` that returns the report as a list of lines:

- the first line is `"Findings: "` followed by the count of each severity that occurs, worst first, such as `"Findings: 2 high, 1 medium"`; with no findings it is `"Findings: none"`
- then one line per finding, `"[HIGH] title"`, worst first (`critical`, `high`, `medium`, `low`), with equal severities in alphabetical order of title

For example, two high findings and one medium finding give three lines after the summary, the two high ones first.
%% starter
RANK = {"low": 1, "medium": 2, "high": 3, "critical": 4}

def report(findings):
    # A summary line, then the findings worst first
    pass
%% solution
RANK = {"low": 1, "medium": 2, "high": 3, "critical": 4}

def order(finding):
    return (-RANK[finding["severity"]], finding["title"])

def report(findings):
    if not findings:
        return ["Findings: none"]
    counts = {}
    for finding in findings:
        counts[finding["severity"]] = counts.get(finding["severity"], 0) + 1
    parts = [f"{counts[s]} {s}" for s in ["critical", "high", "medium", "low"] if s in counts]
    lines = ["Findings: " + ", ".join(parts)]
    for finding in sorted(findings, key=order):
        lines.append(f"[{finding['severity'].upper()}] {finding['title']}")
    return lines
%% tests
morning = [
    {"severity": "medium", "title": "Password guessing from 203.0.113.45", "evidence": "auth.log"},
    {"severity": "high", "title": "Port 3306 open to the whole internet", "evidence": "ufw"},
    {"severity": "high", "title": "Anyone can change /tmp/.cache/update.sh", "evidence": "find"},
]
expect(report(morning), ["Findings: 2 high, 1 medium", "[HIGH] Anyone can change /tmp/.cache/update.sh", "[HIGH] Port 3306 open to the whole internet", "[MEDIUM] Password guessing from 203.0.113.45"], "the morning's findings")
expect(report([]), ["Findings: none"], "a quiet morning")
mixed = [{"severity": "low", "title": "Old TLS version", "evidence": "x"}, {"severity": "critical", "title": "Malware running", "evidence": "y"}]
expect(report(mixed), ["Findings: 1 critical, 1 low", "[CRITICAL] Malware running", "[LOW] Old TLS version"], "critical and low")
%% hint
Handle the empty list first: `if not findings: return ["Findings: none"]`.
%% hint
Count each severity in a dictionary, then build the summary by looping over `["critical", "high", "medium", "low"]` and keeping those you counted.
%% hint
Sort with a key function that returns `(-RANK[finding["severity"]], finding["title"])`, then add one `"[SEVERITY] title"` line per finding.
%% end

## What you learned

- A **finding** is one problem with a **severity**, a **title** and **evidence**; giving every finding the same keys lets one piece of code handle them all.
- A **check** is a function: evidence in, a list of findings out. An empty list means "this check found nothing", not "secure".
- Functions are values: store checks in a list, run each inside `try`, and turn a crashing check into an `unknown` finding instead of losing the report.
- Sort findings with a key that returns a tuple, `(-rank, title)`, and start the report with a one-line summary.
- `open(name, "w")` with `with` writes a report file; **Markdown** tables read well everywhere.
- Test every check with `assert` on evidence where you know the answer, and watch for attackers who stay under your thresholds on purpose.
