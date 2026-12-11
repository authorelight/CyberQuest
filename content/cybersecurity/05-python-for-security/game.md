---
title: Log Triage Bot
engine: judge
---
Welcome to **Log Triage Bot**. Every morning, TundeMart's bot reads the overnight evidence and tells a person what to look at first. Each level teaches it one skill: reading a log line, finding the real address, spotting fingerprints, reading alerts, matching indicators, grouping incidents and catching bursts of guessing. The last level puts them together into the morning triage. Your program is tested on several inputs, some of them hidden, so make it work in general and not only for the examples.

%% level l1 | What happened?
Read one line of the SSH log and print `FAILED` for a `Failed password` line, `ACCEPTED` for an `Accepted` line, and `OTHER` for anything else.

Look at the **message**, the part after the program name: `line.split(maxsplit=5)[5]`.
%% config
mode: io
par: 7
%% in A password guess
Mar 12 09:02:19 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2
%% out
FAILED
%% in Emeka's login
Mar 12 09:05:44 web01 sshd[1290]: Accepted password for emeka from 198.51.100.77 port 52211 ssh2
%% out
ACCEPTED
%% in hidden A refused sudo
Mar 12 09:06:02 web01 sudo:    emeka : user NOT in sudoers ; TTY=pts/1 ; PWD=/home/emeka ; USER=root ; COMMAND=/bin/bash
%% out
OTHER
%% in hidden A key login
Mar 12 09:10:11 web01 sshd[1301]: Accepted publickey for analyst from 10.10.0.5 port 50010 ssh2
%% out
ACCEPTED
%% in hidden A user name chosen to confuse
Mar 12 09:30:02 web01 sshd[1330]: Failed password for invalid user Accepted from 203.0.113.52 port 41000 ssh2
%% out
FAILED
%% starter
# Read a log line and print FAILED, ACCEPTED or OTHER
%% solution
message = input().split(maxsplit=5)[5]
if message.startswith("Failed password"):
    print("FAILED")
elif message.startswith("Accepted"):
    print("ACCEPTED")
else:
    print("OTHER")
%% hint
`input().split(maxsplit=5)[5]` is the message, the free text at the end of the line.
%% hint
Test how the message **starts** with `startswith()`, so a user name like `Accepted` further along cannot fool you.
%% end

%% level l2 | The real address
Read one log line and print the address that follows the **last** ` from `, or `NONE` if the line has no ` from ` at all.

The user name is chosen by the attacker and may contain ` from ` itself, so split at the last one: `rsplit(" from ", 1)`.
%% config
mode: io
par: 5
%% in A password guess
Mar 12 09:02:14 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2
%% out
203.0.113.45
%% in No address on this line
Mar 12 09:06:02 web01 sudo:    emeka : user NOT in sudoers ; TTY=pts/1 ; PWD=/home/emeka ; USER=root ; COMMAND=/bin/bash
%% out
NONE
%% in hidden A user name made to look like Chidi's laptop
Mar 12 09:20:01 web01 sshd[1400]: Failed password for invalid user x from 10.10.0.7 from 203.0.113.99 port 4022 ssh2
%% out
203.0.113.99
%% in hidden Chidi's real login
Mar 12 08:58:01 web01 sshd[1201]: Accepted publickey for chidi from 10.10.0.7 port 51122 ssh2
%% out
10.10.0.7
%% starter
# Print the address after the last " from ", or NONE
%% solution
line = input()
if " from " in line:
    print(line.rsplit(" from ", 1)[1].split()[0])
else:
    print("NONE")
%% hint
Check `" from " in line` first, so lines without it print `NONE`.
%% hint
`line.rsplit(" from ", 1)[1]` is everything after the last ` from `; its first word is the address.
%% end

%% level l3 | Fingerprint finder
Read one line of text and print every SHA-256 fingerprint in it, one per line, in lower case. Print `NONE` if there are none.

