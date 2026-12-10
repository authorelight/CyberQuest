---
title: Permission, Scope and the Law
---
Amara, the other trainee on the programme, is excited. On the bus home she logged in to her university's student portal to check her results, and noticed the address in the browser ended in `student=40211`, her student number. Out of curiosity she changed it to `40212`, and the page showed another student's name and results.

"I found a real vulnerability," she says. "Tonight I'm going to test how far it goes. Maybe I can see everyone's results. Then I'll tell them, and they'll thank me."

You ask her to stop, and this lesson is about why. Amara has good intentions and a sharp eye, and if she carries on tonight she could be committing a crime. The difference between a security professional and a criminal is not skill or tools. It is **permission**.

## The line that matters most

The techniques in this course can be used to protect a business or to rob it. A locksmith and a burglar both know how locks fail. What makes one a tradesperson and the other a criminal is that the locksmith was asked to open the door by the person who owns it.

People in security sometimes describe this with hats. A **white hat** tests systems with the owner's permission and reports what they find. A **black hat** breaks in to steal, spy or damage. A **grey hat** has no permission but claims good intentions, like Amara tonight. The law usually does not accept that excuse: accessing a system without authorisation is the offence, whatever you meant to do next.

Most countries have a law for this. Nigeria's Cybercrimes (Prohibition, Prevention, etc.) Act 2015 has a whole section on unlawful access to a computer. The UK's Computer Misuse Act 1990 and the USA's Computer Fraud and Abuse Act cover the same ground. The details differ from country to country, and this course is not legal advice, but one rule keeps you safe everywhere: **no written permission, no testing**.

The program below makes that rule explicit. Notice that good intentions are not even part of the decision.

```python run
written_permission = False
good_intentions = True

if written_permission:
    print("You may test, within the agreed scope")
else:
    print("STOP: no written permission, so no testing")
```

`True` and `False` are Python's two **Boolean** values, for yes and no. The `else:` part runs when the `if` condition is not true. Change `written_permission` to `True` and run it again.

## What written permission looks like

Permission has to be clear enough that a stranger, a judge or your own manager could read it and agree on what you were allowed to do. A good permission letter says:

- **Who** is allowed to test (you, by name).
- **What** may be tested: exact machine names or addresses.
- **When**: the dates and hours of the testing window.
- **Who authorised it**: someone with the authority to say yes, with a signature and a date.

That last point catches many beginners. Only the **owner** of a system can give permission to test it. Tunde owns TundeMart's servers, so he can authorise tests on them. He does not own the card payment terminals in his shop (the payment provider does) or the router his internet provider installed. Even if he says "test everything", he cannot give permission for those.

```python run
owners = {
    "shop server": "TundeMart",
    "database": "TundeMart",
    "card terminals": "payment provider",
    "router": "internet provider",
}
signed_by = "TundeMart"

for system, owner in owners.items():
    if owner == signed_by:
        print(f"{system}: Tunde can authorise this")
    else:
        print(f"{system}: needs permission from the {owner}")
```

`==` compares two values and gives `True` when they are equal. (A single `=` stores a value; a double `==` asks a question.) The program makes the rule visible: the signature only covers what the signer owns.

Read Tunde's letter and the rules that come with it. Press Run for each suggested command, or click a command button to put it in the box.

```shell sim label="Analyst workstation"
cat scope.txt
cat roe.txt
```

The machines in your scope are TundeMart's own. The payment terminals and the router are listed as **out of scope**, with the reason in brackets: they belong to other companies.

%% question q-ethics-owner | choice
Tunde says: "While you're at it, have a look at the payment provider's terminals too. They're in my shop, so it's fine." What should you do?
%% choice
Test them, because Tunde has said yes and they are on his premises
%% choice correct
Decline politely: only the payment provider can authorise testing of its own systems
%% choice
Test them quickly, but leave them out of the report
%% explain
Permission must come from the **owner** of the system. The terminals sit in Tunde's shop, but they belong to the payment provider, and testing them without the provider's written permission is unauthorised access. Leaving the work out of the report would make it worse, not better: hidden testing is exactly what an honest professional never does.
%% end

## Scope: in, out and "ask first"

**Scope** is the exact list of what you may test. Anything not on the list is out of scope by default, even if it looks interesting, even if it is next door, and even if it is badly protected.

A Python **set** is a good way to hold a scope list, because checking whether something is in it is fast and the code reads almost like English.

```python run
in_scope = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}

for target in ["10.10.0.21", "10.10.0.50", "10.10.0.31"]:
    if target in in_scope:
        print(target, "IN SCOPE")
    else:
        print(target, "OUT OF SCOPE: do not touch")
```

Curly brackets with single items (no colons) make a set. `target in in_scope` is `True` when the target is in the set. This is exactly the kind of check professional tools run before they send anything to a machine.

