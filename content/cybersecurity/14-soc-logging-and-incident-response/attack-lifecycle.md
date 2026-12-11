---
title: "Reading the Attack: Stages, ATT&CK and Weak Links"
---
Tunde does not want 33 lines of timeline. He wants to know how this happened, whether it is over, and how to stop it happening again. To answer, you need to see the attack the way the attacker planned it: not as events, but as a series of **stages**, each one making the next possible.

Thinking in stages does two jobs. It explains the attack in a way a non-technical boss can follow. And it tells the defender where to look next: if you know which stage an attacker reached, you know what usually comes after it, and you can check whether it happened.

## The chain

In 2011, researchers at the defence company Lockheed Martin described attacks as a **kill chain**, borrowing a military idea: a sequence of steps the attacker must complete in order. Their seven stages, matched to Thursday:

| Stage | What it means | At TundeMart |
| --- | --- | --- |
| Reconnaissance | learn about the target | order 10467 gave away Chidi's name and mobile number |
| Weaponisation | build the tool | a fake staff login page on a look-alike domain |
| Delivery | send it to the victim | the "IT Support" text message |
| Exploitation | make it work | Musa types Emeka's password into the page |
| Installation | stay in | the edited `update.sh`, run by cron every five minutes |
| Command and control | steer it remotely | web01 calling `198.51.100.23` on port 4444 |
| Actions on objectives | do what you came for | 48 KB sent out |

The point of the word "chain" is the hopeful part: break any link and that attack fails. The attacker must succeed at every stage; the defender needs to stop only one.

## ATT&CK: a shared vocabulary

The kill chain is a good story but a coarse map. Security teams today mostly use **MITRE ATT&CK**, a free public catalogue of what real attackers have been seen doing, kept up to date by the not-for-profit MITRE Corporation. It has two levels:

- **Tactics** are the attacker's goal at that moment: the *why*. The enterprise matrix has fourteen, from Reconnaissance to Impact.
- **Techniques** are the ways of reaching that goal: the *how*. Each has an ID, such as `T1078` for Valid Accounts, using a real account's password. A dot adds detail: `T1053.003` is Scheduled Task/Job, using cron.

The IDs are the value. "T1078 from a former employee's account" means the same thing to an analyst in Lagos, London or Lima, and every technique's page lists how to detect it and how to prevent it. Here is Thursday, labelled:

```python run
STEPS = [
    ("Mar 01 22:34", "account 5127 reads Chidi's order: his name and mobile", "Reconnaissance", "T1589"),
    ("Mar 09", "tundemart-staff-login.example registered", "Resource Development", "T1583.001"),
    ("Mar 11 15:20", "fake page captures Emeka's password from Musa", "Reconnaissance", "T1598.003"),
    ("Mar 12 09:02", "password guessing from 203.0.113.45 (fails)", "Credential Access", "T1110.001"),
    ("Mar 12 09:03", ".env downloaded: the database password", "Credential Access", "T1552.001"),
    ("Mar 12 09:04", "SQL injection with sqlmap (fails)", "Initial Access", "T1190"),
    ("Mar 12 09:05", "login as emeka with the captured password", "Initial Access", "T1078"),
    ("Mar 12 09:06", "sudo refused", "Privilege Escalation", "T1548.003"),
    ("Mar 12 09:07", "search page tested for cross-site scripting", "Reconnaissance", "T1595"),
    ("Mar 12 09:09", "update.sh edited, so cron runs the attacker's command", "Persistence", "T1053.003"),
    ("Mar 12 09:10", "cron downloads x.sh and runs it", "Execution", "T1059.004"),
    ("Mar 12 09:12", "48,210 bytes to 198.51.100.23 over HTTP", "Command and Control", "T1071.001"),
    ("Mar 12 09:13", "connection to port 4444", "Command and Control", "T1571"),
]

for when, what, tactic, technique in STEPS:
    print(f"{when:13} {tactic:21} {technique:10} {what}")
```

Times are back in Lagos time, as Tunde will read them. Notice that ATT&CK files the fake login page under Reconnaissance: tricking someone into handing over information is "phishing for information", T1598, a different technique from phishing that installs something. Notice too that the attack did not start on Thursday. It started eleven days earlier, with an order page that showed any order to any customer.

The attacker's preparation is visible in the lab:

```shell sim label="Analyst workstation"
whois tundemart-staff-login.example
grep tundemart-staff-login evidence/dns.log
```

The domain was created on 9 March, two days before the text message: a domain that young, imitating your company's name, is a warning sign on its own.

%% question q-chain-tactic | choice
The intruder added a line to `update.sh` so that cron runs their command every five minutes, even after the session ends. Which ATT&CK tactic is that?
%% choice correct
Persistence: keeping access after the first way in is closed
%% choice
Exfiltration: sending data out
%% choice
Reconnaissance: learning about the target
%% choice
Initial Access: getting in for the first time
%% explain
Persistence is anything that keeps the attacker in after a restart, a password change or the end of a session. A scheduled job is a favourite because it runs again and again by itself: kill the process, and five minutes later it is back.
%% end

