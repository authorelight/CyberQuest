---
title: Turning Log Lines into Records
---
Zainab has been watching the investigation with growing worry. "You found the password guessing by reading the log line by line. That worked for fourteen lines. Our shop writes thousands of lines a day, and you will not be here next month. Could a program do the first read every morning, and tell us only what matters?"

It can, and in this module you will build that program piece by piece: a small **triage bot**. Triage is the word hospitals use for deciding who needs help first, and it means the same thing here: sort the evidence so a person looks at the important parts first. The first piece is the most important: turning a line of text, which a computer cannot reason about, into a **record** with named parts that it can count, sort and compare.

## From a line to a record

Here are the first lines of the SSH log you met in Module 2:

```shell sim label="Analyst workstation"
head -3 evidence/auth.log
wc -l evidence/auth.log evidence/access.log
```

Every line has the same shape: month, day, time, host, program, then a free-text message. `split()` with `maxsplit=5` makes exactly five cuts, so the message stays in one piece however many spaces it contains:

```python run
line = "Mar 12 09:02:14 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2"
parts = line.split(maxsplit=5)
print(parts)
print("Time:", parts[2])
print("Message:", parts[5])
```

A list of parts is better than one long string, but `parts[2]` does not say what it holds. A **dictionary** with named fields does. That is a record:

```python run
line = "Mar 12 09:02:14 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2"

def parse_line(line):
    month, day, time, host, program, message = line.split(maxsplit=5)
    return {"time": time, "host": host,
            "program": program.split("[")[0].rstrip(":"), "message": message}

record = parse_line(line)
print(record)
print(record["program"], "at", record["time"])
```

`month, day, time, host, program, message = ...` stores the six parts in six names at once. `split("[")[0]` keeps the program's name before its process number, and `rstrip(":")` removes a colon from the end, so `sshd[1250]:` and `sudo:` both come out clean.

## One function, every line

The point of a function is that it does the same careful job on every line. The log is attached to this lesson:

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
def parse_line(line):
    month, day, time, host, program, message = line.split(maxsplit=5)
    return {"time": time, "host": host,
            "program": program.split("[")[0].rstrip(":"), "message": message}

records = []
for line in open("auth.log").read().splitlines():
    records.append(parse_line(line))

print(len(records), "records")
for record in records[-3:]:
    print(f"{record['time']}  {record['program']:<5} {record['message'][:50]}")
```

`records[-3:]` is the last three items. In the f-string, `:<5` pads the program name to five characters so the columns line up, and `[:50]` keeps the first fifty characters of each message.

## Reading the message

The message is where the meaning is, and it comes in several shapes:

- `Failed password for root from 203.0.113.45 port 40118 ssh2`
- `Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2`
- `Accepted password for emeka from 198.51.100.77 port 52211 ssh2`
- `emeka : user NOT in sudoers ; ...` (a different program, a different shape)

The address always comes after the word `from`, and the user after `for` (with `invalid user` in front when the account does not exist). There is a trap here, explained below, so the function splits at the **last** ` from `, using `rsplit(" from ", 1)`:

```python run
def details(message):
    if message.startswith("Failed password"):
        event = "failed"
    elif message.startswith("Accepted"):
        event = "accepted"
    else:
        return {"event": "other", "user": None, "ip": None}
    left, right = message.rsplit(" from ", 1)
    user = left.split(" for ", 1)[1].removeprefix("invalid user ")
    ip = right.split()[0]
    return {"event": event, "user": user, "ip": ip}