The lab terminal follows the same rules. `ping` asks a machine whether it is there, and the lab refuses to send it to an out-of-scope address. Try both.

```shell sim label="Analyst workstation"
ping -c 2 shop.tundemart.internal
ping pos.tundemart.internal
```

Real tools will not stop you like this. The lab does it to show you the habit: check scope **before** every action, not after.

Sometimes a scope is written as a whole range of addresses with some exceptions. Python's `ipaddress` module understands address ranges, so the check stays accurate. (Module 3 explains how these ranges work.)

```python run
import ipaddress

lab_network = ipaddress.ip_network("10.10.0.0/24")
excluded = {"10.10.0.1", "10.10.0.50"}

def allowed(address):
    inside = ipaddress.ip_address(address) in lab_network
    return inside and address not in excluded

for address in ["10.10.0.21", "10.10.0.50", "192.0.2.10"]:
    print(address, allowed(address))
```

`import` loads a module, a ready-made toolbox that comes with Python. `and` is only `True` when both sides are `True`. The third address is outside the lab network entirely, so it fails the first test.

## Rules of engagement

Permission says **what** you may test. The **rules of engagement** say **how**. Tunde's file `roe.txt` has seven rules, and each one exists because something once went wrong for someone:

- **Test only what is in scope**, as you have seen.
- **Work only inside the testing window**, so the business knows when odd activity is you and not a real attacker.
- **No denial of service**: never try to slow down or crash a service. TundeMart loses money every minute the shop is down.
- **No tricking staff** (called **phishing**) unless that is explicitly agreed.
- **Stop if you find customer data or passwords**, do not use or copy them, and call the project lead.
- **Write down every command, with the time**, so your work can be checked and explained.
- **Know the emergency contact**: Zainab, if anything unexpected happens.

The testing window is a good rule to automate. A chained comparison like `9 <= hour < 17` reads as "hour is at least 9 and less than 17".

```python run
for hour in [8, 9, 13, 16, 17]:
    if 9 <= hour < 17:
        print(f"{hour}:00 inside the window")
    else:
        print(f"{hour}:00 outside the window: stop")
```

The window in `scope.txt` is 09:00 to 17:00, so 17:00 itself counts as outside. Edges like this are where mistakes hide, which is why it is worth testing them on purpose.

%% question q-ethics-customer-data | choice
At 14:20 you discover that a file on the shop server contains customer names and phone numbers. What do the rules of engagement tell you to do?
%% choice
Copy the file to your laptop as evidence for the report
%% choice correct
Stop, do not open or copy the data, note what you found and when, and call Zainab
%% choice
Keep testing to see how much data is exposed, then report it on Friday
%% explain
Rule 5 is clear: stop, do not use or copy the data, and call the project lead. Copying it would put customers at risk if your own laptop were ever lost, and digging further would mean handling personal data you do not need. A note of **what** you found, **where** and **when** is enough evidence for the report.
%% end

## When you find something: responsible disclosure

Back to Amara. She found a real problem by accident. What is the right thing to do with it?

**Responsible disclosure** means telling the owner privately, giving them time to fix the problem, and not making it public or using it in the meantime. In practice:

1. Stop. Do not look at more records, and do not try to "prove" how bad it is.
2. Write down what you saw, when, and how you came across it.
3. Find the right contact. Many organisations publish a **vulnerability disclosure policy**, or a small file at `/.well-known/security.txt` on their website that names a security contact.
4. Report it privately and plainly, and delete anything you saved.

Some companies go further and run a **bug bounty**: a published invitation to test certain systems, with rules, which can pay a reward for valid reports. A bug bounty is a form of written permission, and its rules are a scope. Outside those rules, you are back to having no permission.

%% redteam Why attackers love grey areas
Criminals sometimes claim to be "researchers" when they are caught. Courts and companies look at what was done: how much data was accessed, whether it was kept, and whether the owner was told promptly and privately.
%% end

%% blueteam What a defender sets up in advance
Publish a clear way to report problems (a `security.txt` file and a disclosure policy), thank people who report in good faith, and fix quickly. It turns accidental finders like Amara into allies.
%% end

Here is a small program that checks a disclosure report has the parts a security team needs before it is sent.

```python run
report = {
    "what": "student=40212 shows another student's results",
    "when": "12 March, 18:40",
    "how found": "changed my own student number by one",
    "data kept": "none",
}
for part in ["what", "when", "how found", "data kept"]:
    status = "ok" if part in report else "MISSING"
    print(f"{part:10} {status}")
```

`"ok" if ... else "MISSING"` picks one of two values in a single line. `{part:10}` pads the text to 10 characters so the column lines up. Delete one of the lines from the report and run it again.

Amara reports the problem to her university that evening and does not look at any more records. Two weeks later the portal is fixed, and the IT security team asks whether she would like an internship.

