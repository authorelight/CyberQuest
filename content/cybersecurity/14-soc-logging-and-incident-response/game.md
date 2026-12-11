---
title: Timeline Builder
engine: judge
---
Welcome to **Timeline Builder**, where you write the tools a SOC analyst reaches for in the first hour of an incident. You start small, turning a Lagos time into UTC and putting alerts in triage order, and work up to reading every kind of time stamp, finding logins that worked after failing, spotting quiet periods in a log, building an ATT&CK report and, last, writing the incident summary Tunde will read first. Your program is tested on several inputs, some of them hidden and full of tricks, so make it work in general and not only for the examples.

%% level l1 | WAT to UTC
Read one line: a time `HH:MM:SS` in West Africa Time, which is UTC plus one hour. Print the same moment in UTC, with a `Z` at the end. Before 01:00 in Lagos it is still the previous day in UTC, so `00:30:00` becomes `23:30:00Z`. Ignore spaces around the time.
%% config
mode: io
par: 2
%% in The emeka login
09:05:44
%% out
08:05:44Z
%% in Musa's first visit to the fake page
15:20:52
%% out
14:20:52Z
%% in hidden Half past midnight
00:30:00
%% out
23:30:00Z
%% in hidden One o'clock exactly
01:00:00
%% out
00:00:00Z
%% in hidden Keep the leading zero
10:00:00
%% out
09:00:00Z
%% in hidden Spaces around the time
  09:15:42 
%% out
08:15:42Z
%% in hidden The last second of the day
23:59:59
%% out
22:59:59Z
%% starter
h, m, s = input().strip().split(":")
# One hour earlier, wrapping round midnight
%% solution
h, m, s = input().strip().split(":")
print(f"{(int(h) - 1) % 24:02}:{m}:{s}Z")
%% hint
Only the hours change. `(int(h) - 1) % 24` turns 0 into 23 and leaves the others one lower.
%% hint
`{number:02}` pads with zeros to two digits, so 9 prints as `09`. Keep the minutes and seconds as they were.
%% end

%% level l2 | Worst first
Read one line of alerts written `ID:SEVERITY`, separated by spaces, such as `A-1001:medium A-1002:high`. Print the IDs, separated by single spaces: every `high` first, then `medium`, then `low`. Severities may be written in any capitals. Alerts with the same severity keep their order from the input.
%% config
mode: io
par: 3
%% in Thursday's queue
A-1001:medium A-1002:high A-1003:high A-1004:medium A-1005:high A-1006:low
%% out
A-1002 A-1003 A-1005 A-1001 A-1004 A-1006
%% in Ties keep their order
B-1:low B-2:low B-3:high
%% out
B-3 B-1 B-2
%% in hidden Capitals
C-1:HIGH C-2:low C-3:Medium
%% out
C-1 C-3 C-2
%% in hidden One alert
A-1006:low
%% out
A-1006
%% in hidden Extra spaces
  A-1:low   A-2:high 
%% out
A-2 A-1
%% in hidden All the same
X:medium Y:medium Z:medium
%% out
X Y Z
%% starter
RANK = {"high": 0, "medium": 1, "low": 2}
alerts = [a.split(":") for a in input().split()]
# Sort by rank and print the IDs
%% solution
RANK = {"high": 0, "medium": 1, "low": 2}
alerts = [a.split(":") for a in input().split()]
print(" ".join(i for i, sev in sorted(alerts, key=lambda a: RANK[a[1].lower()])))
%% hint
`sorted(alerts, key=lambda a: RANK[a[1].lower()])` puts the alerts in rank order. Python's sort keeps equal items in their original order, which is what ties need.
%% hint
Each alert is a pair `[id, severity]`; `" ".join(i for i, sev in ...)` keeps only the IDs.
%% end

