---
title: "One Clock, One Place: Building the Timeline"
---
Your firewall blocks are in, and Chidi is on his way to end the intruder's session; Lesson 4 follows his steps. Before anyone cleans up, the team needs an answer to the question every clean-up depends on: **what did the intruder touch, and in what order?** Miss one step and you leave something behind.

The answer is scattered across the logs, the router's flow records, the alerts and the files themselves. Each was written by a different program, and they do not even agree on how to write the time. This lesson puts them on one clock and in one list, called a **timeline**, and then asks the more uncomfortable question: what does the timeline not show?

## Five records, five ways to write the time

Look at how three of them write the same morning:

```shell sim label="Web server" host="web01"
date
head -3 /var/log/auth.log
tail -2 /var/log/nginx/access.log
```

```shell sim label="Analyst workstation"
head -3 evidence/flows.csv
head -3 evidence/dns.log
```

| Record | How it writes the time | What is missing |
| --- | --- | --- |
| `auth.log`, `syslog` | `Mar 12 09:05:44` | the year and the time zone |
| nginx `access.log` | `[12/Mar/2026:09:07:20 +0100]` | nothing |
| `flows.csv`, `alerts.json` | `09:05:44` | the date and the time zone |
| `dns.log` | `15:20:52` | the date: this file is from Wednesday |
| `dhcp-leases.csv` | `2026-03-12 08:05` | the seconds and the time zone |

Only nginx gives the full picture. Its `+0100` is an **offset**: this time is one hour ahead of **UTC**, Coordinated Universal Time, the world's reference clock. Lagos runs on West Africa Time (WAT), which is UTC plus one hour all year, because Nigeria does not change its clocks in summer. The other records assume you know where and when they were written. That works until you combine them with a hosting company in London, a bulletin from another city or a log from last December.

## One format for everything

The fix is to convert every time to one format as soon as you read it: **ISO 8601**, the international standard, in UTC. It writes the biggest unit first, `2026-03-12T08:05:44Z`, where `T` separates the date from the time and `Z` means UTC. Times in this form sort correctly even as plain text, which is why logging systems love it.

```python run
from datetime import datetime, timedelta, timezone

WAT = timezone(timedelta(hours=1))

line = "Mar 12 09:05:44 web01 sshd[1290]: Accepted password for emeka from 198.51.100.77 port 52211 ssh2"
local = datetime.strptime("2026 " + line[:15], "%Y %b %d %H:%M:%S").replace(tzinfo=WAT)
print(local.isoformat())
utc = local.astimezone(timezone.utc)
print(utc.isoformat())
print(utc.strftime("%Y-%m-%dT%H:%M:%SZ"))
```

`line[:15]` is the first fifteen characters, the time. `strptime` reads text into a `datetime` using a pattern: `%b` is a short month name, `%d` the day, `%H:%M:%S` hours, minutes and seconds. The log has no year, so you add one, and no zone, so `replace(tzinfo=WAT)` states the one you know it was written in. `astimezone()` then converts to UTC. Getting that assumption right is your job; Python cannot guess it.

nginx already includes its offset, so `%z` reads it and no assumption is needed:

```python run
from datetime import datetime, timezone

line = '198.51.100.77 - - [12/Mar/2026:09:07:20 +0100] "GET /search?q=%3Cscript%3Ealert(1)%3C/script%3E HTTP/1.1" 200 1893 "-" "Mozilla/5.0 (Windows NT 10.0)"'
stamp = line.split("[")[1].split("]")[0]
when = datetime.strptime(stamp, "%d/%b/%Y:%H:%M:%S %z")
print(stamp, "->", when.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"))
```

`split("[")[1]` keeps what comes after the first `[`, and `split("]")[0]` what comes before the next `]`: the time stamp.

%% question q-time-utc | predict
Musa's second visit to the fake page was at 16:05:02 WAT on Wednesday. What does this print?

```python
from datetime import datetime, timedelta, timezone
visit = datetime(2026, 3, 11, 16, 5, 2, tzinfo=timezone(timedelta(hours=1)))
print(visit.astimezone(timezone.utc).strftime("%d %H:%M:%S"))
```
%% answer
11 15:05:02
%% explain
WAT is one hour ahead of UTC, so UTC is one hour behind: 16:05:02 in Lagos is 15:05:02 UTC, still on the 11th. Near midnight the date changes too, which is one more reason to convert whole dates and times, never only the hours.
%% end

## The timeline

