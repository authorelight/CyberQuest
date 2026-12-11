---
title: "Which Alert First? Triage and Escalation"
---
It is 09:15 on Thursday. You are logged in to the shop server, web01, and you type `w` to see who else is there.

```shell sim label="Web server" host="web01"
w
last
```

Two people are logged in: you, from your workstation, and **emeka**, from `198.51.100.77`, since 09:05. Emeka left TundeMart in January. `last` adds that the account has not logged in at any other time since its records began on 2 March.

This module is about what happens next. A **security operations centre** (SOC) is the team, or at TundeMart the one trainee, that watches for attacks, and **incident response** is the work of stopping one, cleaning up and learning from it. This lesson covers the first quarter of an hour: deciding what matters, checking it is real, telling the right person and making the first safe move. The next lessons build the full timeline, read the attack stage by stage and clean up.

## Triage: most urgent first, not first in

A hospital's emergency department does not treat patients in the order they arrive. A nurse sees each one briefly and decides who needs a doctor now, who can wait an hour and who can go home. That sorting is called **triage**, and security teams borrowed the word. You have a queue of alerts, never enough time, and one question for each: how urgent is it?

The queue lives in the alert file you parsed in Module 5:

```shell sim label="Analyst workstation"
cat evidence/alerts.json
```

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
import json

alerts = json.load(open("alerts.json"))
for a in alerts:
    print(a["time"], a["id"], f'{a["severity"]:6}', f'{a["src"]:13}', a["rule"])
```

`f'{a["severity"]:6}'` pads the text to six characters so the columns line up. In Module 5 you sorted these worst first. Severity is a start, but it is the monitoring tool's guess, made before anyone looked. Triage asks four questions of every alert:

1. **Is it real?** An alert about something that did not happen is a **false positive**.
2. **Is it bad?** A real event can be harmless. A-1006 is your own workstation updating its antivirus: real, expected, nothing to do. Many teams call that a **benign positive**.
3. **Did it work?** A failed attack is useful to know about; a successful one is an emergency.
4. **What is it connected to?** One attack usually sets off several alerts.

## Did it work?

A-1001 says someone guessed SSH passwords. The alert cannot say whether a guess succeeded, but the log can. Count the failed and accepted logins from each address:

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
import re
from collections import Counter

outcomes = Counter()
for line in open("auth.log"):
    found = re.search(r"(Failed|Accepted) \w+ for (?:invalid user )?\S+ from (\S+)", line)
    if found:
        result, address = found.groups()
        outcomes[address, result] += 1

for (address, result), count in sorted(outcomes.items()):
    print(f"{address:15} {result:8} {count}")
```

The pattern reads "Failed or Accepted, a word, `for`, maybe `invalid user`, a name, `from`, an address"; `(?:...)` is a group that is matched but not kept. A `Counter` with a pair as its key counts each address and result together.

The guessing from `203.0.113.45` failed eight times out of eight. The login from `198.51.100.77` failed once and then worked. Nobody guesses a password in two tries; whoever sat at that address already knew it. Module 11 explained how: Musa typed the password into a fake login page on Wednesday. So A-1001 is real but failed, and A-1003 is real and worked. The second is the emergency.

Notice what you can and cannot say. The account is Emeka's; that does not make the person Emeka. Anyone holding the captured password could be at that keyboard. Write "someone using the emeka account", never "Emeka".

## Alerts come in families

Five alerts on one server in ten minutes are rarely five separate problems. Grouping them by source is the first cut:

```python run
import json

families = {}
for a in json.load(open("alerts.json")):
    families.setdefault(a["src"], []).append(a["id"])

for source, ids in families.items():
    print(f"{source:15}", ids)
```

`setdefault(key, [])` returns the list for that key, creating an empty one first if needed, so `.append()` always has a list to add to. The same pattern built Module 5's tables.

Two families make sense at once: `203.0.113.45` guessed passwords and then downloaded `.env`; `198.51.100.77` logged in and then tried to become root. A-1005 is the odd one: its source is web01 itself. Grouping by address cannot connect it to anything. Grouping by **time and machine** can: it fired on the same server, six minutes after the intruder logged in. Linking alerts that belong to one story is called **correlation**, and it is most of what a SOC analyst does all day.

%% question q-triage-pair | predict
What does this print?

```python
lines = ["Failed password for root from 203.0.113.45",
         "Failed password for emeka from 198.51.100.77",
         "Accepted password for emeka from 198.51.100.77"]
failed = {l.split()[-1] for l in lines if l.startswith("Failed")}
accepted = {l.split()[-1] for l in lines if l.startswith("Accepted")}
print(failed & accepted)
```
%% answer
{'198.51.100.77'}
%% explain
The last word of each line is the address. `&` keeps the addresses in both sets: the ones that failed **and** later succeeded. That pattern deserves a close look, because a password that works after a few tries was either guessed or already known.
%% end