%% level l3 | Alert families
Write `families(alerts)`. Each alert is a dictionary with `"id"`, `"time"` (`HH:MM:SS`) and `"src"`. Return a dictionary from each source address to the list of its alert IDs **in time order**; alerts at the same time keep their order from the input. `ALERTS` holds Thursday's six.
%% config
mode: function
function: families
par: 5
%% prelude
ALERTS = [
    {"id": "A-1001", "time": "09:02:14", "src": "203.0.113.45", "severity": "medium"},
    {"id": "A-1002", "time": "09:03:12", "src": "203.0.113.45", "severity": "high"},
    {"id": "A-1003", "time": "09:05:44", "src": "198.51.100.77", "severity": "high"},
    {"id": "A-1004", "time": "09:06:02", "src": "198.51.100.77", "severity": "medium"},
    {"id": "A-1005", "time": "09:12:30", "src": "10.10.0.21", "severity": "high"},
    {"id": "A-1006", "time": "09:20:00", "src": "10.10.0.5", "severity": "low"},
]
%% call Thursday
families(ALERTS)
%% returns
{"203.0.113.45": ["A-1001", "A-1002"], "198.51.100.77": ["A-1003", "A-1004"], "10.10.0.21": ["A-1005"], "10.10.0.5": ["A-1006"]}
%% call hidden In reverse order
families(list(reversed(ALERTS)))
%% returns
{"203.0.113.45": ["A-1001", "A-1002"], "198.51.100.77": ["A-1003", "A-1004"], "10.10.0.21": ["A-1005"], "10.10.0.5": ["A-1006"]}
%% call hidden No alerts
families([])
%% returns
{}
%% call hidden The same time keeps the input order
families([{"id": "B", "time": "10:00:00", "src": "x"}, {"id": "A", "time": "10:00:00", "src": "x"}])
%% returns
{"x": ["B", "A"]}
%% call hidden One source, mixed up
families([ALERTS[1], ALERTS[0], ALERTS[1] | {"id": "A-1009", "time": "09:02:50"}])
%% returns
{"203.0.113.45": ["A-1001", "A-1009", "A-1002"]}
%% starter
def families(alerts):
    groups = {}
    # Go through the alerts in time order
    return groups
%% solution
def families(alerts):
    groups = {}
    for a in sorted(alerts, key=lambda a: a["time"]):
        groups.setdefault(a["src"], []).append(a["id"])
    return groups
%% hint
`sorted(alerts, key=lambda a: a["time"])` gives the alerts in time order; times in `HH:MM:SS` form sort correctly as text.
%% hint
`groups.setdefault(a["src"], []).append(a["id"])` adds each ID to its source's list, creating the list the first time.
%% end

%% level l4 | Any time to UTC
Write `to_utc(stamp)` for the three kinds of time stamp in TundeMart's records, all written in Lagos unless they say otherwise:

- syslog, such as `Mar 12 09:05:44` or `Mar  2 08:00:01`: the year is 2026
- nginx, such as `12/Mar/2026:09:07:20 +0100`: the offset says the zone
- a clock time, such as `09:12:30`: the day is 12 March 2026

Return the moment in UTC in the form `2026-03-12T08:05:44Z`. Ignore spaces around the stamp. `WAT` is given.
%% config
mode: function
function: to_utc
par: 9
%% prelude
from datetime import datetime, timedelta, timezone
WAT = timezone(timedelta(hours=1))
%% call syslog
to_utc("Mar 12 09:05:44")
%% returns
"2026-03-12T08:05:44Z"
%% call nginx
to_utc("12/Mar/2026:09:07:20 +0100")
%% returns
"2026-03-12T08:07:20Z"
%% call A clock time from the flows
to_utc("09:12:30")
%% returns
"2026-03-12T08:12:30Z"
%% call hidden A one-digit day
to_utc("Mar  2 08:00:01")
%% returns
"2026-03-02T07:00:01Z"
%% call hidden Half past midnight is still the 11th in UTC
to_utc("00:30:00")
%% returns
"2026-03-11T23:30:00Z"
%% call hidden A server on UTC
to_utc("12/Mar/2026:08:00:00 +0000")
%% returns
"2026-03-12T08:00:00Z"
%% call hidden A server five hours behind UTC
to_utc("11/Mar/2026:22:30:00 -0500")
%% returns
"2026-03-12T03:30:00Z"
%% call hidden Spaces around the stamp
to_utc("  09:15:42 ")
%% returns
"2026-03-12T08:15:42Z"
%% starter
def to_utc(stamp):
    stamp = stamp.strip()
    # nginx has a "/", syslog starts with a letter, anything else is a clock time
    return stamp