Now read every record, convert every time and sort. Four of the files are the ones you have used all course; two lines from web01's `syslog` are added in the code. To keep the list readable, it keeps only events that mention the attackers' address ranges, the emeka account, the cron script, connections web01 started, or web01's alerts.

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

%% file access.log
10.10.0.7 - - [12/Mar/2026:09:00:02 +0100] "GET / HTTP/1.1" 200 5120 "-" "Mozilla/5.0 (X11; Linux x86_64)"
10.10.0.7 - - [12/Mar/2026:09:00:03 +0100] "GET /css/shop.css HTTP/1.1" 200 2048 "-" "Mozilla/5.0 (X11; Linux x86_64)"
10.10.0.9 - - [12/Mar/2026:09:01:15 +0100] "GET /products?category=rice HTTP/1.1" 200 7340 "-" "Mozilla/5.0 (Android 14)"
10.10.0.9 - - [12/Mar/2026:09:01:40 +0100] "POST /cart/add HTTP/1.1" 302 0 "-" "Mozilla/5.0 (Android 14)"
203.0.113.45 - - [12/Mar/2026:09:03:10 +0100] "GET /admin HTTP/1.1" 403 162 "-" "curl/8.5.0"
203.0.113.45 - - [12/Mar/2026:09:03:11 +0100] "GET /backup.zip HTTP/1.1" 404 162 "-" "curl/8.5.0"
203.0.113.45 - - [12/Mar/2026:09:03:12 +0100] "GET /.env HTTP/1.1" 200 88 "-" "curl/8.5.0"
203.0.113.45 - - [12/Mar/2026:09:04:01 +0100] "GET /api/products?id=3%27%20OR%20%271%27=%271 HTTP/1.1" 500 431 "-" "sqlmap/1.8"
203.0.113.45 - - [12/Mar/2026:09:04:02 +0100] "GET /api/products?id=3%20UNION%20SELECT%20username,password%20FROM%20users HTTP/1.1" 500 431 "-" "sqlmap/1.8"
198.51.100.77 - - [12/Mar/2026:09:07:20 +0100] "GET /search?q=%3Cscript%3Ealert(1)%3C/script%3E HTTP/1.1" 200 1893 "-" "Mozilla/5.0 (Windows NT 10.0)"
10.10.0.9 - - [12/Mar/2026:09:08:05 +0100] "GET /login HTTP/1.1" 200 3011 "-" "Mozilla/5.0 (Android 14)"
10.10.0.9 - - [12/Mar/2026:09:08:30 +0100] "POST /login HTTP/1.1" 302 0 "-" "Mozilla/5.0 (Android 14)"
%% end

%% file flows.csv
time,src,dst,dst_port,proto,bytes
09:00:02,10.10.0.7,10.10.0.21,443,tcp,5120
09:01:15,10.10.0.9,10.10.0.21,443,tcp,7340
09:02:14,203.0.113.45,10.10.0.21,22,tcp,3400
09:03:10,203.0.113.45,10.10.0.21,80,tcp,1210
09:04:01,203.0.113.45,10.10.0.21,80,tcp,2210
09:05:44,198.51.100.77,10.10.0.21,22,tcp,18300
09:07:20,198.51.100.77,10.10.0.21,80,tcp,1893
09:09:00,10.10.0.21,10.10.0.31,3306,tcp,6400
09:12:30,10.10.0.21,198.51.100.23,80,tcp,48210
09:13:05,10.10.0.21,198.51.100.23,4444,tcp,920
%% end

%% file alerts.json
[
  {"id": "A-1001", "time": "09:02:14", "rule": "SSH brute force", "host": "web01", "src": "203.0.113.45", "severity": "medium"},
  {"id": "A-1002", "time": "09:03:12", "rule": "Sensitive file served", "host": "web01", "src": "203.0.113.45", "severity": "high"},
  {"id": "A-1003", "time": "09:05:44", "rule": "Login from unusual network", "host": "web01", "src": "198.51.100.77", "severity": "high"},
  {"id": "A-1004", "time": "09:06:02", "rule": "Sudo denied", "host": "web01", "src": "198.51.100.77", "severity": "medium"},
  {"id": "A-1005", "time": "09:12:30", "rule": "Outbound to unknown address", "host": "web01", "src": "10.10.0.21", "severity": "high"},
  {"id": "A-1006", "time": "09:20:00", "rule": "Antivirus definitions updated", "host": "lab-ws", "src": "10.10.0.5", "severity": "low"}
]
%% end