## What does the outside world know?

Your own logs see one shop. Other organisations may have seen the same attacker. Adding outside knowledge to an alert is called **enrichment**, and Tunde's membership of the Lagos Retail Security Network pays off here:

```shell sim label="Analyst workstation"
cat evidence/intel-bulletin.txt
```

The bulletin writes addresses with `[.]` instead of a dot so nobody can click them by accident; that is called **defanging**. To compare, undo it first:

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

```python run
import json, re

text = open("intel-bulletin.txt").read().replace("[.]", ".")
known_bad = set(re.findall(r"\b\d{1,3}(?:\.\d{1,3}){3}\b", text))
print("bulletin:", sorted(known_bad))

for a in json.load(open("alerts.json")):
    note = "named in the bulletin" if a["src"] in known_bad else ""
    print(a["id"], f'{a["src"]:15}', note)
```

The pattern means one to three digits, then three more groups of a dot and one to three digits: an IPv4 address. `\b` stops it matching in the middle of a longer number.

The password guesser is a known attacker who has been working through the city's shops since Tuesday. `198.51.100.77` is not in the bulletin, which proves nothing: a bulletin lists what others have seen, not everything that exists. And A-1005 has no outside address in it at all. The alert only says web01 talked to "an unknown address". To find out which, look at the flows within a minute of it:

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

```python run
import csv

def seconds(clock):
    h, m, s = map(int, clock.split(":"))
    return h * 3600 + m * 60 + s

alert_time = seconds("09:12:30")
for row in csv.DictReader(open("flows.csv")):
    gap = seconds(row["time"]) - alert_time
    if row["src"] == "10.10.0.21" and abs(gap) <= 60:
        print(f'{gap:+4} s  {row["dst"]}:{row["dst_port"]}  {int(row["bytes"]):,} bytes')
```

`map(int, ...)` turns the three pieces of the clock into numbers, and `{gap:+4}` always shows a sign, so you can see which events came after the alert.

Both connections went to `198.51.100.23`, the bulletin's malware server, and the second used port 4444, exactly as the bulletin describes for "infected servers". A-1005 is not a curiosity: it is web01 calling its new owner.

## Is it still happening?

An alert describes the past. Before you raise the alarm, check the present:

```shell sim label="Web server" host="web01"
ss -tnp
ps -ef
```

The SSH connection from `198.51.100.77` is still open, web01 is still connected to `198.51.100.23`, and process 1420 is running `/tmp/.cache/update.sh` as `www-data`. It is happening now.

%% blueteam Notes are evidence
Rule 6 asks you to write down every command, with the time. In an incident those notes become evidence. Once the session is closed, the output of `w`, `ss` and `ps` from 09:15 is the only record that it existed, so copy the output itself into your notes, not a summary, and do it before anything changes.
%% end

%% question q-triage-emergency | choice
Which finding turns this from "put it in Friday's report" into "phone Zainab now"?
%% choice correct
Someone using the emeka account is still logged in, and web01 is still connected to the bulletin's malware server
%% choice
Eight failed password guesses from `203.0.113.45`
%% choice
A-1002 has the highest severity and came first
%% choice
The antivirus update on your workstation
%% explain
The password guessing failed, and the `.env` download, though serious, is over. What makes it an emergency is an attack that is **working and still running**: a live session and a server talking to a known malware address. Every minute it runs, more can leave.
%% end

## Telling the right person

Rule 7 of your rules of engagement names the person to call: Zainab Yusuf, the emergency stop. A live intruder qualifies. Under stress people ramble, so SOC teams use a fixed shape for the message: what, when, where, the impact, what has been done and what is needed. A checklist catches the part you forgot:

```python run
message = {
    "WHAT": "someone is logged in to the shop server as emeka",
    "WHEN": "since 09:05:44, and still connected at 09:15:42",
    "IMPACT": "the server runs a program from 198.51.100.23, the bulletin's malware server; 48,210 bytes went there at 09:12:30",
    "DONE": "nothing changed yet; w, ss and ps output saved in my notes",
    "NEED": "your yes to block both addresses now, and Chidi to end the session and stop his port 8080 server",
}

for part in ["WHAT", "WHEN", "WHERE", "IMPACT", "DONE", "NEED"]:
    print(f"{part:7}{message.get(part, '*** MISSING ***')}")
```

`message.get(part, default)` returns the default when a key is missing, instead of stopping with an error. The check found a gap: the message never says which machines are involved. Add `"WHERE": "web01 (10.10.0.21), from 198.51.100.77"` to the dictionary and run it again.

