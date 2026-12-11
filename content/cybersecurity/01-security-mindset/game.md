---
title: Scope Guard
engine: judge
---
Welcome to **Scope Guard**. TundeMart's assessment starts on Thursday 12 March, and Zainab wants every action you take to pass through checks you wrote yourself. Each level asks for one small Python check, from a permission switch to a full gate that applies every rule of engagement. Your program is run against several tests, some of them hidden, so it has to work in general, not only for the examples.

%% level l1 | Permission first
Before anything else: is there a signed permission letter? Your program reads one line, `yes` or `no`. Print `GO` when it is `yes`, and `STOP` for anything else.

For example, the input `no` gives `STOP`.

`input()` reads one line of text. A one-line choice looks like this: `print("A" if answer == "yes" else "B")`.
%% config
mode: io
par: 2
%% in Letter signed
yes
%% out
GO
%% in No letter
no
%% out
STOP
%% in hidden
maybe
%% out
STOP
%% starter
# Read yes or no, then print GO or STOP
%% solution
answer = input()
print("GO" if answer == "yes" else "STOP")
%% hint
Store the line first: `answer = input()`.
%% hint
Compare with `==`: anything that is not exactly `yes` must give `STOP`.
%% end

%% level l2 | Name the pillar
Zainab describes an incident in one word: `leak`, `tamper` or `outage`. Print the CIA pillar it damages: `Confidentiality`, `Integrity` or `Availability`.

For example, `tamper` gives `Integrity`.

A dictionary maps one value to another: `{"leak": "Confidentiality", ...}`. Look up a key with square brackets.
%% config
mode: io
par: 5
%% in A leak
leak
%% out
Confidentiality
%% in Tampering
tamper
%% out
Integrity
%% in hidden
outage
%% out
Availability
%% starter
# Read leak, tamper or outage and print the pillar
%% solution
event = input()
pillars = {"leak": "Confidentiality", "tamper": "Integrity", "outage": "Availability"}
print(pillars[event])
%% hint
An `if`, `elif`, `else` chain works. A dictionary is shorter.
%% hint
With a dictionary called `pillars`, `pillars[event]` gives the pillar for the word you read.
%% end

%% level l3 | Score the risk
Read two lines: the likelihood and the impact, each a whole number from 1 to 5. Print the score (likelihood times impact) and its level on one line:

- `HIGH` when the score is 15 or more
- `MEDIUM` when it is 8 or more
- `LOW` otherwise

For example, `4` and `4` give `16 HIGH`. `input()` gives text; `int(input())` turns it into a whole number you can multiply.
%% config
mode: io
par: 8
%% in Weak passwords
4
4
%% out
16 HIGH
%% in Office flood
3
3
%% out
9 MEDIUM
%% in hidden
5
3
%% out
15 HIGH
%% in hidden
2
3
%% out
6 LOW
%% in hidden
2
4
%% out
8 MEDIUM
%% starter
# Read likelihood and impact, then print the score and level
%% solution
score = int(input()) * int(input())
if score >= 15:
    level = "HIGH"
elif score >= 8:
    level = "MEDIUM"
else:
    level = "LOW"
print(score, level)
%% hint
`int(input()) * int(input())` reads both numbers and multiplies them.
%% hint
Check the highest level first, and remember that exactly 15 and exactly 8 count as the higher level.
%% hint
`print(score, level)` puts a space between the two values.
%% end

%% level l4 | In or out?
Read one address. Print `IN SCOPE` if it is in the set `IN_SCOPE`, which this level gives you already (it holds the four in-scope addresses from `scope.txt`). Otherwise print `OUT OF SCOPE`.

Watch out for near misses: `10.10.0.12` is not `10.10.0.21`.
%% config
mode: io
par: 2
%% prelude
IN_SCOPE = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}
%% in The shop server
10.10.0.21
%% out
IN SCOPE
%% in The payment terminal
10.10.0.50
%% out
OUT OF SCOPE
%% in hidden
10.10.0.12
%% out
OUT OF SCOPE
%% in hidden
10.10.0.41
%% out
IN SCOPE
%% starter
# IN_SCOPE already exists. Read an address and print IN SCOPE or OUT OF SCOPE
%% solution
address = input()
print("IN SCOPE" if address in IN_SCOPE else "OUT OF SCOPE")
%% hint
`address in IN_SCOPE` is `True` when the address is in the set.
%% hint
The one-line choice from level 1 works here too.
%% end

%% level l5 | Inside the window
Testing is allowed from 09:00 up to, but not including, 17:00. Write a function `in_window(hour)` that **returns** `True` when the hour is inside the window and `False` otherwise.

For example, `in_window(16)` is `True` and `in_window(17)` is `False`. A chained comparison such as `9 <= hour < 17` is already `True` or `False`, so you can return it directly.
%% config
mode: function
function: in_window
par: 2
%% call Mid-morning
in_window(10)
%% returns
True
%% call Before the window
in_window(8)
%% returns
False
%% call hidden The first hour
in_window(9)
%% returns
True
%% call hidden Closing time
in_window(17)
%% returns
False
%% starter
def in_window(hour):
    # Return True inside 09:00 to 17:00, otherwise False
    pass