A fingerprint is exactly 64 hexadecimal characters. Bulletins sometimes write them in capitals, so make the text lower case before searching.
%% config
mode: io
par: 3
%% in The bulletin's malware
x.sh SHA-256: 4c4602e34c20524416193fa3abeb583764a1fee29ddfbd6e2af18ed7b10c1b1e
%% out
4c4602e34c20524416193fa3abeb583764a1fee29ddfbd6e2af18ed7b10c1b1e
%% in A session ID is not a fingerprint
session=7c1f9e04a2b86d35f0e1c7a9b4d25e68 for amara
%% out
NONE
%% in hidden Two fingerprints, one in capitals
dropper A3F1C2D4E5B6978877665544332211FFEEDDCCBBAA99887766554433221100AB then 4c4602e34c20524416193fa3abeb583764a1fee29ddfbd6e2af18ed7b10c1b1e
%% out
a3f1c2d4e5b6978877665544332211ffeeddccbbaa99887766554433221100ab
4c4602e34c20524416193fa3abeb583764a1fee29ddfbd6e2af18ed7b10c1b1e
%% in hidden Too long to be SHA-256
4c4602e34c20524416193fa3abeb583764a1fee29ddfbd6e2af18ed7b10c1b1e99
%% out
NONE
%% starter
import re

# Print each SHA-256 fingerprint, or NONE
%% solution
import re
found = re.findall(r"\b[a-f0-9]{64}\b", input().lower())
print("\n".join(found) if found else "NONE")
%% hint
`re.findall(r"\b[a-f0-9]{64}\b", text.lower())` finds every fingerprint; the `\b` edges stop longer runs matching.
%% hint
`"\n".join(found)` puts each item on its own line. An empty list counts as false, so `... if found else "NONE"` handles the empty case.
%% end

%% level l4 | Read an alert
Read one alert written as JSON on a single line. Print its `id` and its severity in lower case, separated by a space. If the severity is missing or is not text, print `unknown` instead. If the id is missing, print `?`.

For example, `{"id": "B-1", "severity": "HIGH"}` gives `B-1 high`.
%% config
mode: io
par: 4
%% in A tidy alert
{"id": "A-1003", "time": "09:05:44", "rule": "Login from unusual network", "src": "198.51.100.77", "severity": "high"}
%% out
A-1003 high
%% in Shouting
{"id": "B-1", "severity": "HIGH", "src": "203.0.113.45"}
%% out
B-1 high
%% in hidden No severity
{"id": "B-2"}
%% out
B-2 unknown
%% in hidden A null severity and no id
{"severity": null, "src": 42}
%% out
? unknown
%% in hidden A number where text should be
{"id": "B-7", "severity": 3}
%% out
B-7 unknown
%% starter
import json

# Print the id and the lower-case severity, or unknown
%% solution
import json
alert = json.loads(input())
severity = alert.get("severity")
print(alert.get("id", "?"), severity.lower() if isinstance(severity, str) else "unknown")
%% hint
`json.loads(input())` gives a dictionary. Use `.get()` so missing keys do not crash the bot.
%% hint
Only call `.lower()` when `isinstance(severity, str)` is true; otherwise print `unknown`.
%% end

%% level l5 | Known bad, seen here
Write a function `sightings(iocs, lines)` that takes a set of known-bad addresses and a list of log lines, and returns a dictionary from each known-bad address to the number of lines it appears on. Leave out addresses that never appear.

Compare **whole** addresses: `"10.10.0.2"` must not match a line containing `10.10.0.21`. Pull the addresses out of each line with a pattern, then keep the ones in `iocs`.
%% config
mode: function
function: sightings
par: 7
%% prelude
BULLETIN = {"203.0.113.45", "203.0.113.46", "203.0.113.52", "198.51.100.23"}
FLOWS = [
    "09:02:14,203.0.113.45,10.10.0.21,22,tcp,3400",
    "09:03:10,203.0.113.45,10.10.0.21,80,tcp,1210",
    "09:09:00,10.10.0.21,10.10.0.31,3306,tcp,6400",
    "09:12:30,10.10.0.21,198.51.100.23,80,tcp,48210",
    "09:13:05,10.10.0.21,198.51.100.23,4444,tcp,920",
]
%% call The router's flow records
sightings(BULLETIN, FLOWS)
%% returns
{"203.0.113.45": 2, "198.51.100.23": 2}
%% call Nothing to see
sightings(BULLETIN, ["Accepted publickey for chidi from 10.10.0.7 port 51122 ssh2"])
%% returns
{}
%% call hidden Part of an address is not the address
sightings({"10.10.0.2"}, ["SRC=10.10.0.21 DST=198.51.100.23", "SRC=10.10.0.2 DST=10.10.0.22"])
%% returns
{"10.10.0.2": 1}
%% call hidden Twice on one line counts once
sightings({"198.51.100.23"}, ["10.10.0.21 -> 198.51.100.23 -> 198.51.100.23", "198.51.100.23 again"])
%% returns
{"198.51.100.23": 2}
%% starter
import re