%% solution
def to_utc(stamp):
    stamp = stamp.strip()
    if "/" in stamp:
        when = datetime.strptime(stamp, "%d/%b/%Y:%H:%M:%S %z")
    elif stamp[0].isalpha():
        when = datetime.strptime("2026 " + stamp, "%Y %b %d %H:%M:%S").replace(tzinfo=WAT)
    else:
        when = datetime.strptime("2026-03-12 " + stamp, "%Y-%m-%d %H:%M:%S").replace(tzinfo=WAT)
    return when.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
%% hint
Tell the kinds apart first: `"/" in stamp` is nginx, `stamp[0].isalpha()` is syslog, and the rest are clock times. Add the missing year or date to the text before reading it with `strptime`.
%% hint
Only nginx carries its own zone (`%z`); give the other two `tzinfo=WAT` with `.replace()`. Then convert with `.astimezone(timezone.utc)` and format with `"%Y-%m-%dT%H:%M:%SZ"`.
%% end

%% level l5 | Worked after failing
Write `success_after_failure(lines)`. `lines` are SSH lines from `auth.log`. Return a sorted list, without repeats, of the addresses that had at least one `Failed password` line and **later** an `Accepted` line (with any method) from the same address. Failures for invalid users count. `AUTH` holds Thursday's log.
%% config
mode: function
function: success_after_failure
par: 10
%% prelude
AUTH = """Mar 12 08:58:01 web01 sshd[1201]: Accepted publickey for chidi from 10.10.0.7 port 51122 ssh2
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
Mar 12 09:10:11 web01 sshd[1301]: Accepted publickey for analyst from 10.10.0.5 port 50010 ssh2""".splitlines()
%% call Thursday
success_after_failure(AUTH)
%% returns
["198.51.100.77"]
%% call hidden A success before a failure does not count
success_after_failure(["Mar 12 10:00:00 web01 sshd[1]: Accepted publickey for chidi from 10.10.0.7 port 1 ssh2", "Mar 12 10:01:00 web01 sshd[2]: Failed password for chidi from 10.10.0.7 port 2 ssh2"])
%% returns
[]
%% call hidden A key login after a failure counts
success_after_failure(["Mar 12 10:00:00 web01 sshd[1]: Failed password for chidi from 10.10.0.7 port 1 ssh2", "Mar 12 10:01:00 web01 sshd[2]: Accepted publickey for chidi from 10.10.0.7 port 2 ssh2"])
%% returns
["10.10.0.7"]
%% call hidden A failure for an invalid user counts
success_after_failure(["Mar 12 10:00:00 web01 sshd[1]: Failed password for invalid user admin from 203.0.113.9 port 1 ssh2", "Mar 12 10:00:05 web01 sshd[2]: Accepted password for root from 203.0.113.9 port 2 ssh2"])
%% returns
["203.0.113.9"]
%% call hidden Two addresses, sorted, without repeats
success_after_failure(AUTH + ["Mar 12 10:00:00 web01 sshd[3]: Accepted password for root from 203.0.113.45 port 3 ssh2", "Mar 12 10:05:00 web01 sshd[4]: Accepted password for root from 203.0.113.45 port 4 ssh2"])
%% returns
["198.51.100.77", "203.0.113.45"]
%% call hidden Sorted by address, not by time
success_after_failure(["Mar 12 10:00:00 web01 sshd[1]: Failed password for x from 203.0.113.9 port 1 ssh2", "Mar 12 10:00:05 web01 sshd[1]: Accepted password for x from 203.0.113.9 port 1 ssh2", "Mar 12 10:01:00 web01 sshd[2]: Failed password for y from 198.51.100.7 port 2 ssh2", "Mar 12 10:01:05 web01 sshd[2]: Accepted password for y from 198.51.100.7 port 2 ssh2"])
%% returns
["198.51.100.7", "203.0.113.9"]
%% call hidden An empty log
success_after_failure([])
%% returns
[]
%% starter
import re

def success_after_failure(lines):
    failed, found = set(), set()
    for line in lines:
        m = re.search(r"(Failed|Accepted) \w+ for (?:invalid user )?\S+ from (\S+)", line)
        # Remember failures; a later success from a failed address is found
    return sorted(found)
%% solution
import re