```python run
import csv, json, re
from datetime import datetime, timedelta, timezone

WAT = timezone(timedelta(hours=1))
SYSLOG = """Mar 12 09:10:00 web01 CRON[1418]: (www-data) CMD (/tmp/.cache/update.sh)
Mar 12 09:12:30 web01 kernel: [UFW ALLOW] OUT=eth0 SRC=10.10.0.21 DST=198.51.100.23 PROTO=TCP DPT=80"""

def utc(clock):
    local = datetime.strptime("2026-03-12 " + clock, "%Y-%m-%d %H:%M:%S").replace(tzinfo=WAT)
    return local.astimezone(timezone.utc).strftime("%H:%M:%SZ")

events = []
for line in open("auth.log").read().splitlines() + SYSLOG.splitlines():
    text = re.sub(r" port \d+ ssh2$", "", line.split(": ", 1)[1])
    events.append((utc(line[7:15]), "log", text))
for line in open("access.log"):
    stamp = datetime.strptime(line.split("[")[1].split("]")[0], "%d/%b/%Y:%H:%M:%S %z")
    events.append((stamp.astimezone(timezone.utc).strftime("%H:%M:%SZ"), "web", line.split()[0] + " " + line.split('"')[1]))
for row in csv.DictReader(open("flows.csv")):
    events.append((utc(row["time"]), "flow", f'{row["src"]} -> {row["dst"]}:{row["dst_port"]} {row["bytes"]} bytes'))
for a in json.load(open("alerts.json")):
    if a["host"] == "web01":
        events.append((utc(a["time"]), "alert", a["id"] + " " + a["rule"]))

CLUES = ("203.0.113.", "198.51.100.", "emeka", "update.sh", "10.10.0.21 ->")
story = sorted(e for e in events if e[1] == "alert" or any(clue in e[2] for clue in CLUES))
for when, source, text in story:
    print(when, f"{source:5}", text[:64])
print(len(events), "events,", len(story), "in the story")
```

Every event becomes a tuple `(time, source, text)`, and sorting tuples sorts by their first item, the time. `re.sub()` trims the port numbers off the SSH lines to save space, and `line.split('"')[1]` is the request, the text between the first pair of quotes in an nginx line.

Every time is now an hour earlier than you are used to, which feels odd at first. It is what lets your timeline line up with anyone else's. The story reads straight down: password guessing that fails, the `.env` file downloaded, SQL injection that fails, the emeka login on the second try, a refused `sudo`, a test of the search page, web01 talking to its own database at 08:09Z, the cron job running `update.sh` at 08:10Z, and then 48 KB to the malware server.

One more clock was not in the code. Files record when they were last changed:

```shell sim label="Web server" host="web01"
cat /var/log/syslog
ls -l /tmp/.cache/update.sh
```

`update.sh` changed at 09:09 local time, 08:09Z: the intruder edited it, the database conversation happened in the same minute, and cron ran the new version at the next five-minute mark. The timeline has turned a pile of alerts into a sequence, and a sequence tells you what to check.

## When clocks disagree

A timeline is only as good as the clocks behind it. Suppose web01's clock ran four minutes fast while the router's was right:

```python run
def shift(clock, seconds):
    h, m, s = map(int, clock.split(":"))
    total = h * 3600 + m * 60 + s + seconds
    return f"{total // 3600:02}:{total // 60 % 60:02}:{total % 60:02}"

events = [("09:10:00", "web01", "cron starts update.sh"),
          ("09:12:30", "router", "web01 sends 48,210 bytes to 198.51.100.23")]

for error in (0, 240):
    print(f"web01's clock {error:+} seconds out:")
    seen = [(shift(t, error) if where == "web01" else t, where, what) for t, where, what in events]
    for t, where, what in sorted(seen):
        print("  ", t, f"{where:6}", what)
```

`:02` pads a number with zeros to two digits. With the wrong clock, the cause appears after its effect, and the story falls apart. Servers keep their clocks right by asking time servers on the internet, using **NTP**, the Network Time Protocol; on Ubuntu, `timedatectl` shows `System clock synchronized: yes` when it works. In an incident, check each machine's clock against a trusted one before you trust its logs.

## What the timeline cannot see

A timeline also shows where the evidence stops. Check what period each record covers:

```python run
import csv, json

def span(times):
    return f"{min(times)} to {max(times)}"

print("auth.log   ", span([line[7:15] for line in open("auth.log")]))
print("access.log ", span([line.split(":", 1)[1][:8] for line in open("access.log")]))
print("flows.csv  ", span([row["time"] for row in csv.DictReader(open("flows.csv"))]))
print("alerts.json", span([a["time"] for a in json.load(open("alerts.json"))]))
print("port 8080   no log at all; serving since 08:41")
```