## Your turn

%% exercise ex-ethics-gate | The permission gate
Print `STOP` when `written_permission` is `False`, and `GO` when it is `True`. Use an `if` so the program would give the right answer for either value.

```output
STOP
```
%% starter
written_permission = False
# Print GO or STOP depending on written_permission
%% solution
written_permission = False
if written_permission:
    print("GO")
else:
    print("STOP")
%% tests
expect_output("STOP")
check(uses("If", "IfExp"), "decides with an if")
check("GO" in source(), "also handles the case where permission is given")
%% hint
`if written_permission:` runs its indented line only when the value is `True`.
%% hint
Add an `else:` branch that prints `STOP`.
%% end

%% exercise ex-ethics-scope-list | Check a list of targets
Chidi has sent you a list of machines he would like you to look at. Print each address followed by `IN SCOPE` or `OUT OF SCOPE`, one per line, using the `in_scope` set.

```output
10.10.0.21 IN SCOPE
10.10.0.50 OUT OF SCOPE
10.10.0.41 IN SCOPE
10.10.0.1 OUT OF SCOPE
```
%% starter
in_scope = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}
requested = ["10.10.0.21", "10.10.0.50", "10.10.0.41", "10.10.0.1"]
# For each requested address, print it with IN SCOPE or OUT OF SCOPE
%% solution
in_scope = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}
requested = ["10.10.0.21", "10.10.0.50", "10.10.0.41", "10.10.0.1"]
for address in requested:
    if address in in_scope:
        print(address, "IN SCOPE")
    else:
        print(address, "OUT OF SCOPE")
%% tests
expect_output("10.10.0.21 IN SCOPE\n10.10.0.50 OUT OF SCOPE\n10.10.0.41 IN SCOPE\n10.10.0.1 OUT OF SCOPE")
check(uses("For"), "checks each address with a loop")
check(uses("In"), "uses in to test membership")
%% hint
Start with `for address in requested:` and indent the lines that should repeat.
%% hint
Inside the loop, `if address in in_scope:` decides which label to print.
%% end

%% exercise ex-ethics-may-test | Challenge: one function for every rule
Write a function `may_test(address, hour)` that applies two rules of engagement, **in this order**, and returns a word:

- `"OUT OF SCOPE"` if the address is not in the `in_scope` set
- `"OUTSIDE WINDOW"` if the hour is not between 9 (included) and 17 (not included)
- `"ALLOWED"` otherwise

For example `may_test("10.10.0.21", 10)` returns `"ALLOWED"` and `may_test("10.10.0.50", 10)` returns `"OUT OF SCOPE"`. The tests try several addresses and hours, including 9 and 17.
%% starter
in_scope = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}

def may_test(address, hour):
    # Check scope first, then the testing window
    pass
%% solution
in_scope = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}

def may_test(address, hour):
    if address not in in_scope:
        return "OUT OF SCOPE"
    if not 9 <= hour < 17:
        return "OUTSIDE WINDOW"
    return "ALLOWED"
%% tests
expect(may_test("10.10.0.21", 10), "ALLOWED", "in scope, at 10:00")
expect(may_test("10.10.0.50", 10), "OUT OF SCOPE", "the payment terminal is out of scope")
expect(may_test("10.10.0.31", 18), "OUTSIDE WINDOW", "18:00 is after the window")
expect(may_test("10.10.0.22", 9), "ALLOWED", "09:00 is the first allowed hour")
expect(may_test("10.10.0.41", 17), "OUTSIDE WINDOW", "17:00 is already outside")
expect(may_test("10.10.0.1", 20), "OUT OF SCOPE", "scope is checked before the time")
%% hint
`not in` is the opposite of `in`: `if address not in in_scope:` catches out-of-scope addresses.
%% hint
`9 <= hour < 17` is `True` inside the window. Put `not` in front of it to catch the hours outside.
%% hint
Return as soon as a rule fails. If neither rule fails, the last line returns `"ALLOWED"`.
%% end

## What you learned

- **Permission** is what separates a security professional from a criminal. Good intentions do not replace it.
- Laws such as Nigeria's Cybercrimes Act 2015 and the UK's Computer Misuse Act make unauthorised access an offence. The safe rule everywhere: no written permission, no testing.
- Only the **owner** of a system can authorise testing it, which is why the payment terminals in Tunde's shop are out of scope.
- **Scope** lists exactly what may be tested; anything not listed is out of scope by default.
- **Rules of engagement** say how to test: the window, no denial of service, stop at personal data, keep notes, know the emergency contact.
- **Responsible disclosure** means reporting privately, giving time to fix, and keeping nothing.
- In Python, sets and `in` check membership, `ipaddress` understands address ranges, and `and`, `not` and chained comparisons express rules clearly.