def sightings(iocs, lines):
    # Count the lines on which each known-bad address appears
    pass
%% solution
import re
def sightings(iocs, lines):
    counts = {}
    for line in lines:
        for ip in set(iocs) & set(re.findall(r"\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b", line)):
            counts[ip] = counts.get(ip, 0) + 1
    return counts
%% hint
`re.findall(r"\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b", line)` lists the whole addresses on a line.
%% hint
Turning that list into a set and using `&` with `iocs` keeps only known-bad addresses, each once per line.
%% hint
Add one for each of them with `counts.get(ip, 0) + 1`.
%% end

%% level l6 | Incidents, not alerts
Write a function `incidents(alerts)` that takes a list of alert dictionaries and groups them by source address. Return a dictionary from each `src` to the list of its alert ids, in order, keeping only sources with **two or more** alerts. Skip alerts whose `src` is missing or is not text.

For the monitoring file, the result is `{"203.0.113.45": ["A-1001", "A-1002"], "198.51.100.77": ["A-1003", "A-1004"]}`.
%% config
mode: function
function: incidents
par: 6
%% prelude
ALERTS = [
    {"id": "A-1001", "rule": "SSH brute force", "src": "203.0.113.45", "severity": "medium"},
    {"id": "A-1002", "rule": "Sensitive file served", "src": "203.0.113.45", "severity": "high"},
    {"id": "A-1003", "rule": "Login from unusual network", "src": "198.51.100.77", "severity": "high"},
    {"id": "A-1004", "rule": "Sudo denied", "src": "198.51.100.77", "severity": "medium"},
    {"id": "A-1005", "rule": "Outbound to unknown address", "src": "10.10.0.21", "severity": "high"},
    {"id": "A-1006", "rule": "Antivirus definitions updated", "src": "10.10.0.5", "severity": "low"},
]
%% call The monitoring file
incidents(ALERTS)
%% returns
{"203.0.113.45": ["A-1001", "A-1002"], "198.51.100.77": ["A-1003", "A-1004"]}
%% call One alert each
incidents([{"id": "C-1", "src": "192.0.2.1"}, {"id": "C-2", "src": "192.0.2.2"}])
%% returns
{}
%% call hidden Missing and odd sources
incidents([{"id": "D-1"}, {"id": "D-2", "src": None}, {"id": "D-3", "src": 42}, {"id": "D-4", "src": 42}, {"id": "D-5", "src": "192.0.2.9"}, {"id": "D-6", "src": "192.0.2.9"}, {"id": "D-7", "src": "192.0.2.9"}])
%% returns
{"192.0.2.9": ["D-5", "D-6", "D-7"]}
%% starter
def incidents(alerts):
    # Group ids by source, then keep sources with two or more alerts
    pass
%% solution
def incidents(alerts):
    groups = {}
    for alert in alerts:
        if isinstance(alert.get("src"), str):
            groups.setdefault(alert["src"], []).append(alert.get("id"))
    return {src: ids for src, ids in groups.items() if len(ids) >= 2}
%% hint
`groups.setdefault(src, []).append(alert_id)` collects ids per source, creating each list the first time.
%% hint
Skip an alert unless `isinstance(alert.get("src"), str)` is true.
%% hint
At the end, keep only the sources whose list has two or more ids, for example with a loop that builds a new dictionary.
%% end