## What has not been seen yet

Labelling what you saw is half the value. The other half is the list of tactics you have **not** seen, because each one is a question to answer before you can call the incident over:

```python run
TACTICS = ["Reconnaissance", "Resource Development", "Initial Access", "Execution",
           "Persistence", "Privilege Escalation", "Defense Evasion", "Credential Access",
           "Discovery", "Lateral Movement", "Collection", "Command and Control",
           "Exfiltration", "Impact"]

seen = {"Reconnaissance", "Resource Development", "Credential Access", "Initial Access",
        "Privilege Escalation", "Persistence", "Execution", "Command and Control"}
suspected = {"Collection": "what did web01 read from the database at 09:09?",
             "Exfiltration": "what was in the 48,210 bytes?"}

for tactic in TACTICS:
    if tactic in seen:
        print("seen     ", tactic)
    elif tactic in suspected:
        print("SUSPECTED", tactic, "->", suspected[tactic])
    else:
        print("not seen ", tactic)
```

ATT&CK uses American spelling, so the code keeps its names exactly as they appear on the site. "Not seen" never means "did not happen"; it means nobody has looked. The gaps turn into a checklist for Chidi, who as root can read what your account cannot:

- **Defence evasion**: did the intruder delete or change anything to hide? Compare `auth.log` with the hosting company's copy of the alerts.
- **Discovery**: what did they run in their session? The shell history in `/home/emeka/.bash_history`, if they did not clear it.
- **Lateral movement**: did they log in anywhere else, such as the database server?
- **Impact**: did they change anything in the shop, such as prices or orders? Compare the database with last night's backup.

For lateral movement, the flows give a first answer. After the login, which machines did web01 start talking to?

```python run
import csv

login = "09:05:44"
for row in csv.DictReader(open("flows.csv")):
    inside = row["dst"].startswith("10.10.0.")
    if row["src"] == "10.10.0.21" and row["time"] > login:
        where = "INSIDE the network" if inside else "outside"
        print(row["time"], f'{row["dst"]}:{row["dst_port"]:5}', where)
```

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

`row["time"] > login` compares two times as text, which works because both have the same `HH:MM:SS` shape. Only one conversation stayed inside the network: port 3306 on the database server, `10.10.0.31`, in the minute the script was edited. That is the MySQL port, not SSH, so it does not look like a login to another machine; it looks like someone **using** the database password from `.env`. The database server's own logs are the next place to look, and it goes on the list.

## How fast it went

Attacks feel slow when you read about them afterwards. Measure this one:

```python run
from datetime import datetime

musa_typed = datetime.fromisoformat("2026-03-11T16:05:02")
first_try = datetime.fromisoformat("2026-03-12T09:02:14")
login = datetime.fromisoformat("2026-03-12T09:05:44")
data_out = datetime.fromisoformat("2026-03-12T09:12:30")
you_saw = datetime.fromisoformat("2026-03-12T09:15:42")

print("password stolen -> used:", login - musa_typed)
print("login -> data out:      ", data_out - login)
print("first attack -> noticed:", you_saw - first_try)
print("data out -> noticed:    ", you_saw - data_out)
```

`fromisoformat()` reads an ISO 8601 time, and subtracting two `datetime` values gives a `timedelta`, which prints as hours, minutes and seconds. The password was used seventeen hours after it was stolen. From login to data leaving took under seven minutes. You noticed thirteen and a half minutes after the first attack, which is fast by most standards, and still three minutes too late. The time from the start of an attack until someone notices is often called **dwell time**; in many organisations it is measured in days. The lesson for TundeMart is that a high-severity alert needs a person within minutes, not a report at the end of the week.

%% question q-chain-speed | predict
What does this print?

```python
from datetime import datetime
login = datetime(2026, 3, 12, 9, 5, 44)
sudo = datetime(2026, 3, 12, 9, 6, 2)
print(sudo - login)
```
%% answer
0:00:18
%% explain
Subtracting two times gives a `timedelta`, printed as hours, minutes and seconds. Eighteen seconds after logging in, the intruder tried to become root: a sign of someone working from a plan, not exploring.
%% end

## The weak links

Now turn the chain into a plan. For each step, which defence from this course would have broken it?