`min()` and `max()` work on text too, and `HH:MM:SS` times compare correctly as text because every part has two digits.

The copies in your evidence folder start a little before 09:00. Chidi's web server on port 8080 has been offering the old database copy since 08:41, and Python's little server writes no log file at all: nobody can say whether anyone downloaded it. Nor can any record say what web01 asked the database at 09:09, or what the 48,210 bytes contained. Write these down as **open questions**. They matter more than anything the timeline does show, because Lesson 4's hardest decision depends on them.

%% question q-time-gaps | multi
Which of these can the evidence you have **not** answer yet?
%% choice correct
Whether anyone downloaded `db-dump-old.sql` from port 8080
%% choice correct
What the 48,210 bytes sent to `198.51.100.23` contained
%% choice correct
What web01 asked the database server at 09:09
%% choice
When the emeka account logged in
%% choice
Which address guessed SSH passwords
%% explain
The login time and the guessing address are in `auth.log`. The other three have no record: the Python server keeps no log, flows record sizes and not contents, and the database does not record each query unless someone switches that on. Saying so plainly is part of a good report.
%% end

## Logs that leave the server

Every log you used so far lives on the machine that was attacked. That is a weakness. An intruder who becomes root can edit or delete them, and a server that is wiped and rebuilt takes its logs with it. The answer is to send a copy of every line, as it is written, to a separate **log server** that the web server can add to but never change.

On Ubuntu, `rsyslog` does this with one line:

```
# /etc/rsyslog.d/90-forward.conf on web01
# Send a copy of every message to the log server, over TCP
*.* @@logs.tundemart.internal:514
```

`*.*` means every kind of message at every level of importance. Two `@` signs mean TCP, which notices lost messages; one means UDP, which does not. Across the internet, the copies should also be encrypted with TLS. While Chidi is there, he should fix the time format too: Ubuntu's `/etc/rsyslog.conf` contains `$ActionFileDefaultTemplate RSYSLOG_TraditionalFileFormat`, which asks for the old style, and commenting it out gives full times such as `2026-03-12T09:05:44.120871+01:00`.

A **SIEM** (security information and event management system) is the next step up: it collects logs from every machine, converts their times and fields to one format, keeps them, lets you search everything at once and raises alerts from rules that look across sources. Wazuh is free and open source; Elastic Security, Splunk and Microsoft Sentinel are common paid ones. TundeMart's hosting company already runs a small one: it produced `alerts.json`. Its most-used feature is the one you have done by hand all lesson, a single search across everything:

```python run
SYSLOG = """Mar 12 08:00:11 web01 systemd[1]: Started A high performance web server and a reverse proxy server.
Mar 12 08:00:12 web01 systemd[1]: Started MySQL Community Server.
Mar 12 09:10:00 web01 CRON[1418]: (www-data) CMD (/tmp/.cache/update.sh)
Mar 12 09:12:30 web01 kernel: [UFW ALLOW] OUT=eth0 SRC=10.10.0.21 DST=198.51.100.23 PROTO=TCP DPT=80"""

sources = {
    "auth.log": open("auth.log").read(),
    "access.log": open("access.log").read(),
    "flows.csv": open("flows.csv").read(),
    "syslog": SYSLOG,
    "bulletin": open("intel-bulletin.txt").read().replace("[.]", "."),
}

def search(indicator):
    print(f"search: {indicator}")
    for name, text in sources.items():
        hits = [line for line in text.splitlines() if indicator in line]
        if hits:
            print(f"  {name:11} {len(hits)}  first: {hits[0][:60]}")

search("198.51.100.23")
search("update.sh")
```

%% file intel-bulletin.txt
LAGOS RETAIL SECURITY NETWORK: member bulletin LRSN-2026-014
Date: 12 March 2026, 08:30 WAT
TLP:GREEN (share with your staff and IT providers, not publicly)

1. Password guessing and web probing against members' shop servers
   since 10 March. Sources: 203.0.113.45, 203.0.113.46 and 203.0.113.52.
   Tools seen in web logs: sqlmap/1.8 and curl/8.5.0.

2. Staff phishing by SMS. Senders pose as "IT Support".
   Links: hxxp://tundemart-staff-login[.]example/verify
          hxxps://adebayo-foods-login[.]example/secure
   Both domains were registered on 9 March 2026.