%% level l7 | Too fast for a person
A person mistyping a password fails a few times a minute. A guessing program fails many times in seconds. Write a function `burst(times, window, limit)` that takes a list of failure times (`"HH:MM:SS"`, in order) from one address, and returns `True` if **any** `limit` failures fall within `window` seconds of each other (from the first of them to the last), and `False` otherwise.

For example, the eight failures from `203.0.113.45` (09:02:14 to 09:02:37) contain 5 failures within 30 seconds, so `burst(GUESSER, 30, 5)` is `True`.
%% config
mode: function
function: burst
par: 7
%% prelude
GUESSER = ["09:02:14", "09:02:16", "09:02:19", "09:02:21", "09:02:24", "09:02:30", "09:02:33", "09:02:37"]
%% call The guessing program
burst(GUESSER, 30, 5)
%% returns
True
%% call Emeka's one mistake
burst(["09:05:40"], 30, 5)
%% returns
False
%% call hidden Slow guessing stays under a short window
burst(["09:00:00", "09:01:00", "09:02:00", "09:03:00", "09:04:00"], 60, 5)
%% returns
False
%% call hidden But not under a long one
burst(["09:00:00", "09:01:00", "09:02:00", "09:03:00", "09:04:00"], 240, 5)
%% returns
True
%% call hidden A burst in the middle
burst(["08:00:00", "09:10:00", "09:10:01", "09:10:02", "11:00:00"], 5, 3)
%% returns
True
%% starter
from datetime import datetime

def burst(times, window, limit):
    # Check every run of `limit` failures in a row
    pass
%% solution
from datetime import datetime
def burst(times, window, limit):
    moments = [datetime.strptime(t, "%H:%M:%S") for t in times]
    for i in range(len(moments) - limit + 1):
        if (moments[i + limit - 1] - moments[i]).total_seconds() <= window:
            return True
    return False
%% hint
Turn each time into a value you can subtract with `datetime.strptime(t, "%H:%M:%S")`.
%% hint
Look at each run of `limit` failures in a row: the run starting at `i` ends at `i + limit - 1`. If the times are in order, only the first and last of the run matter.
%% hint
`range(len(moments) - limit + 1)` gives every possible start. With fewer than `limit` failures it is empty, and the answer is `False`.
%% end

%% level l8 | Boss: the morning triage
Time for the whole job. Write a function `triage(auth_lines, alerts_text, iocs)` that returns the morning's list of lines, in this order:

