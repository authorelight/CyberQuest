---
title: "Working Safely: Method, Notes and Tools"
---
Thursday 12 March, 08:55. The testing window opens at 09:00, and Amara is already typing.

"I'll scan the whole network first and see what turns up," she says.

You lean over. Her command ends in `10.10.0.12`. The shop server is `10.10.0.21`. Two digits swapped, and her very first action of the week would have touched a machine nobody gave her permission to test.

Professionals are not people who never make mistakes. They are people who work in a way that catches mistakes before they cause harm. That way of working has three parts: a **method** to follow, **notes** that record everything, and **tools** used carefully. This lesson covers all three, and it is your guided tour of the lab you will use for the rest of the course.

## A method beats a hunch

A security assessment follows the same broad steps every time:

1. **Plan**: confirm scope, rules, contacts and the testing window.
2. **Discover**: find out what exists (machines, services, pages, people).
3. **Test**: look carefully for weaknesses in what you found.
4. **Verify**: confirm each finding is real and not a false alarm.
5. **Report**: explain what you found, why it matters and how to fix it.

After the fixes, a sixth step, **retest**, checks that the fixes worked.

A doctor's check-up is a good comparison: history, examination, tests, diagnosis, prescription, follow-up. A good doctor does not prescribe before examining, and a good analyst does not test before discovering. The comparison also holds for consent: a doctor needs the patient's agreement, and you need the owner's written permission.

```python run
phases = ["Plan", "Discover", "Test", "Verify", "Report"]
for number, phase in enumerate(phases, start=1):
    print(number, phase)
print(" -> ".join(phases))
```

`enumerate()` gives each item a number as the loop goes round; `start=1` makes the count begin at 1 rather than 0. `" -> ".join(phases)` glues the items of a list together with `" -> "` between them, which is a neat way to print a list on one line.

## Lab, staging and live

A **lab** is a practice environment where mistakes cost nothing. **Production** (or "live") is the real system that customers use right now. Between them, many businesses run **staging**: a copy of the live system used to try changes safely before they go live. TundeMart has one, `staging.tundemart.internal`.

Professionals learn and rehearse in labs, test changes in staging, and touch production only with permission, care and a plan to stop.

Everything in this course is a lab. The terminal is a simulation that runs inside this page. The Python examples run inside your browser too, in a closed box (a **sandbox**) with no connection to the internet. You can confirm it: this program asks Python where it is running.

```python run
import sys
print("Python is running on:", sys.platform)
print("Python version:", sys.version.split()[0])
```

`emscripten` is the technology that lets Python run inside a web page. A program here cannot reach a real website or machine, which is exactly why you can experiment freely.

## Finding your way around the terminal

The line before your cursor in a terminal is called the **prompt**, and it carries information. `analyst@lab-ws:~$` means: you are the user `analyst`, on the machine `lab-ws`, in the folder `~` (your **home folder**), and `$` means the terminal is ready for a command.

A command has a name and, often, **options** that change how it behaves and **arguments** that say what to work on. In `head -n 2 evidence/auth.log`, `head` is the command, `-n 2` is an option ("two lines") and `evidence/auth.log` is the argument (which file).

```shell sim label="Analyst workstation"
help
pwd
ls
man head
head -n 2 evidence/auth.log
```

`help` lists what this lab understands, `pwd` prints the folder you are in, `ls` lists files, and `man` shows a short manual for a command. Use the up arrow key to bring back earlier commands instead of retyping them; fewer keystrokes means fewer typos.

%% tip Read before you press Enter
Before you run anything that touches another machine, read the whole line back, slowly, especially the address. Amara's swapped digits are the most common mistake in the profession.
%% end

A small program can guard against that kind of slip. It refuses any target that is not exactly in scope, and it says why.

```python run
in_scope = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}

def check_target(target):
    if target in in_scope:
        return f"OK: {target} is in scope"
    return f"REFUSED: {target} is not in scope. Check for a typo."

print(check_target("10.10.0.21"))
print(check_target("10.10.0.12"))
```

The function returns one of two messages. The `return` inside the `if` ends the function early, so the second `return` only runs when the target is not in scope.