def success_after_failure(lines):
    failed, found = set(), set()
    for line in lines:
        m = re.search(r"(Failed|Accepted) \w+ for (?:invalid user )?\S+ from (\S+)", line)
        if m and m.group(1) == "Failed":
            failed.add(m.group(2))
        elif m and m.group(2) in failed:
            found.add(m.group(2))
    return sorted(found)
%% hint
Go through the lines in order. A failure adds its address to `failed`; a success counts only if its address is **already** in `failed` at that moment.
%% hint
`m.group(1)` is `Failed` or `Accepted` and `m.group(2)` is the address. Lines with no match, such as the `sudo` line, give `None`, so check `m` first.
%% end

%% level l6 | Quiet periods
A log that suddenly goes quiet can mean someone deleted lines. Write `quiet_periods(times, limit)`. `times` is a list of `HH:MM:SS` times in any order. Sort them, and return a list of `(earlier, later)` tuples for every pair of neighbouring times more than `limit` seconds apart. `AUTH_TIMES` holds the times of Thursday's `auth.log`.
%% config
mode: function
function: quiet_periods
par: 6
%% prelude
AUTH_TIMES = ["08:58:01", "09:02:14", "09:02:16", "09:02:19", "09:02:21", "09:02:24", "09:02:30",
              "09:02:33", "09:02:37", "09:03:02", "09:05:40", "09:05:44", "09:06:02", "09:10:11"]
%% call Gaps of more than two minutes
quiet_periods(AUTH_TIMES, 120)
%% returns
[("08:58:01", "09:02:14"), ("09:03:02", "09:05:40"), ("09:06:02", "09:10:11")]
%% call Gaps of more than five minutes
quiet_periods(AUTH_TIMES, 300)
%% returns
[]
%% call hidden More than 200 seconds
quiet_periods(AUTH_TIMES, 200)
%% returns
[("08:58:01", "09:02:14"), ("09:06:02", "09:10:11")]
%% call hidden Exactly the limit is not quiet
quiet_periods(["10:00:00", "10:02:00"], 120)
%% returns
[]
%% call hidden Out of order
quiet_periods(["10:30:00", "10:00:00", "10:01:00"], 600)
%% returns
[("10:01:00", "10:30:00")]
%% call hidden Across an hour
quiet_periods(["09:59:30", "10:00:30"], 59)
%% returns
[("09:59:30", "10:00:30")]
%% call hidden One time only
quiet_periods(["09:00:00"], 10)
%% returns
[]
%% starter
def seconds(clock):
    h, m, s = map(int, clock.split(":"))
    return h * 3600 + m * 60 + s

def quiet_periods(times, limit):
    times = sorted(times)
    # Compare each time with the next one
    return []
%% solution
def seconds(clock):
    h, m, s = map(int, clock.split(":"))
    return h * 3600 + m * 60 + s

def quiet_periods(times, limit):
    times = sorted(times)
    return [(a, b) for a, b in zip(times, times[1:]) if seconds(b) - seconds(a) > limit]
%% hint
`zip(times, times[1:])` pairs each time with the next one: the first with the second, the second with the third, and so on.
%% hint
Turn both into seconds to subtract them, and keep the pair only when the gap is **more** than `limit`.
%% end

%% level l7 | The ATT&CK report
Write `tactic_report(events, techniques)`. `events` is a list of `(time, technique ID)` pairs in any order, such as `("2026-03-12T09:05:44", "T1078")`. `techniques` maps IDs to tactics. Look up each ID; if a sub-technique such as `T1053.003` is not in `techniques`, use its parent, `T1053`. Ignore IDs that are still unknown. Return one string per tactic seen, `"TACTIC: FIRST TIME (COUNT)"`, where COUNT is its number of events, in the order of the `TACTICS` list. `EVENTS` and `TECHNIQUES` hold Thursday's.
%% config
mode: function
function: tactic_report
par: 10
%% prelude
TACTICS = ["Reconnaissance", "Resource Development", "Initial Access", "Execution",
           "Persistence", "Privilege Escalation", "Defense Evasion", "Credential Access",
           "Discovery", "Lateral Movement", "Collection", "Command and Control",
           "Exfiltration", "Impact"]