1. `"GUESSING <ip> <count>"` for each address with **5 or more** `Failed password` lines (address after the last ` from `), most failures first; ties in the order the addresses first appear.
2. `"URGENT <id>"` for each alert in `alerts_text` (JSON text holding a list) whose severity is `high` or `critical` in any capitals, in order. If `alerts_text` is not valid JSON, treat it as no alerts.
3. `"KNOWN BAD <ip>"` for each address in the set `iocs` that appears as an alert's `src`, or as the address of a `Failed password` or `Accepted` line, in sorted order.
%% config
mode: function
function: triage
par: 25
%% prelude
AUTH = [
    "Mar 12 08:58:01 web01 sshd[1201]: Accepted publickey for chidi from 10.10.0.7 port 51122 ssh2",
    "Mar 12 09:02:14 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2",
    "Mar 12 09:02:16 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2",
    "Mar 12 09:02:19 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2",
    "Mar 12 09:02:21 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2",
    "Mar 12 09:02:24 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2",
    "Mar 12 09:02:30 web01 sshd[1255]: Failed password for invalid user test from 203.0.113.45 port 40124 ssh2",
    "Mar 12 09:02:33 web01 sshd[1255]: Failed password for invalid user oracle from 203.0.113.45 port 40124 ssh2",
    "Mar 12 09:02:37 web01 sshd[1257]: Failed password for chidi from 203.0.113.45 port 40130 ssh2",
    "Mar 12 09:03:02 web01 sshd[1260]: Failed password for invalid user admin from 203.0.113.46 port 51001 ssh2",
    "Mar 12 09:05:40 web01 sshd[1290]: Failed password for emeka from 198.51.100.77 port 52211 ssh2",
    "Mar 12 09:05:44 web01 sshd[1290]: Accepted password for emeka from 198.51.100.77 port 52211 ssh2",
    "Mar 12 09:06:02 web01 sudo:    emeka : user NOT in sudoers ; TTY=pts/1 ; PWD=/home/emeka ; USER=root ; COMMAND=/bin/bash",
]
ALERTS = '[{"id": "A-1001", "src": "203.0.113.45", "severity": "medium"}, {"id": "A-1002", "src": "203.0.113.45", "severity": "high"}, {"id": "A-1003", "src": "198.51.100.77", "severity": "high"}, {"id": "A-1005", "src": "10.10.0.21", "severity": "HIGH"}, {"id": "A-1009", "src": "198.51.100.23", "severity": "low"}]'
IOCS = {"203.0.113.45", "203.0.113.46", "203.0.113.52", "198.51.100.23"}
%% call Thursday morning
triage(AUTH, ALERTS, IOCS)
%% returns
["GUESSING 203.0.113.45 8", "URGENT A-1002", "URGENT A-1003", "URGENT A-1005", "KNOWN BAD 198.51.100.23", "KNOWN BAD 203.0.113.45", "KNOWN BAD 203.0.113.46"]
%% call A quiet morning
triage(AUTH[:1], "[]", IOCS)
%% returns
[]
%% call hidden The alerts file is broken
triage(AUTH, '[{"id": "A-1002", "severity": "high"},', {"198.51.100.77"})
%% returns
["GUESSING 203.0.113.45 8", "KNOWN BAD 198.51.100.77"]
%% call hidden Two guessers, a tie and messy alerts
triage(["x sshd[1]: Failed password for root from 192.0.2.7 port 1 ssh2"] * 5 + ["x sshd[1]: Failed password for root from 192.0.2.5 port 1 ssh2"] * 6 + ["x sshd[1]: Failed password for root from 192.0.2.9 port 1 ssh2"] * 5, '[{"id": "Z-1"}, {"id": "Z-2", "severity": null, "src": 7}, {"id": "Z-3", "severity": "Critical", "src": "192.0.2.200"}]', {"192.0.2.200", "192.0.2.9", "192.0.2.1"})
%% returns
["GUESSING 192.0.2.5 6", "GUESSING 192.0.2.7 5", "GUESSING 192.0.2.9 5", "URGENT Z-3", "KNOWN BAD 192.0.2.200", "KNOWN BAD 192.0.2.9"]
%% starter
import json
from collections import Counter

def triage(auth_lines, alerts_text, iocs):
    # 1. Count failures and note every address seen in logins
    # 2. Read the alerts safely; note urgent ones and their sources
    # 3. Report known-bad addresses that were seen
    pass
%% solution
import json
from collections import Counter
def triage(auth_lines, alerts_text, iocs):
    report, seen, failures = [], set(), Counter()
    for line in auth_lines:
        if "Failed password" in line or "Accepted" in line:
            ip = line.rsplit(" from ", 1)[1].split()[0]
            seen.add(ip)
            if "Failed password" in line:
                failures[ip] += 1
    for ip, count in failures.most_common():
        if count >= 5:
            report.append(f"GUESSING {ip} {count}")
    try:
        alerts = json.loads(alerts_text)
    except json.JSONDecodeError:
        alerts = []
    for alert in alerts:
        severity = alert.get("severity")
        if isinstance(severity, str) and severity.lower() in ("high", "critical"):
            report.append(f"URGENT {alert.get('id', '?')}")
        seen.add(alert.get("src"))
    for ip in sorted(set(iocs) & seen):
        report.append(f"KNOWN BAD {ip}")
    return report
%% hint
Go through the log once: for failed and accepted lines, take the address after the last ` from `, add it to a set of addresses seen, and count it in a `Counter` if the login failed.
%% hint
`failures.most_common()` lists addresses by count, most first, keeping ties in first-seen order. Report those with 5 or more.
%% hint
Load the alerts inside `try`, using an empty list when `json.JSONDecodeError` is raised. For each alert, check its severity safely, and add its `src` to the set of addresses seen.
%% hint
Finally, `sorted(set(iocs) & seen)` gives the known-bad addresses that were seen, in order.
%% end