%% question q-safety-prompt | choice
Your prompt reads `analyst@web01:/var/log$`. What does it tell you?
%% choice
You are the user `web01`, working in the folder `analyst`
%% choice correct
You are the user `analyst`, on the machine `web01`, in the folder `/var/log`
%% choice
The command `/var/log` is running on the machine `analyst`
%% explain
A prompt reads as **user**@**machine**:**folder**, followed by `$`. Checking the machine name before every command is a professional habit: typing on the shop's live server is very different from typing on your own workstation.
%% end

## Notes that stand up later

Good notes do four jobs. They let you **repeat** what you did, **explain** it in the report, **prove** what you did and when if anyone asks, and **separate** your activity from a real attacker's.

That last job matters more than it sounds. On the morning of 12 March, TundeMart's server recorded a login by `analyst`, which is you. Look for it in the copy of the server's login log in your evidence folder.

```shell sim label="Analyst workstation"
date
cat notes.txt
grep analyst evidence/auth.log
```

`grep analyst` prints only the lines that contain the word `analyst`. Your login at 09:10 from `10.10.0.5` (your workstation) should appear in your notes too. When the client's records and your notes agree, everyone can tell your work apart from anything else in the logs.

A useful note has five parts: **time**, **target**, **action**, **result** and **next step**. "Scanned stuff, found things" fails every job above. "09:20, 10.10.0.21, nmap, five open ports (22, 80, 443, 3306, 8080), ask Chidi about 3306 and 8080" passes them all.

```python run
notes = []

def note(time, target, action, result):
    notes.append({"time": time, "target": target, "action": action, "result": result})

note("09:10", "10.10.0.21", "ssh login", "logged in as analyst")
note("09:20", "10.10.0.21", "nmap", "5 open ports")
note("09:35", "10.10.0.22", "curl -I", "security headers present")

for n in notes:
    print(f"{n['time']} | {n['target']} | {n['action']} | {n['result']}")
```

`notes.append(...)` adds an item to the end of a list, so the list grows each time `note()` is called. Inside an f-string, the dictionary keys use single quotes because the f-string itself uses double quotes.

%% question q-safety-fill | fill
Fill in the blank so the program adds the new entry to the end of the `notes` list and prints `2`.

```python
notes = ["09:10 ssh login"]
entry = "09:20 nmap scan"
notes.___(entry)
print(len(notes))
```
%% answer
append
%% expected
2
%% explain
`append` adds one item to the end of a list. After it, the list holds two notes, so `len(notes)` is 2. Notes are a list that only ever grows: you never delete a note, even an embarrassing one, because the record must be complete.
%% end

## Working gently

Some actions are riskier than others. **Passive** actions only read information that is already available (looking up a public record, reading a log). **Active** actions send something to a target (a ping, a scan, a login attempt). Professionals start passive, go active only within scope, and keep active work slow and gentle.

```python run
actions = {
    "read scope.txt": "passive",
    "look up public DNS records": "passive",
    "ping the shop server": "active",
    "scan the shop server's ports": "active",
}
for action, kind in actions.items():
    if kind == "active":
        print(f"{action}: active, so check scope and the window first")
    else:
        print(f"{action}: passive")
```

Passive does not mean "anything goes": reading data you are not supposed to have is still a problem. But passive work cannot slow a server down or set off alarms, which is why it comes first.

%% redteam Attackers do not care about side effects
A criminal does not mind if their scan slows the shop down on a busy Saturday. That is one of the clearest differences between their work and yours.
%% end

%% blueteam Stop at the first sign of harm
If a service slows down, errors appear, or you see something you did not expect (like customer data), stop, write it down and call the emergency contact. Pausing costs minutes; carrying on can cost a business its customers.
%% end

Here is the whole lesson as one small program: a gate that every action passes through, which checks scope and the clock, and records the decision either way.

```python run
in_scope = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}
log = []

def gate(time, hour, target, action):
    if target not in in_scope:
        decision = "REFUSED (scope)"
    elif not 9 <= hour < 17:
        decision = "REFUSED (window)"
    else:
        decision = "ALLOWED"
    log.append(f"{time} {target} {action}: {decision}")

gate("08:55", 8, "10.10.0.21", "nmap")
gate("09:05", 9, "10.10.0.12", "nmap")
gate("09:20", 9, "10.10.0.21", "nmap")
print("\n".join(log))
```