Every line is a fact with a time, and the message ends with a decision for Zainab to make. It does not say "customer data was stolen": a flow shows that 48 KB left, not what it was. The `NEED` line also asks for Chidi's forgotten web server on port 8080 to be stopped, because Module 3 found it offering an old copy of the customer database to anyone.

%% question q-triage-message | multi
Which of these belong in your message to Zainab?
%% choice correct
"Someone is logged in as emeka from 198.51.100.77 since 09:05:44"
%% choice correct
"I have saved the output of w, ss and ps; I have changed nothing"
%% choice correct
"I need your permission to block both addresses now"
%% choice
"Emeka has hacked the shop"
%% choice
"Customer data has been stolen"
%% explain
Give facts with times, what you have done and the decision you need. "Emeka has hacked the shop" names a person the evidence does not identify: the password was captured by a fake page. "Customer data has been stolen" is a guess; what you know is that 48 KB went to the malware server.
%% end

## The first move: block, with permission

Zainab says yes at 09:22 and calls Chidi, who is at his desk. You have `sudo` rights for the firewall (Module 12), so you make the first move: nothing new in from the intruder's address, and nothing out to the malware server. This is no longer testing; it is a change to a live server, which is why it waited for Zainab's yes and not only for your rights.

```shell sim label="Web server" host="web01"
sudo ufw insert 1 deny from 198.51.100.77
sudo ufw deny out to 198.51.100.23
sudo ufw status numbered
ss -tnp
```

`insert 1` puts the block at the top, because the first matching rule wins and rule 2 allows SSH from anywhere. Then look at `ss -tnp` again: both connections are **still open**. ufw lets packets from connections that are already established through before it reads your rules, so a block stops the next connection, not the current one. Ending the session and stopping the job need root, and that is Chidi's work in Lesson 4. Your blocks make sure that when he ends them, they cannot come straight back.

%% redteam Hiding in the queue
Attackers know that most alert queues are long and most alerts are noise. A team that has learned to skim past "Outbound to unknown address" gives an intruder hours. Thursday's attacker made no effort to be quiet; A-1005 still sat unread. Every alert you cannot act on trains people to ignore the next one, which is why removing useless alerts is part of defence.
%% end

## Your turn

%% exercise ex-triage-success | Success after failures
Write `password_logins(lines)`. `lines` is a list of `auth.log` lines. For every `Accepted password` line, in order, add a tuple `(address, user, failures)`, where `failures` is the number of earlier `Failed password` lines from the same address. Failures for invalid users count too. Ignore every other line, including `Accepted publickey`.
%% starter
import re

def password_logins(lines):
    failures = {}
    found = []
    for line in lines:
        match = re.search(r"(Failed|Accepted) password for (?:invalid user )?(\S+) from (\S+)", line)
        # Count failures per address; record each accepted login
    return found
%% solution
import re

def password_logins(lines):
    failures = {}
    found = []
    for line in lines:
        match = re.search(r"(Failed|Accepted) password for (?:invalid user )?(\S+) from (\S+)", line)
        if not match:
            continue
        result, user, address = match.groups()
        if result == "Failed":
            failures[address] = failures.get(address, 0) + 1
        else:
            found.append((address, user, failures.get(address, 0)))
    return found
%% tests
lines = open("auth.log").read().splitlines()
expect(password_logins(lines), [("198.51.100.77", "emeka", 1)], "Thursday's log")
guess = ["Failed password for root from 203.0.113.9 port 1 ssh2"] * 30 + ["Accepted password for root from 203.0.113.9 port 1 ssh2"]
expect(password_logins(guess), [("203.0.113.9", "root", 30)], "a guess that worked after 30 tries")
expect(password_logins(["Accepted publickey for chidi from 10.10.0.7 port 51122 ssh2"]), [], "key logins are not password logins")
other = ["Failed password for invalid user admin from 203.0.113.45 port 1 ssh2", "Accepted password for zainab from 10.10.0.12 port 2 ssh2"]
expect(password_logins(other), [("10.10.0.12", "zainab", 0)], "failures from another address do not count")
expect(password_logins([]), [], "an empty log")
%% hint
After `if not match: continue`, unpack the three groups: `result, user, address = match.groups()`.
%% hint
For a failure, add one to `failures[address]` with `failures.get(address, 0) + 1`. For a success, append `(address, user, failures.get(address, 0))`.
%% end