```python run
CHAIN = [
    ("password captured on the fake page", ["MFA", "phishing training", "block look-alike domains"]),
    ("login as emeka", ["MFA", "close leavers' accounts", "SSH keys only", "SSH from the office only"]),
    ("cron script edited", ["no world-writable scripts"]),
    ("x.sh downloaded and run", ["default-deny outbound"]),
    ("48 KB sent out", ["default-deny outbound", "alerts read within minutes"]),
]

for step, controls in CHAIN:
    print(f"{step:35} <- {', '.join(controls)}")

first_link = {}
for number, (step, controls) in enumerate(CHAIN, 1):
    for control in controls:
        first_link.setdefault(control, number)
print(len(first_link), "different controls;",
      sum(1 for n in first_link.values() if n <= 2), "of them stop it at the login or earlier")
```

`enumerate(CHAIN, 1)` numbers the steps from 1, and `setdefault` records the first step at which each control appears.

Nine controls, most of them from earlier modules, and six of them would have stopped this attack before the intruder had a prompt: MFA and closing leavers' accounts (Module 11), SSH keys only (Module 13), SSH from the office only (Module 12), phishing awareness, and blocking look-alike domains, which Lesson 4 sets up. TundeMart had none of them. That is not bad luck; it is the normal state of a small business that grew fast, and it is why **defence in depth**, several independent layers, matters more than any single clever tool.

%% question q-chain-break | multi
Which of these, already in place on Thursday morning, would by itself have stopped the emeka login at 09:05:44?
%% choice correct
Emeka's account locked on his last day in January
%% choice correct
SSH accepting keys only, with passwords switched off
%% choice correct
SSH allowed only from the office network
%% choice
Blocking outgoing connections by default
%% choice
fail2ban, banning an address after five failed logins
%% explain
The login used the right password on the second try, so fail2ban would never have reached five failures. Blocking outgoing traffic would have stopped the download and the data leaving, but not the login. The other three each make the stolen password useless.
%% end

## Sharing what you found

The bulletin helped you, so send back what you learned. Compare your sightings with it:

```python run
import re

def defang(address):
    head, _, last = address.rpartition(".")
    return f"{head}[.]{last}"

bulletin = open("intel-bulletin.txt").read().replace("[.]", ".")
known = set(re.findall(r"\b\d{1,3}(?:\.\d{1,3}){3}\b", bulletin))

ours = {"198.51.100.77": "logged in as a former employee, Thu 12 Mar 09:05 WAT",
        "198.51.100.23": "malware download and port 4444, Thu 12 Mar 09:10 to 09:13",
        "203.0.113.45": "SSH guessing and .env download, Thu 12 Mar 09:02 to 09:04",
        "203.0.113.52": "web scan, Sat 7 Mar 08:12 to 09:38"}

print("To LRSN (TLP:GREEN). TundeMart sightings:")
for address, what in ours.items():
    status = "known" if address in known else "NEW"
    print(f"  {defang(address):17} {status:5}  {what}")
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

`rpartition(".")` splits at the **last** dot, giving the part before it, the dot and the part after, which is how the bulletin defangs: one `[.]` is enough to stop a link working. Clues like these addresses, domains and file hashes are called **indicators of compromise** (IOCs).

Two items are new to the network: the address that logged in, and the scan from `203.0.113.52` on Saturday 7 March, three days before the date the bulletin gives for the start of the campaign. Add one more indicator: the hash of the script as the intruder left it.

```shell sim label="Web server" host="web01"
cat /tmp/.cache/update.sh
sha256sum /tmp/.cache/update.sh
```

The script's hash identifies this exact edited file; the malware it downloads, `x.sh`, already has its hash in the bulletin.

%% redteam Nothing to install
The intruder brought almost nothing: a stolen password, a text editor, and `curl`, `bash` and `cron`, which were already on the server. Using a system's own tools like this is called **living off the land**. It leaves no unusual program for antivirus to find, which is why behaviour, such as a web server starting conversations or a script changing, often matters more than scanning files.
%% end

%% blueteam Share what you found
Intelligence sharing only works if members give as well as take. Send your sightings back with times, defanged, and say how sure you are. Respect the label: TLP:GREEN means members may share with their staff and IT providers, not publicly, and your report should carry a label of its own.
%% end

## Your turn

%% exercise ex-chain-first | First seen
Write `first_seen(events)`. `events` is a list of `(time, tactic)` pairs in any order, with times written like `2026-03-12T09:05:44`. Return a dictionary from each tactic to the earliest time it was seen.
%% starter
def first_seen(events):
    earliest = {}
    for time, tactic in events:
        # Keep the smaller time for each tactic
        pass
    return earliest
%% solution
def first_seen(events):
    earliest = {}
    for time, tactic in events:
        if tactic not in earliest or time < earliest[tactic]:
            earliest[tactic] = time
    return earliest
%% tests
events = [("2026-03-12T09:07:20", "Reconnaissance"), ("2026-03-12T09:05:44", "Initial Access"),
          ("2026-03-11T15:20:52", "Reconnaissance"), ("2026-03-12T09:13:05", "Command and Control"),
          ("2026-03-12T09:12:30", "Command and Control")]
expect(first_seen(events), {"Reconnaissance": "2026-03-11T15:20:52", "Initial Access": "2026-03-12T09:05:44",
                            "Command and Control": "2026-03-12T09:12:30"}, "Thursday and the day before, out of order")
expect(first_seen([("2026-03-12T09:09:00", "Persistence")]), {"Persistence": "2026-03-12T09:09:00"}, "a single event")
expect(first_seen([]), {}, "no events")
%% hint
ISO times compare correctly as text, so `time < earliest[tactic]` tells you which came first.
%% hint
Store the time when the tactic is new **or** the time is earlier: `if tactic not in earliest or time < earliest[tactic]:`.
%% end

%% exercise ex-chain-minutes | How long?
Write `minutes_between(start, end)`. Both are ISO 8601 times such as `2026-03-11T16:05:02`, and `end` is never before `start`. Return the number of whole minutes between them, rounded down.
%% starter
from datetime import datetime

def minutes_between(start, end):
    # Read both, subtract, turn the difference into minutes
    return 0
%% solution
from datetime import datetime

def minutes_between(start, end):
    gap = datetime.fromisoformat(end) - datetime.fromisoformat(start)
    return int(gap.total_seconds() // 60)
%% tests
expect(minutes_between("2026-03-11T16:05:02", "2026-03-12T09:05:44"), 1020, "password stolen to password used")
expect(minutes_between("2026-03-12T09:05:44", "2026-03-12T09:12:30"), 6, "login to data out, rounded down")
expect(minutes_between("2026-03-12T09:02:14", "2026-03-12T09:15:42"), 13, "first attack to noticed")
expect(minutes_between("2026-03-12T09:00:00", "2026-03-12T09:00:00"), 0, "the same moment")
expect(minutes_between("2026-02-28T23:30:00", "2026-03-01T00:30:00"), 60, "across the end of a month")
%% hint
`datetime.fromisoformat(text)` reads each time; subtracting them gives a `timedelta`.
%% hint
`gap.total_seconds()` is the whole gap in seconds, including days. `// 60` divides and rounds down; wrap it in `int()`.
%% end

