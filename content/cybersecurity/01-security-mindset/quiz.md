---
title: "The Security Mindset: module quiz"
pass: 70
---
Twelve questions on everything in this module: what security protects, permission and scope, attack surfaces and working safely. Take your time, and read the code questions line by line.

%% question q1 | choice
A delivery rider's phone, which holds the names and addresses of today's customers, is stolen. Which pillar is most directly at risk?
%% choice correct
Confidentiality
%% choice
Integrity
%% choice
Availability
%% explain
The customers' details could now be seen by someone who should not see them, which is a confidentiality problem. Availability is affected a little (the rider cannot see the list), but the serious harm is the exposure of personal data.
%% end

%% question q2 | choice
Which sentence describes a **risk**, rather than only a threat or a vulnerability?
%% choice
Criminal gangs try to steal card details from online shops
%% choice
The staff login page does not limit how many passwords can be tried
%% choice correct
Weak staff passwords are quite likely to be guessed, and that would expose every order
%% explain
A risk combines **likelihood** ("quite likely") and **impact** ("would expose every order"). The first option is a threat on its own, and the second is a vulnerability on its own. Risk is what you get when you ask how likely and how bad.
%% end

%% question q3 | predict
What does this program print?

```python
likelihood = 3
impact = 5
score = likelihood * impact
if score >= 15:
    print("HIGH", score)
else:
    print("LOWER", score)
```
%% answer
HIGH 15
%% explain
3 times 5 is 15, and the condition is "at least 15", so the first branch runs. The boundary value itself counts as HIGH because the comparison is `>=`, not `>`.
%% end

%% question q4 | multi
Select every feature that a valid permission letter must have.
%% choice correct
It names who is allowed to test
%% choice correct
It lists exactly which systems may be tested
%% choice correct
It is signed and dated by someone who owns the systems
%% choice
It says "test anything you can find"
%% choice
It was agreed in a phone call with a member of staff
%% explain
Permission must be specific (who, what, when) and come from someone with the authority to give it, in writing. "Test anything you can find" has no scope at all, and a phone call leaves nothing that a third party could check later.
%% end

%% question q5 | fill
Fill in the blank so the program prints `REFUSED` for the payment terminal's address.

```python
in_scope = {"10.10.0.21", "10.10.0.22"}
target = "10.10.0.50"
if target ___ in_scope:
    print("ALLOWED")
else:
    print("REFUSED")
```
%% answer
in
%% expected
REFUSED
%% explain
`target in in_scope` is `True` only when the address is in the set. `10.10.0.50` is not, so the `else` branch prints `REFUSED`. Writing `not in` would also be valid Python, but it would print `ALLOWED`, the opposite of what the scope requires.
%% end

%% question q6 | choice
The router in TundeMart's office was installed and is managed by the internet provider. Tunde asks you to test it. What is the right answer?
%% choice
Test it, because it is in Tunde's office
%% choice correct
Explain that it needs written permission from the internet provider, its owner
%% choice
Test it gently, with a slow scan, so nobody notices
%% explain
Only the **owner** can authorise testing. The router sits in Tunde's office but belongs to the provider. Testing it "gently" or quietly does not change the fact that it would be unauthorised.
%% end

%% question q7 | order
Put the lines in order so the program prints `REFUSED`. One line does not belong.
%% lines
in_scope = {"10.10.0.21"}
target = "10.10.0.50"
if target in in_scope:
    print("ALLOWED")
else:
    print("REFUSED")
%% distractors
if target = in_scope:
%% expected
REFUSED
%% explain
The set and the target must exist before the `if` can test them. The distractor uses a single `=`, which stores a value rather than asking a question, so Python would reject it as a syntax error.
%% end

%% question q8 | multi
Select every item that is part of TundeMart's **human** attack surface.
%% choice correct
A supplier's clerk who trusts any phone call from "Tunde"
%% choice correct
Staff who share the website password in a group chat
%% choice
Port 3306 open on the shop server
%% choice
The office door that does not lock properly
%% explain
The human surface is about people who can be tricked or make mistakes. The open port is digital and the door is physical. All three matter, but they are defended in different ways: training and habits for people, configuration for ports, locks for doors.
%% end

%% question q9 | predict
What does this program print?

```python
open_ports = {22, 80, 443, 3306}
needed = {22, 80, 443}
print(sorted(open_ports - needed))
```
%% answer
[3306]
%% explain
Set subtraction keeps the items of the first set that are not in the second, so only 3306 is left. `sorted()` returns a list, which Python prints with square brackets. Each unneeded open port is a door that can be closed.
%% end

%% question q10 | choice
Customers type their delivery address into the shop website, which saves it in the database. Where is the most important place to check that text?
%% choice
In the customer's browser, before sending
%% choice correct
At the website, where data from the internet crosses into trusted systems
%% choice
Nowhere: addresses are harmless text
%% explain
The website is a **trust boundary**: text arrives from the least trusted zone, the internet, and is about to be used by trusted systems. A check in the browser helps honest customers, but an attacker controls their own browser and can skip it. "Harmless text" is exactly the assumption that injection attacks take advantage of.
%% end

%% question q11 | fill
Fill in the blank so the program prints the method on one line: `Plan -> Discover -> Test -> Verify -> Report`.

```python
phases = ["Plan", "Discover", "Test", "Verify", "Report"]
print(" -> ".___(phases))
```
%% answer
join
%% expected
Plan -> Discover -> Test -> Verify -> Report
%% explain
`join` glues the items of a list together, with the string before the dot placed between them. The method itself is worth remembering: you never test before you have planned and discovered.
%% end

%% question q12 | multi
On the bus, you accidentally notice that a website shows other people's orders when you change a number in its address. Select every **responsible** next step.
%% choice correct
Stop and do not view any more records
%% choice correct
Write down what you saw, when, and how you came across it
%% choice correct
Report it privately to the organisation's security contact
%% choice
Keep testing tonight to measure how much data is exposed
%% choice
Post a screenshot online so the company is forced to fix it
%% explain
Responsible disclosure means stopping, recording, and telling the owner privately so they can fix it. Testing further is unauthorised access, and posting it publicly puts the exposed people at risk before a fix exists.
%% end