%% solution
def in_window(hour):
    return 9 <= hour < 17
%% hint
Python can compare a value with two limits at once: `9 <= hour < 17`.
%% hint
`return 9 <= hour < 17` hands back `True` or `False` in one line.
%% end

%% level l6 | Doors to close
Read one line listing a server's open ports, separated by commas, such as `22,80,443,3306,8080`. TundeMart only needs ports 22, 80 and 443. Print every other open port on its own line, smallest first. If there is nothing to close, print `NONE`.

`line.split(",")` cuts the line into pieces, and `int(piece)` turns each piece into a number.
%% config
mode: io
par: 9
%% in The shop server
22,80,443,3306,8080
%% out
3306
8080
%% in Nothing to close
80,443
%% out
NONE
%% in hidden
8080,21,445,22
%% out
21
445
8080
%% in hidden
443
%% out
NONE
%% starter
# Read the open ports and print the ones TundeMart does not need
%% solution
needed = {22, 80, 443}
extra = []
for part in input().split(","):
    if int(part) not in needed:
        extra.append(int(part))
for port in sorted(extra):
    print(port)
if not extra:
    print("NONE")
%% hint
Collect the unneeded ports in a list as you go through the pieces.
%% hint
Convert with `int()` before comparing, so that `"22"` matches `22`, and so that sorting puts 445 before 8080.
%% hint
An empty list counts as false, so `if not extra:` catches the case with nothing to close.
%% end

%% level l7 | Check a note
A good note has exactly four parts separated by ` | `: time, target, action and result, and none of them is empty. Write a function `valid_note(line)` that returns `True` for a good note and `False` otherwise.

For example, `valid_note("09:20 | 10.10.0.21 | nmap | 5 open ports")` is `True`, and `valid_note("scanned stuff")` is `False`. `line.split(" | ")` gives a list of the parts.
%% config
mode: function
function: valid_note
par: 3
%% call A complete note
valid_note("09:20 | 10.10.0.21 | nmap | 5 open ports")
%% returns
True
%% call A vague note
valid_note("scanned stuff")
%% returns
False
%% call hidden Missing result
valid_note("09:20 | 10.10.0.21 | nmap | ")
%% returns
False
%% call hidden Only three parts
valid_note("09:20 | 10.10.0.21 | nmap")
%% returns
False
%% call hidden Another good note
valid_note("11:05 | 10.10.0.22 | curl -I | headers present")
%% returns
True
%% starter
def valid_note(line):
    # Split the note and check the parts
    pass
%% solution
def valid_note(line):
    parts = line.split(" | ")
    return len(parts) == 4 and "" not in parts
%% hint
Start with `parts = line.split(" | ")` and look at `len(parts)`.
%% hint
An empty part shows up as `""` in the list, so `"" not in parts` checks that every part has something in it.
%% hint
Combine both checks with `and` and return the result.
%% end

%% level l8 | Boss: the Scope Guard
Put every rule together. Write a function `gate(target, hour, action)` that returns one of four answers, checking the rules **in this order**:

1. `"REFUSED: forbidden"` if the action is `"dos"` or `"phishing"` (the rules of engagement ban both)
2. `"REFUSED: scope"` if the target is not in `IN_SCOPE` (given to you, as in level 4)
3. `"REFUSED: window"` if the hour is not between 9 (included) and 17 (not included)
4. `"ALLOWED"` otherwise

For example, `gate("10.10.0.21", 10, "nmap")` returns `"ALLOWED"`. Return as soon as a rule fails.
%% config
mode: function
function: gate
par: 9
%% prelude
IN_SCOPE = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}
%% call An allowed scan
gate("10.10.0.21", 10, "nmap")
%% returns
"ALLOWED"
%% call The payment terminal
gate("10.10.0.50", 10, "nmap")
%% returns
"REFUSED: scope"
%% call A banned action
gate("10.10.0.21", 10, "dos")
%% returns
"REFUSED: forbidden"
%% call hidden Too late in the day
gate("10.10.0.31", 17, "curl")
%% returns
"REFUSED: window"
%% call hidden The action is checked first
gate("10.10.0.50", 20, "phishing")
%% returns
"REFUSED: forbidden"
%% call hidden Scope before the window
gate("10.10.0.12", 8, "ping")
%% returns
"REFUSED: scope"
%% call hidden First hour of the day
gate("10.10.0.22", 9, "ping")
%% returns
"ALLOWED"
%% starter
def gate(target, hour, action):
    # Check the action, then the scope, then the window
    pass
%% solution
def gate(target, hour, action):
    if action in ("dos", "phishing"):
        return "REFUSED: forbidden"
    if target not in IN_SCOPE:
        return "REFUSED: scope"
    if not 9 <= hour < 17:
        return "REFUSED: window"
    return "ALLOWED"
%% hint
Write three separate `if` checks, each with its own `return`, in the order the briefing gives.
%% hint
`action in ("dos", "phishing")` tests both banned actions at once.
%% hint
For the window, `not 9 <= hour < 17` is `True` outside the allowed hours. If no rule fails, the last line returns `"ALLOWED"`.
%% end