%% exercise ex-chain-defang | Defang an indicator
Write `defang(indicator)` the way the bulletin does it. If the indicator starts with `http`, change those four letters to `hxxp`. Then replace the **last** dot of the host name with `[.]`: the host name is the part between `://` and the next `/` when there is a `://`, and the whole indicator otherwise. Leave everything else alone, and leave a host with no dot unchanged.
%% starter
def defang_host(host):
    head, dot, tail = host.rpartition(".")
    return head + "[.]" + tail if dot else host

def defang(indicator):
    # http -> hxxp, then defang the host part only
    return indicator
%% solution
def defang_host(host):
    head, dot, tail = host.rpartition(".")
    return head + "[.]" + tail if dot else host

def defang(indicator):
    if indicator.startswith("http"):
        indicator = "hxxp" + indicator[4:]
    if "://" not in indicator:
        return defang_host(indicator)
    scheme, rest = indicator.split("://", 1)
    host, slash, path = rest.partition("/")
    return scheme + "://" + defang_host(host) + slash + path
%% tests
expect(defang("198.51.100.77"), "198.51.100[.]77", "an address")
expect(defang("tundemart-staff-login.example"), "tundemart-staff-login[.]example", "a domain")
expect(defang("http://198.51.100.23/x.sh"), "hxxp://198.51.100[.]23/x.sh", "a link: only the host changes")
expect(defang("https://adebayo-foods-login.example/secure"), "hxxps://adebayo-foods-login[.]example/secure", "https")
expect(defang("http://tundemart-staff-login.example"), "hxxp://tundemart-staff-login[.]example", "a link with no path")
expect(defang("alerts@lrsn.example"), "alerts@lrsn[.]example", "an email address")
expect(defang("localhost"), "localhost", "no dot to defang")
%% hint
After changing `http`, check for `://`. If there is none, the whole indicator is the host: return `defang_host(indicator)`.
%% hint
Otherwise split once at `://`, then `rest.partition("/")` gives the host, the `/` (or nothing) and the path. Defang only the host and glue the pieces back together.
%% end

## What you learned

- Attacks happen in **stages**, each making the next possible. The **kill chain** names seven; break any link and that attack fails.
- **MITRE ATT&CK** is the shared vocabulary: fourteen **tactics** (why) and many **techniques** (how), each with an ID such as `T1078`.
- Map what you saw, then list the tactics you have **not** seen: each is a question to answer before the incident is over.
- Measure the speed: here, under seven minutes from login to data leaving. High-severity alerts need a person within minutes.
- Turn the chain into a plan: several independent defences, **defence in depth**, each breaking a different link. Share defanged **indicators of compromise** with the people who warned you.