3. Malware fetched by hacked servers from hxxp://198.51.100[.]23/x.sh
   x.sh SHA-256: 4c4602e34c20524416193fa3abeb583764a1fee29ddfbd6e2af18ed7b10c1b1e
   Infected servers then connect to 198.51.100[.]23 on port 4444.

Report sightings to alerts@lrsn[.]example.
Indicators are defanged: read [.] as a dot and hxxp as http.
%% end

In the lab, `grep` can search several files at once in the same way; `-h` leaves out the file names:

```shell sim label="Analyst workstation"
grep -h 198.51.100.77 evidence/auth.log evidence/access.log
grep 198.51.100.77 evidence/auth.log evidence/access.log evidence/flows.csv
```

%% redteam Wiping the trail
An intruder who becomes root often edits the logs: deletes the lines about their login, clears their shell history or stops logging altogether. A log that suddenly goes quiet, or a gap in an otherwise busy file, is itself a clue. Copies on a separate server defeat it: by the time the intruder is root, the lines describing how they got there have already left.
%% end

%% blueteam Keep logs long enough
Saturday's scan mattered a week later, and the bulletin dates the campaign from Tuesday. Attacks are often found weeks after they began, so keep logs searchable for at least three months and stored for longer if you can. Decide this before an incident; afterwards it is too late.
%% end

%% question q-time-central | choice
Why do security teams send a copy of every log line to a separate server as it is written?
%% choice correct
An intruder who becomes root can change the logs on the server itself, but not copies that have already left it
%% choice
Because copies take less disk space than the original logs
%% choice
Because Linux deletes its logs every hour
%% choice
So that the web server runs faster
%% explain
Logs are evidence, and evidence must be out of the suspect's reach. A separate log server also keeps the logs when the attacked server is wiped, and it puts every machine's records in one place to search.
%% end

## Your turn

%% exercise ex-time-syslog | Syslog time to UTC
Write `syslog_utc(line, year)`. The first 15 characters of `line` are a syslog time written in WAT, such as `Mar 12 09:05:44` or `Mar  2 08:00:01` (a one-digit day has a space before it). Return the time in UTC as text in the form `2026-03-12T08:05:44Z`.
%% starter
from datetime import datetime, timedelta, timezone

WAT = timezone(timedelta(hours=1))

def syslog_utc(line, year):
    # Read line[:15] with the year added, state WAT, convert to UTC
    return ""
%% solution
from datetime import datetime, timedelta, timezone

WAT = timezone(timedelta(hours=1))

def syslog_utc(line, year):
    local = datetime.strptime(f"{year} {line[:15]}", "%Y %b %d %H:%M:%S").replace(tzinfo=WAT)
    return local.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
%% tests
login = "Mar 12 09:05:44 web01 sshd[1290]: Accepted password for emeka from 198.51.100.77 port 52211 ssh2"
expect(syslog_utc(login, 2026), "2026-03-12T08:05:44Z", "the emeka login")
expect(syslog_utc("Mar  2 08:00:01 web01 systemd[1]: Started.", 2026), "2026-03-02T07:00:01Z", "a one-digit day")
expect(syslog_utc("Jan  1 00:30:00 web01 CRON[9]: (root) CMD (backup)", 2026), "2025-12-31T23:30:00Z", "half past midnight WAT is still last year in UTC")
expect(syslog_utc("Dec 31 23:59:59 web01 kernel: tick", 2025), "2025-12-31T22:59:59Z", "the end of a year")
%% hint
`datetime.strptime(f"{year} {line[:15]}", "%Y %b %d %H:%M:%S")` reads the time; a space in the pattern also matches the extra space before a one-digit day.
%% hint
Then `.replace(tzinfo=WAT)`, `.astimezone(timezone.utc)` and `.strftime("%Y-%m-%dT%H:%M:%SZ")`.
%% end

%% exercise ex-time-nginx | nginx time to UTC
Write `nginx_utc(line)` that finds the time stamp between the **first** `[` and the next `]` in an nginx access log line, such as `12/Mar/2026:09:07:20 +0100`, and returns it in UTC in the form `2026-03-12T08:07:20Z`. The offset in the stamp says which zone it was written in.
%% starter
from datetime import datetime, timezone

def nginx_utc(line):
    stamp = ""
    # Cut out the stamp, read it with %z, convert to UTC
    return stamp
%% solution
from datetime import datetime, timezone