TECHNIQUES = {"T1589": "Reconnaissance", "T1583": "Resource Development", "T1598": "Reconnaissance",
              "T1110": "Credential Access", "T1552": "Credential Access", "T1190": "Initial Access",
              "T1078": "Initial Access", "T1548": "Privilege Escalation", "T1595": "Reconnaissance",
              "T1053": "Persistence", "T1059": "Execution", "T1071": "Command and Control",
              "T1571": "Command and Control"}
EVENTS = [("2026-03-01T22:34:10", "T1589"), ("2026-03-09T00:00:00", "T1583.001"),
          ("2026-03-11T15:20:52", "T1598.003"), ("2026-03-12T09:02:14", "T1110.001"),
          ("2026-03-12T09:03:12", "T1552.001"), ("2026-03-12T09:04:01", "T1190"),
          ("2026-03-12T09:05:44", "T1078"), ("2026-03-12T09:06:02", "T1548.003"),
          ("2026-03-12T09:07:20", "T1595"), ("2026-03-12T09:09:00", "T1053.003"),
          ("2026-03-12T09:10:00", "T1059.004"), ("2026-03-12T09:12:30", "T1071.001"),
          ("2026-03-12T09:13:05", "T1571")]
%% call Thursday and the days before
tactic_report(EVENTS, TECHNIQUES)
%% returns
["Reconnaissance: 2026-03-01T22:34:10 (3)", "Resource Development: 2026-03-09T00:00:00 (1)", "Initial Access: 2026-03-12T09:04:01 (2)", "Execution: 2026-03-12T09:10:00 (1)", "Persistence: 2026-03-12T09:09:00 (1)", "Privilege Escalation: 2026-03-12T09:06:02 (1)", "Credential Access: 2026-03-12T09:02:14 (2)", "Command and Control: 2026-03-12T09:12:30 (2)"]
%% call hidden In reverse order
tactic_report(list(reversed(EVENTS)), TECHNIQUES)
%% returns
["Reconnaissance: 2026-03-01T22:34:10 (3)", "Resource Development: 2026-03-09T00:00:00 (1)", "Initial Access: 2026-03-12T09:04:01 (2)", "Execution: 2026-03-12T09:10:00 (1)", "Persistence: 2026-03-12T09:09:00 (1)", "Privilege Escalation: 2026-03-12T09:06:02 (1)", "Credential Access: 2026-03-12T09:02:14 (2)", "Command and Control: 2026-03-12T09:12:30 (2)"]
%% call hidden An unknown technique is ignored
tactic_report([("2026-03-12T10:00:00", "T9999.001")], TECHNIQUES)
%% returns
[]
%% call hidden An exact sub-technique wins over its parent
tactic_report([("t1", "T1053.003")], {"T1053": "Persistence", "T1053.003": "Execution"})
%% returns
["Execution: t1 (1)"]
%% call hidden The same technique twice counts twice
tactic_report([("t2", "T1078"), ("t1", "T1078")], TECHNIQUES)
%% returns
["Initial Access: t1 (2)"]
%% call hidden No events
tactic_report([], TECHNIQUES)
%% returns
[]
%% starter
def tactic_report(events, techniques):
    first, count = {}, {}
    for time, tid in events:
        tactic = techniques.get(tid)
        # Fall back to the parent ID, skip unknowns, then count and keep the earliest time
    return [f"{t}: {first[t]} ({count[t]})" for t in TACTICS if t in first]
%% solution
def tactic_report(events, techniques):
    first, count = {}, {}
    for time, tid in events:
        tactic = techniques.get(tid) or techniques.get(tid.split(".")[0])
        if tactic is None:
            continue
        count[tactic] = count.get(tactic, 0) + 1
        if tactic not in first or time < first[tactic]:
            first[tactic] = time
    return [f"{t}: {first[t]} ({count[t]})" for t in TACTICS if t in first]
%% hint
`tid.split(".")[0]` is the parent ID. `techniques.get(tid) or techniques.get(parent)` tries the exact ID first and the parent only if that finds nothing.
%% hint
Keep two dictionaries: how many events each tactic has, and its earliest time (ISO times compare correctly as text). Going through `TACTICS` at the end gives ATT&CK's order.
%% end