`"\n"` is the newline character, so joining with it puts each entry on its own line. Notice that refused actions are logged too: a record of what you decided not to do is part of an honest trail.

## Your turn

%% exercise ex-safety-method | The method on one line
Print the five phases of the method on one line, separated by ` -> `, exactly like this. Use `join` on the list.

```output
Plan -> Discover -> Test -> Verify -> Report
```
%% starter
phases = ["Plan", "Discover", "Test", "Verify", "Report"]
# Print the phases joined by " -> "
%% solution
phases = ["Plan", "Discover", "Test", "Verify", "Report"]
print(" -> ".join(phases))
%% tests
expect_output("Plan -> Discover -> Test -> Verify -> Report")
check(calls("join"), "uses join")
%% hint
The separator goes first: `" -> ".join(...)`.
%% hint
Put the list inside the brackets of `join`, and print the result.
%% end

%% exercise ex-safety-format-note | A tidy note
Write a function `format_note(time, target, action, result)` that **returns** one line with the four parts separated by ` | `. For example:

```python
format_note("09:20", "10.10.0.21", "nmap", "5 open ports")
```

returns `"09:20 | 10.10.0.21 | nmap | 5 open ports"`.
%% starter
def format_note(time, target, action, result):
    # Return the four parts separated by " | "
    pass
%% solution
def format_note(time, target, action, result):
    return f"{time} | {target} | {action} | {result}"
%% tests
expect(format_note("09:20", "10.10.0.21", "nmap", "5 open ports"), "09:20 | 10.10.0.21 | nmap | 5 open ports", "the example from the task")
expect(format_note("11:05", "10.10.0.22", "curl -I", "headers ok"), "11:05 | 10.10.0.22 | curl -I | headers ok", "another note")
%% hint
An f-string can hold all four values: `f"{time} | {target} | ..."`.
%% hint
Use `return`, not `print`: the tests use the value your function gives back.
%% end

%% exercise ex-safety-audit | Challenge: audit your own notes
At the end of each day, good analysts check their own notes for mistakes. Write a function `audit(notes, in_scope)` that returns a list of the **times** of every note whose target is **not** in scope, in the order they appear. Each note is a dictionary with the keys `"time"` and `"target"`. If every note is in scope, return an empty list.
%% starter
def audit(notes, in_scope):
    # Return the times of notes whose target is out of scope
    pass
%% solution
def audit(notes, in_scope):
    problems = []
    for n in notes:
        if n["target"] not in in_scope:
            problems.append(n["time"])
    return problems
%% tests
scope = {"10.10.0.21", "10.10.0.22"}
day = [{"time": "09:20", "target": "10.10.0.21"}, {"time": "10:05", "target": "10.10.0.50"}, {"time": "11:40", "target": "10.10.0.12"}]
expect(audit(day, scope), ["10:05", "11:40"], "finds the two out-of-scope notes")
expect(audit([{"time": "09:00", "target": "10.10.0.22"}], scope), [], "a clean day gives an empty list")
expect(audit([], scope), [], "no notes at all")
%% hint
Start with an empty list, `problems = []`, and loop over the notes.
%% hint
For each note, `n["target"] not in in_scope` is `True` when it is out of scope. Then `problems.append(n["time"])`.
%% hint
After the loop, `return problems`.
%% end

## What you learned

- Assessments follow a **method**: plan, discover, test, verify, report, then retest after fixes.
- A **lab** is for practice, **staging** for trying changes, and **production** is the live system, touched only with permission and care.
- A terminal **prompt** shows user, machine and folder. Commands take **options** and **arguments**, and `help` and `man` explain them.
- Good **notes** record time, target, action, result and next step, and let a client tell your work apart from an attacker's.
- **Passive** actions read what is already available; **active** actions send something to a target. Start passive, stay gentle, stop at the first sign of harm.
- In Python, `enumerate()` numbers items, `join()` glues a list into one string, and `append()` adds to a list.