%% exercise ex-triage-chains | Same machine, same story
Write `chains(alerts, minutes)`. Each alert is a dictionary with `"id"`, `"time"` (such as `"09:05:44"`) and `"host"`. Put alerts on the same host in one group while each comes no more than `minutes` after the one before it on that host; a longer gap or another host starts a new group. Return a list of groups, each a list of ids in time order, with the groups ordered by their first alert's time. The helper `seconds()` is given.
%% starter
def seconds(clock):
    h, m, s = map(int, clock.split(":"))
    return h * 3600 + m * 60 + s

def chains(alerts, minutes):
    groups, previous = [], None
    for a in sorted(alerts, key=lambda a: (a["host"], a["time"])):
        t = seconds(a["time"])
        # Join the last group, or start a new one
        previous = (a["host"], t)
    groups.sort(key=lambda g: g[0]["time"])
    return [[a["id"] for a in g] for g in groups]
%% solution
def seconds(clock):
    h, m, s = map(int, clock.split(":"))
    return h * 3600 + m * 60 + s

def chains(alerts, minutes):
    groups, previous = [], None
    for a in sorted(alerts, key=lambda a: (a["host"], a["time"])):
        t = seconds(a["time"])
        if previous and a["host"] == previous[0] and t - previous[1] <= minutes * 60:
            groups[-1].append(a)
        else:
            groups.append([a])
        previous = (a["host"], t)
    groups.sort(key=lambda g: g[0]["time"])
    return [[a["id"] for a in g] for g in groups]
%% tests
import json
alerts = json.load(open("alerts.json"))
expect(chains(alerts, 10), [["A-1001", "A-1002", "A-1003", "A-1004", "A-1005"], ["A-1006"]], "Thursday, 10 minutes")
expect(chains(alerts, 5), [["A-1001", "A-1002", "A-1003", "A-1004"], ["A-1005"], ["A-1006"]], "Thursday, 5 minutes")
mixed = [{"id": "x1", "time": "10:00:00", "host": "a"}, {"id": "y1", "time": "10:01:00", "host": "b"}, {"id": "x2", "time": "10:02:00", "host": "a"}]
expect(chains(mixed, 5), [["x1", "x2"], ["y1"]], "two machines at once")
edge = [{"id": "p", "time": "10:00:00", "host": "a"}, {"id": "q", "time": "10:05:00", "host": "a"}]
expect(chains(edge, 5), [["p", "q"]], "exactly five minutes apart stays together")
expect(chains(list(reversed(alerts)), 10)[0][0], "A-1001", "order of the input does not matter")
expect(chains([], 5), [], "no alerts")
%% hint
An alert joins the last group when there **is** a previous alert, it is on the same host (`previous[0]`), and the gap `t - previous[1]` is at most `minutes * 60`.
%% hint
Otherwise start a new group with `groups.append([a])`. Sorting by `(host, time)` first means each host's alerts arrive together and in order.
%% end

%% exercise ex-triage-bulletin | Read the bulletin
Write `bulletin_addresses(text)` that replaces every `[.]` in `text` with a dot and returns a sorted list, without repeats, of the IPv4 addresses in it.
%% starter
import re

def bulletin_addresses(text):
    # Refang, then find every address
    return []
%% solution
import re

def bulletin_addresses(text):
    text = text.replace("[.]", ".")
    return sorted(set(re.findall(r"\b\d{1,3}(?:\.\d{1,3}){3}\b", text)))
%% tests
expect(bulletin_addresses(open("intel-bulletin.txt").read()), ["198.51.100.23", "203.0.113.45", "203.0.113.46", "203.0.113.52"], "the LRSN bulletin")
expect(bulletin_addresses("seen: 10[.]0[.]0[.]1, and again 10.0.0.1"), ["10.0.0.1"], "defanged and plain are the same address")
expect(bulletin_addresses("tools: sqlmap/1.8 and OpenSSH 8.9p1 on Ubuntu 22.04"), [], "version numbers are not addresses")
expect(bulletin_addresses(""), [], "an empty bulletin")
%% hint
`text.replace("[.]", ".")` undoes the defanging. Then `re.findall()` with the address pattern from the lesson finds them all.
%% hint
`sorted(set(...))` removes repeats and sorts in one line.
%% end

## What you learned

- **Triage** sorts by urgency, not arrival. Ask of every alert: is it real, is it bad, did it work, and what is it connected to?
- A login that succeeds after one or two failures means the password was known, not guessed. Name the account, never the person: a stolen password can be used by anyone.
- **Correlation** links alerts by source, machine and time; **enrichment** adds outside knowledge such as an intelligence bulletin. Undo defanging before comparing.
- Check the present before raising the alarm, and save the output of `w`, `ss` and `ps` first: it is evidence.
- Escalate with facts and times: what, when, where, impact, done, need. Change a live server only with permission. A firewall block stops new connections; an open session must be ended separately.
