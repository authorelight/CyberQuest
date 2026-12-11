---
title: "Python for Security Automation: module quiz"
pass: 70
---
Twelve questions on the whole module: log records, regular expressions and indicators, JSON alerts, and checks and reports. Several show a short program; work out what each line does before you answer.

%% question q1 | choice
Which part of an SSH "Failed password" log line can the attacker choose?
%% choice
The time
%% choice
The process number in square brackets
%% choice correct
The user name
%% choice
The name of the server
%% explain
SSH writes down whatever user name the client sends, spaces and all, so an attacker can make it look like other text, even like an address. The time, process number and host are written by the server itself. That is why parsers read the address from after the **last** ` from `.
%% end

%% question q2 | predict
What does this program print?

```python
line = "Mar 12 09:02:19 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2"
print(line.split(maxsplit=5)[4])
```
%% answer
sshd[1252]:
%% explain
`maxsplit=5` makes five cuts, giving six parts: month, day, time, host, program and message. Index 4 is the program with its process number and colon. `split("[")[0]` would clean it down to `sshd`.
%% end

%% question q3 | order
Put the lines in order so the program counts the lines that do not fit the log format and prints `1`. One line does not belong.
%% lines
lines = ["Mar 12 09:02:19 web01 sshd[1252]: Failed password for root", "Mar 12"]
skipped = 0
for line in lines:
    try:
        month, day, time, host, program, message = line.split(maxsplit=5)
    except ValueError:
        skipped += 1
print(skipped)
%% distractors
    except KeyError:
%% expected
1
%% explain
Unpacking six names from fewer parts raises a `ValueError` ("not enough values to unpack"), so that is the error to catch. A `KeyError` comes from missing dictionary keys; catching it here would let the `ValueError` stop the program.
%% end

%% question q4 | multi
Select every item that is an **indicator of compromise**.
%% choice correct
An address that attacked other shops in the network
%% choice correct
The SHA-256 fingerprint of a malware file
%% choice correct
A phishing domain registered last week
%% choice
The TLP colour of the bulletin
%% choice
The shop's opening hours
%% explain
Indicators are things seen during attacks that defenders can search for: addresses, domains, links, fingerprints and email addresses. The TLP colour says how widely the bulletin may be shared; it is not something to search your logs for.
%% end

%% question q5 | fill
Fill in the blank so the pattern matches SHA-256 fingerprints, and the program prints `1`.

```python
import re
text = "x.sh 4c4602e34c20524416193fa3abeb583764a1fee29ddfbd6e2af18ed7b10c1b1e and session 7c1f9e04a2b86d35"
print(len(re.findall(r"\b[a-f0-9]{___}\b", text)))
```
%% answer
64
%% expected
1
%% explain
A SHA-256 fingerprint is always exactly 64 hexadecimal characters. With `{64}` and word edges on both sides, the 16-character session value does not match, and the fingerprint matches once.
%% end

%% question q6 | predict
What does this program print?

```python
print("10.10.0.2" in "SRC=10.10.0.21 DST=198.51.100.23")
```
%% answer
True
%% explain
`in` on text looks for the characters anywhere, and `10.10.0.2` is the start of `10.10.0.21`. Searching raw lines like this produces false matches; extract the whole addresses first and compare complete values.
%% end

%% question q7 | choice
A bulletin lists `hxxp://198.51.100[.]23/x.sh`. What should your script do before searching your logs for it?
%% choice correct
Refang it: turn `[.]` back into `.` and `hxxp` back into `http`
%% choice
Open the link to check whether it still works
%% choice
Delete it, because defanged indicators cannot be searched
%% choice
Convert it to capital letters
%% explain
Logs record the real address, so the script must search for the refanged form. Never open an indicator link: it may serve malware, and visiting it can warn the attackers that you are looking.
%% end

%% question q8 | predict
What does this program print?

```python
import json
print(json.loads('[3, true, null, "high"]'))
```
%% answer
[3, True, None, 'high']
%% explain
A JSON array becomes a Python list. `true` becomes `True`, `null` becomes `None`, and strings and numbers keep their values. Python prints strings with single quotes.
%% end

%% question q9 | fill
Fill in the blank so the program prints `unknown` instead of crashing.

```python
alert = {"id": "B-2"}
print(alert.___("severity", "unknown"))
```
%% answer
get
%% expected
unknown
%% explain
`.get(key, default)` returns the default when the key is missing. `alert["severity"]` would raise a `KeyError` and stop the program at the first incomplete alert.
%% end

%% question q10 | multi
Select every safe way to handle alerts that arrive as JSON from another system.
%% choice correct
Load them with `json.loads()`
%% choice
Load them with `eval()`, which also understands JSON
%% choice correct
Check a value's type with `isinstance()` before calling text methods on it
%% choice correct
Catch `json.JSONDecodeError` and count the broken input
%% choice
Assume every alert has every key, because the other system is ours
%% explain
`json.loads()` only builds data, while `eval()` runs text as code, so whoever writes the input controls the program. Types and keys must be checked because fields can be missing or odd, and broken input should be caught and counted rather than crash the bot.
%% end

%% question q11 | choice
The triage bot meets an alert with the severity `"urgent"`, which it does not recognise. Why does it rank it **above** critical?
%% choice
Because unknown words sort first alphabetically
%% choice correct
To fail safe: something the program cannot classify goes to a person instead of being buried
%% choice
Because "urgent" always means a real attack
%% explain
When a program cannot tell how bad something is, the safe choice is to show it to a person. Ranking it at the bottom would hide exactly the cases the program does not understand.
%% end

%% question q12 | predict
What does this program print?

```python
print(sorted([(-3, "b"), (-2, "a"), (-3, "a")]))
```
%% answer
[(-3, 'a'), (-3, 'b'), (-2, 'a')]
%% explain
Tuples are compared item by item. `-3` is smaller than `-2`, so both `-3` pairs come first, and between them the second items decide: `"a"` before `"b"`. This is how a key of `(-rank, title)` sorts findings worst first and alphabetically within each severity.
%% end