print(details("Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2"))
print(details("Accepted password for emeka from 198.51.100.77 port 52211 ssh2"))
print(details("emeka : user NOT in sudoers ; TTY=pts/1"))
```

`startswith()` tests how a text begins, and `removeprefix()` takes a given beginning off when it is there. `None` is Python's value for "nothing here".

Why the last ` from `? Because part of every failed-login line is **chosen by the attacker**: the user name. SSH writes down whatever name the client sends, spaces and all.

```python run
message = "Failed password for invalid user x from 10.10.0.7 from 203.0.113.99 port 4022 ssh2"
print("First from:", message.split(" from ")[1].split()[0])
print("Last from: ", message.rsplit(" from ", 1)[1].split()[0])
```

The attacker at `203.0.113.99` picked the user name `x from 10.10.0.7`. A parser that trusts the first ` from ` blames Chidi's laptop, and an automatic blocker built on it would lock out the developer instead of the attacker. The real address is written by SSH itself, after everything the attacker controls.

%% redteam Writing your own evidence
Attackers put fake details into anything that ends up in a log: user names, `User-Agent` headers, search terms. Tools that read logs with careless patterns have been tricked into blocking innocent addresses or hiding real ones.
%% end

%% question q-rec-from | predict
What does this program print?

```python
message = "Failed password for invalid user x from 10.10.0.7 from 203.0.113.99 port 4022 ssh2"
print(message.split(" from ")[1].split()[0], message.rsplit(" from ", 1)[1].split()[0])
```
%% answer
10.10.0.7 203.0.113.99
%% explain
`split(" from ")` cuts at every ` from `, and piece `[1]` starts with the address the attacker typed into the user name. `rsplit(" from ", 1)` makes one cut at the **last** ` from `, which is where SSH writes the real address. Parse from the end, where the attacker cannot reach.
%% end

## Lines that do not fit

Real logs contain surprises: a blank line, a line cut short when a disk filled up, a message from a program you have never seen. A parser must not crash on them, because one odd line would stop the whole morning report. It must not quietly drop them either, because a line that does not fit is often the interesting one.

```python run
def parse_line(line):
    month, day, time, host, program, message = line.split(maxsplit=5)
    return {"time": time, "host": host,
            "program": program.split("[")[0].rstrip(":"), "message": message}

lines = ["Mar 12 09:02:19 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2",
         "",
         "Mar 12 09:0",
         "Mar 12 09:02:21 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2"]

records, skipped = [], []
for number, line in enumerate(lines, start=1):
    try:
        records.append(parse_line(line))
    except ValueError:
        skipped.append(number)

print(len(records), "records read")
print("Lines that did not fit:", skipped)
```

`try` runs the indented lines, and if they raise a `ValueError` (here, "not enough values to unpack"), Python jumps to `except` instead of stopping. `enumerate(lines, start=1)` gives each line with its number, counting from 1, so the report can say exactly which lines to look at by hand.

%% question q-rec-skip | choice
The morning triage program meets a line it cannot read. What should it do?
%% choice
Stop with an error, so someone fixes the program
%% choice
Skip the line silently, because odd lines are usually noise
%% choice correct
Skip the line, but count it and list its line number in the report
%% explain
Crashing loses the whole report over one line, and skipping silently hides exactly the lines an attacker might have tampered with. Counting and listing skipped lines keeps the report going and tells a person where to look.
%% end

## Counting and timing

With records, questions become short loops. Who failed to log in, how often, and how fast?

```python run
from datetime import datetime

def parse_line(line):
    month, day, time, host, program, message = line.split(maxsplit=5)
    return {"time": time, "message": message}

seen = {}
for line in open("auth.log").read().splitlines():
    record = parse_line(line)
    message = record["message"]
    if message.startswith("Failed password"):
        ip = message.rsplit(" from ", 1)[1].split()[0]
        if ip not in seen:
            seen[ip] = {"count": 0, "first": record["time"]}
        seen[ip]["count"] += 1
        seen[ip]["last"] = record["time"]

for ip, info in seen.items():
    start = datetime.strptime(info["first"], "%H:%M:%S")
    end = datetime.strptime(info["last"], "%H:%M:%S")
    seconds = (end - start).total_seconds()
    print(f"{ip:<15} {info['count']} failures in {seconds:.0f} seconds")