def nginx_utc(line):
    stamp = line.split("[", 1)[1].split("]", 1)[0]
    when = datetime.strptime(stamp, "%d/%b/%Y:%H:%M:%S %z")
    return when.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
%% tests
lines = open("access.log").read().splitlines()
expect(nginx_utc(lines[9]), "2026-03-12T08:07:20Z", "the search-page test from 198.51.100.77")
expect(nginx_utc(lines[0]), "2026-03-12T08:00:02Z", "the first line")
expect(nginx_utc('192.0.2.10 - - [12/Mar/2026:08:00:00 +0000] "GET / HTTP/1.1" 200 10 "-" "-"'), "2026-03-12T08:00:00Z", "a server already on UTC")
expect(nginx_utc('192.0.2.10 - - [11/Mar/2026:22:30:00 -0500] "GET / HTTP/1.1" 200 10 "-" "-"'), "2026-03-12T03:30:00Z", "a server five hours behind UTC, the next day in UTC")
expect(nginx_utc('192.0.2.10 - - [12/Mar/2026:09:00:00 +0100] "GET /search?q=[x] HTTP/1.1" 200 10 "-" "-"'), "2026-03-12T08:00:00Z", "brackets later in the line")
%% hint
`line.split("[", 1)[1]` is everything after the first `[`; `.split("]", 1)[0]` keeps what comes before the next `]`.
%% hint
Read it with `datetime.strptime(stamp, "%d/%b/%Y:%H:%M:%S %z")`; `%z` reads `+0100`. Then convert with `.astimezone(timezone.utc)`.
%% end

%% exercise ex-time-merge | Merge the records
Write `timeline(sources)`. `sources` is a dictionary from a source's name to a list of `(time, text)` pairs, where each time is already in the form `2026-03-12T08:05:44Z`. Return one list of strings, `"TIME NAME TEXT"`, sorted by time; when two events share a time, sort by the source's name, then by the text.
%% starter
def timeline(sources):
    rows = []
    # One (time, name, text) tuple for every event, then sort
    return [f"{when} {name} {text}" for when, name, text in rows]
%% solution
def timeline(sources):
    rows = [(when, name, text) for name, events in sources.items() for when, text in events]
    return [f"{when} {name} {text}" for when, name, text in sorted(rows)]
%% tests
src = {"auth": [("2026-03-12T08:05:44Z", "Accepted password for emeka"), ("2026-03-12T08:06:02Z", "sudo refused")],
       "alert": [("2026-03-12T08:05:44Z", "A-1003"), ("2026-03-12T08:12:30Z", "A-1005")],
       "flow": [("2026-03-12T08:09:00Z", "web01 -> db 6400 bytes")]}
expect(timeline(src), ["2026-03-12T08:05:44Z alert A-1003", "2026-03-12T08:05:44Z auth Accepted password for emeka",
                       "2026-03-12T08:06:02Z auth sudo refused", "2026-03-12T08:09:00Z flow web01 -> db 6400 bytes",
                       "2026-03-12T08:12:30Z alert A-1005"], "Thursday's pieces")
expect(timeline({"dns": [("2026-03-11T15:05:02Z", "tablet looks up the fake site")], "auth": []}),
       ["2026-03-11T15:05:02Z dns tablet looks up the fake site"], "a source with no events")
expect(timeline({}), [], "nothing at all")
expect(timeline({"b": [("2026-03-12T09:00:00Z", "y"), ("2026-03-12T09:00:00Z", "x")]}),
       ["2026-03-12T09:00:00Z b x", "2026-03-12T09:00:00Z b y"], "same time and source: by text")
%% hint
A comprehension with two `for` parts flattens the dictionary: `[(when, name, text) for name, events in sources.items() for when, text in events]`.
%% hint
`sorted()` on tuples compares the first items, then the second, then the third, which is exactly time, then name, then text.
%% end

## What you learned

- Every record writes time its own way. Convert each one to **ISO 8601 in UTC** as you read it, and state the time zone you assume: Lagos is UTC plus one hour all year.
- `strptime` reads text into a `datetime`, `%z` reads an offset, `astimezone(timezone.utc)` converts, and sorting `(time, source, text)` tuples builds a **timeline**.
- Clocks must be right before logs can be trusted: NTP keeps them in step. A wrong clock can put a cause after its effect.
- A timeline shows where the evidence stops. Write the **open questions** down: here, the dump on port 8080, the 09:09 database query and the contents of the 48 KB.
- Send copies of every log to a separate log server, and use a **SIEM** to search all of them at once. Keep logs for months, not days.