%% level l8 | Boss: the incident summary
Write `incident_summary(auth_lines, flows, server, office)`, the summary Tunde reads first.

1. Find the **first** `Accepted password` line in `auth_lines` whose address does not start with `office`. In these SSH lines, after `split()`, word 2 is the time, word 8 the user and word 10 the address. If there is none, return `None`.
2. Otherwise start a dictionary: `"user"`, `"address"`, `"login"` (the time), and `"first_out": None`, `"destination": None`, `"sent": 0`, `"minutes": None`.
3. Look at the flows from `server` to addresses that do not start with `office`, at times **after** the login. If there are any, the earliest gives `"first_out"` (its time) and `"destination"` (`"ADDRESS:PORT"`); `"sent"` is the total bytes of those flows that went to that same address, on any port; `"minutes"` is the whole minutes from the login to `"first_out"`, rounded down.

Each flow is a dictionary of text values, as `csv.DictReader` gives them. `AUTH`, `FLOWS` and `seconds()` are given.
%% config
mode: function
function: incident_summary
par: 15
%% prelude
import csv, io
AUTH = """Mar 12 08:58:01 web01 sshd[1201]: Accepted publickey for chidi from 10.10.0.7 port 51122 ssh2
Mar 12 09:02:14 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2
Mar 12 09:02:37 web01 sshd[1257]: Failed password for chidi from 203.0.113.45 port 40130 ssh2
Mar 12 09:05:40 web01 sshd[1290]: Failed password for emeka from 198.51.100.77 port 52211 ssh2
Mar 12 09:05:44 web01 sshd[1290]: Accepted password for emeka from 198.51.100.77 port 52211 ssh2
Mar 12 09:06:02 web01 sudo:    emeka : user NOT in sudoers ; TTY=pts/1 ; PWD=/home/emeka ; USER=root ; COMMAND=/bin/bash
Mar 12 09:10:11 web01 sshd[1301]: Accepted publickey for analyst from 10.10.0.5 port 50010 ssh2""".splitlines()
FLOWS = list(csv.DictReader(io.StringIO("""time,src,dst,dst_port,proto,bytes
09:00:02,10.10.0.7,10.10.0.21,443,tcp,5120
09:01:15,10.10.0.9,10.10.0.21,443,tcp,7340
09:02:14,203.0.113.45,10.10.0.21,22,tcp,3400
09:03:10,203.0.113.45,10.10.0.21,80,tcp,1210
09:04:01,203.0.113.45,10.10.0.21,80,tcp,2210
09:05:44,198.51.100.77,10.10.0.21,22,tcp,18300
09:07:20,198.51.100.77,10.10.0.21,80,tcp,1893
09:09:00,10.10.0.21,10.10.0.31,3306,tcp,6400
09:12:30,10.10.0.21,198.51.100.23,80,tcp,48210
09:13:05,10.10.0.21,198.51.100.23,4444,tcp,920""")))

def seconds(clock):
    h, m, s = map(int, clock.split(":"))
    return h * 3600 + m * 60 + s

def flow(time, dst, port, size):
    return {"time": time, "src": "10.10.0.21", "dst": dst, "dst_port": port, "proto": "tcp", "bytes": size}