```

`datetime.strptime()` reads a time written as text, using a pattern (`%H` hours, `%M` minutes, `%S` seconds), and subtracting two times gives the gap between them. Eight guesses in 23 seconds is one every three seconds, day and night if nobody stops it: a program, not a person typing.

## Logs shaped like spreadsheets

Some evidence comes as **CSV** (comma-separated values): one row per line, commas between the columns and a header row naming them. The network flow records from the router are like this:

```shell sim label="Analyst workstation"
cut -d, -f2,3,6 evidence/flows.csv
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

Python's `csv` module reads each row straight into a record, using the header row for the names:

```python run
import csv
import ipaddress

office = ipaddress.ip_network("10.10.0.0/24")
totals = {}
for row in csv.DictReader(open("flows.csv")):
    src = ipaddress.ip_address(row["src"])
    dst = ipaddress.ip_address(row["dst"])
    if src in office and dst not in office:
        totals[row["dst"]] = totals.get(row["dst"], 0) + int(row["bytes"])

print("Data sent out of the office network:", totals)
```

`csv.DictReader` gives each row as a dictionary such as `{"time": "09:12:30", "src": "10.10.0.21", ...}`. Every value is text, so `int()` turns the byte count into a number before adding. The answer is the clue from Module 3, found in four lines: about 48 KB left the shop server for `198.51.100.23`.

%% blueteam Keep the raw logs
A parser is a lens, not the evidence. Keep the original log files unchanged and read copies, so that if your parser has a bug, or a court or insurer asks, the untouched original is still there.
%% end

## Your turn

%% exercise ex-rec-fields | Time and program
`line` holds one line of the SSH log. Split it and print the time and the program's name, without its process number, separated by a space.

```output
09:05:44 sshd
```
%% starter
line = "Mar 12 09:05:44 web01 sshd[1290]: Accepted password for emeka from 198.51.100.77 port 52211 ssh2"
# Print the time and the program's name
%% solution
line = "Mar 12 09:05:44 web01 sshd[1290]: Accepted password for emeka from 198.51.100.77 port 52211 ssh2"
parts = line.split(maxsplit=5)
print(parts[2], parts[4].split("[")[0])
%% tests
expect_output("09:05:44 sshd")
check(calls("split"), "splits the line instead of typing the answer")
%% hint
`line.split(maxsplit=5)` gives six parts: the time is `parts[2]` and the program is `parts[4]`.
%% hint
`parts[4]` is `sshd[1290]:`. `.split("[")[0]` keeps everything before the bracket.
%% end

%% exercise ex-rec-event | One line, one record
Write a function `parse_event(line)` that takes one line of the SSH log and returns a record with four keys:

- `"time"`: the time, such as `"09:02:14"`
- `"event"`: `"failed"` for `Failed password` lines, `"accepted"` for `Accepted` lines, `"other"` for anything else
- `"user"` and `"ip"`: for failed and accepted lines, the user name (without `invalid user `) and the address after the **last** ` from `; `None` for other lines

For example, the first failed line returns `{"time": "09:02:14", "event": "failed", "user": "admin", "ip": "203.0.113.45"}`.
%% starter
def parse_event(line):
    # Split off the time and message, then read the message
    pass
%% solution
def parse_event(line):
    parts = line.split(maxsplit=5)
    time, message = parts[2], parts[5]
    if message.startswith("Failed password"):
        event = "failed"
    elif message.startswith("Accepted"):
        event = "accepted"
    else:
        return {"time": time, "event": "other", "user": None, "ip": None}
    left, right = message.rsplit(" from ", 1)
    user = left.split(" for ", 1)[1].removeprefix("invalid user ")
    return {"time": time, "event": event, "user": user, "ip": right.split()[0]}
%% tests
log = open("auth.log").read().splitlines()
expect(parse_event(log[1]), {"time": "09:02:14", "event": "failed", "user": "admin", "ip": "203.0.113.45"}, "an invalid user")
expect(parse_event(log[3]), {"time": "09:02:19", "event": "failed", "user": "root", "ip": "203.0.113.45"}, "a real account")
expect(parse_event(log[11]), {"time": "09:05:44", "event": "accepted", "user": "emeka", "ip": "198.51.100.77"}, "Emeka's login")
expect(parse_event(log[12]), {"time": "09:06:02", "event": "other", "user": None, "ip": None}, "the sudo line")
expect(parse_event("Mar 12 09:20:01 web01 sshd[1400]: Failed password for invalid user x from 10.10.0.7 from 203.0.113.99 port 4022 ssh2")["ip"], "203.0.113.99", "a user name made to look like an address")
%% hint
`line.split(maxsplit=5)` gives the time at index 2 and the message at index 5.
%% hint
Use `startswith()` to decide the event. For "other" lines, return straight away with `None` for the user and address.
%% hint
`message.rsplit(" from ", 1)` gives the part before the last ` from ` and the part after it. The address is the first word after it; the user follows ` for ` in the part before.
%% end

%% exercise ex-rec-outbound | Challenge: what left the building?
Write a function `outbound(rows, network)` that takes flow records like those from `csv.DictReader` (every value is text) and a network such as `"10.10.0.0/24"`. Return a dictionary from each destination **outside** the network to the total bytes sent to it by sources **inside** the network.

For the attached `flows.csv`, the result is `{"198.51.100.23": 49130}`.
%% starter
import ipaddress

def outbound(rows, network):
    # Add up bytes from inside sources to outside destinations
    pass
%% solution
import ipaddress

def outbound(rows, network):
    inside = ipaddress.ip_network(network)
    totals = {}
    for row in rows:
        src_in = ipaddress.ip_address(row["src"]) in inside
        dst_in = ipaddress.ip_address(row["dst"]) in inside
        if src_in and not dst_in:
            totals[row["dst"]] = totals.get(row["dst"], 0) + int(row["bytes"])
    return totals
%% tests
import csv
rows = list(csv.DictReader(open("flows.csv")))
expect(outbound(rows, "10.10.0.0/24"), {"198.51.100.23": 49130}, "the attached flows")
expect(outbound([], "10.10.0.0/24"), {}, "no flows")
more = [{"src": "192.168.1.5", "dst": "203.0.113.9", "bytes": "100"},
        {"src": "192.168.1.6", "dst": "203.0.113.9", "bytes": "50"},
        {"src": "192.168.1.5", "dst": "192.168.1.1", "bytes": "999"},
        {"src": "203.0.113.9", "dst": "192.168.1.5", "bytes": "70"},
        {"src": "192.168.1.7", "dst": "198.51.100.4", "bytes": "5"}]
expect(outbound(more, "192.168.1.0/24"), {"203.0.113.9": 150, "198.51.100.4": 5}, "another office network")
%% hint
Turn `network` into a network once, with `ipaddress.ip_network(network)`, then test each address with `in`.
%% hint
Keep only rows where the source is inside and the destination is not.
%% hint
Add with `totals.get(dst, 0) + int(row["bytes"])`: the bytes are text until `int()` turns them into a number.
%% end

## What you learned

- A program can do the first read of a log; **triage** means sorting the evidence so people see what matters first.
- `split(maxsplit=5)` cuts a log line into fixed fields and keeps the message whole; a **record** (a dictionary with named fields) makes the parts meaningful.
- Parts of a log line, like user names, are chosen by attackers: parse from the end with `rsplit(" from ", 1)`, where the system wrote the real values.
- Wrap parsing in `try` and `except ValueError`, and count and report the lines that do not fit instead of crashing or hiding them.
- `datetime.strptime()` turns times into values you can subtract: eight failures in 23 seconds is a program, not a person.
- `csv.DictReader` reads spreadsheet-style logs into records; values are text until you convert them.