%% call Thursday
incident_summary(AUTH, FLOWS, "10.10.0.21", "10.10.0.")
%% returns
{"user": "emeka", "address": "198.51.100.77", "login": "09:05:44", "first_out": "09:12:30", "destination": "198.51.100.23:80", "sent": 49130, "minutes": 6}
%% call Only office logins
incident_summary([AUTH[0], AUTH[-1]], FLOWS, "10.10.0.21", "10.10.0.")
%% returns
None
%% call hidden A password login from the office is not the intruder
incident_summary(["Mar 12 09:04:00 web01 sshd[1280]: Accepted password for zainab from 10.10.0.12 port 40000 ssh2"] + AUTH, FLOWS, "10.10.0.21", "10.10.0.")
%% returns
{"user": "emeka", "address": "198.51.100.77", "login": "09:05:44", "first_out": "09:12:30", "destination": "198.51.100.23:80", "sent": 49130, "minutes": 6}
%% call hidden A key login from outside is not a captured password
incident_summary(["Mar 12 09:01:00 web01 sshd[1240]: Accepted publickey for chidi from 41.58.10.20 port 40000 ssh2"] + AUTH, FLOWS, "10.10.0.21", "10.10.0.")
%% returns
{"user": "emeka", "address": "198.51.100.77", "login": "09:05:44", "first_out": "09:12:30", "destination": "198.51.100.23:80", "sent": 49130, "minutes": 6}
%% call hidden The first outside login, not a later one
incident_summary(AUTH + ["Mar 12 09:20:00 web01 sshd[1400]: Accepted password for chidi from 203.0.113.99 port 41000 ssh2"], FLOWS, "10.10.0.21", "10.10.0.")
%% returns
{"user": "emeka", "address": "198.51.100.77", "login": "09:05:44", "first_out": "09:12:30", "destination": "198.51.100.23:80", "sent": 49130, "minutes": 6}
%% call hidden Nothing went out after the login
incident_summary(AUTH, FLOWS[:8], "10.10.0.21", "10.10.0.")
%% returns
{"user": "emeka", "address": "198.51.100.77", "login": "09:05:44", "first_out": None, "destination": None, "sent": 0, "minutes": None}
%% call hidden A connection before the login does not count
incident_summary(AUTH, FLOWS + [flow("09:00:30", "192.0.2.70", "443", "5000")], "10.10.0.21", "10.10.0.")
%% returns
{"user": "emeka", "address": "198.51.100.77", "login": "09:05:44", "first_out": "09:12:30", "destination": "198.51.100.23:80", "sent": 49130, "minutes": 6}
%% call hidden Only bytes to the same address are added
incident_summary(AUTH, FLOWS + [flow("09:14:00", "203.0.113.80", "443", "100")], "10.10.0.21", "10.10.0.")
%% returns
{"user": "emeka", "address": "198.51.100.77", "login": "09:05:44", "first_out": "09:12:30", "destination": "198.51.100.23:80", "sent": 49130, "minutes": 6}
%% call hidden Flows out of order, and minutes rounded down
incident_summary(AUTH, [flow("09:20:00", "198.51.100.23", "4444", "10"), flow("09:06:43", "198.51.100.23", "80", "5")], "10.10.0.21", "10.10.0.")
%% returns
{"user": "emeka", "address": "198.51.100.77", "login": "09:05:44", "first_out": "09:06:43", "destination": "198.51.100.23:80", "sent": 15, "minutes": 0}
%% call hidden Another server's flows are not web01's
incident_summary(AUTH, FLOWS, "10.10.0.22", "10.10.0.")
%% returns
{"user": "emeka", "address": "198.51.100.77", "login": "09:05:44", "first_out": None, "destination": None, "sent": 0, "minutes": None}
%% starter
def incident_summary(auth_lines, flows, server, office):
    logins = [line.split() for line in auth_lines if "Accepted password" in line]
    outside = [w for w in logins if not w[10].startswith(office)]
    if not outside:
        return None
    # Build the dictionary, then look at the flows after the login
%% solution
def incident_summary(auth_lines, flows, server, office):
    logins = [line.split() for line in auth_lines if "Accepted password" in line]
    outside = [w for w in logins if not w[10].startswith(office)]
    if not outside:
        return None
    w = outside[0]
    found = {"user": w[8], "address": w[10], "login": w[2], "first_out": None, "destination": None, "sent": 0, "minutes": None}
    out = sorted((f for f in flows if f["src"] == server and not f["dst"].startswith(office) and f["time"] > found["login"]), key=lambda f: f["time"])
    if out:
        first = out[0]
        found["first_out"] = first["time"]
        found["destination"] = f'{first["dst"]}:{first["dst_port"]}'
        found["sent"] = sum(int(f["bytes"]) for f in out if f["dst"] == first["dst"])
        found["minutes"] = (seconds(first["time"]) - seconds(found["login"])) // 60
    return found
%% hint
`outside[0]` is the first outside password login, already split into words: `w[2]` is the time, `w[8]` the user and `w[10]` the address. Start the dictionary with the four empty values, so you can return it whether or not anything went out.
%% hint
Filter the flows (from `server`, to an outside address, time after the login), sort them by time, and use the first. Add up `int(f["bytes"])` only for flows to `first["dst"]`, and use `// 60` for whole minutes.
%% end
