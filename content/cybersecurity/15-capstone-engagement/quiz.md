---
title: "Capstone: An Authorised Security Engagement: module quiz"
pass: 70
---
Twelve questions on the whole capstone: turning notes into findings, connecting the incidents, writing for two readers, and proving the fixes. Several show a short program; work out what each line does before you answer.

%% question q1 | choice
NIST's guide to security testing names four phases: planning, discovery, attack and reporting. Which one runs alongside all the others instead of waiting until the end?
%% choice correct
Reporting
%% choice
Planning
%% choice
Discovery
%% choice
Attack
%% explain
Reporting starts on the first morning, with notes and times for everything you do. A report written from memory at the end misses times, commands and evidence, which is why you have kept notes since Thursday.
%% end

%% question q2 | choice
Which of these is an **incident** in the report, not a finding, an observation or a limitation?
%% choice correct
On 4 March a forged request changed the price of rice
%% choice
The price form accepts requests without a CSRF token
%% choice
The riders' tablet, outside the scope, is signed in as Emeka
%% choice
The database server's settings were not reviewed
%% explain
An incident is something that actually happened. The missing token is the finding, the weakness that let it happen. The tablet is an observation, seen but outside the scope, and the unreviewed server is a limitation of the test.
%% end

%% question q3 | predict
What does this print?

```python
def rating(likelihood, impact, exploited=False):
    if exploited:
        likelihood = 3
    score = likelihood * impact
    if score == 9:
        return "Critical"
    if score >= 6:
        return "High"
    if score >= 3:
        return "Medium"
    return "Low"

print(rating(2, 3), rating(1, 1, exploited=True))
```
%% answer
High Medium
%% explain
2 × 3 is 6, which is High. The second weakness has already been used, so its likelihood becomes 3, and 3 × 1 is 3, which is Medium. Something that has already happened cannot be "unlikely".
%% end

%% question q4 | fill
Fill the gap so the program prints the `/24` network that an address belongs to.

```python
import ipaddress
net = ipaddress.ip_network("203.0.113.62/24", strict=___)
print(net)
```
%% answer
False
%% expected
203.0.113.0/24
%% explain
With `strict=True`, the default, Python refuses an address with host bits set. `strict=False` sets the last number to 0 and gives the network. A shared network is a clue worth checking, never proof on its own.
%% end

%% question q5 | choice
You weigh three explanations for Thursday's login with Analysis of Competing Hypotheses. Which one do you prefer?
%% choice correct
The one with the fewest pieces of evidence against it
%% choice
The one with the most pieces of evidence for it
%% choice
The one that names a person
%% choice
The one you thought of first
%% explain
Evidence that fits one explanation often fits the others too, so counting support proves little. One clear inconsistency can rule an explanation out, which is why the method counts evidence against each one.
%% end

%% question q6 | multi
Which belong on Tunde's one-page summary?
%% choice correct
What happened, in terms of customers, money and time
%% choice correct
What has already been done about it
%% choice correct
The decisions he needs to make
%% choice
The ATT&CK technique numbers for each step of the intrusion
%% choice
The full log of commands you ran
%% explain
Tunde decides; Chidi fixes. The summary gives the decision-maker impact, action and choices in plain words. Technique numbers and the command log belong in the findings and appendices, where the people who need them will look.
%% end

%% question q7 | predict
What does this print?

```python
import re
line = "Set-Cookie: session=4f2a9c1e7b; Path=/"
print(re.sub(r"(session=)[0-9a-f]+", r"\1[removed]", line))
```
%% answer
Set-Cookie: session=[removed]; Path=/
%% explain
The brackets capture `session=`, and `\1` puts it back in front of `[removed]`. The cookie's value is the only part that matches `[0-9a-f]+`, so the rest of the line is unchanged.
%% end

%% question q8 | choice
How do you prove that the shop's `/.env` file exposes its database password, while keeping rule 5?
%% choice correct
Show the `200` answer and its length from a request for the headers only, with `curl -sI`
%% choice
Download the file and paste the password into the report
%% choice
Log in to the database with the password to show that it works
%% choice
Send the password to Chidi in the staff group chat
%% explain
Rule 5 says stop at passwords: do not use or copy them. A headers-only request shows the file is served to anyone without anyone reading its contents. Chidi can confirm the rest from his own copy.
%% end

%% question q9 | order
Tunde's acceptance of F-14 was signed on 23 March and lasts 38 days. Put the lines in order to print the day it expires. One line is not needed.
%% lines
from datetime import date, timedelta
signed = date(2026, 3, 23)
expires = signed + timedelta(days=38)
print(expires.strftime("%d %B"))
%% distractors
expires = signed + timedelta(weeks=38)
%% expected
30 April
%% explain
Each line needs the one before it: the import, the date it was signed, the expiry date, the output. Eight days take 23 March to 31 March and thirty more reach 30 April. `timedelta(weeks=38)` would give a date in December.
%% end

%% question q10 | choice
After the fixes, the shop's "on its way" texts stopped reaching customers, though they worked on 12 March. What is that in the retest?
%% choice correct
Broken by the change: a regression, caused by a fix
%% choice
Still open: an old finding that was not fixed
%% choice
Fixed: the check now behaves differently
%% choice
Nothing to do with security, so it stays out of the report
%% explain
It passed before and fails now, so a change broke it: here the new outgoing rules left out the text-message provider. A retest checks that what worked still works, because a fix that breaks the business will be undone.
%% end

%% question q11 | multi
Which statements about the retest on 23 March are true?
%% choice correct
It needs a new signed letter, because the first window closed on 16 March
%% choice correct
It checks that things which worked before still work
%% choice correct
It tries neighbours of each fix, such as `/.env.bak` as well as `/.env`
%% choice
The first letter covers it, because the systems are the same
%% choice
A check that has never failed proves the fix works when it passes
%% explain
Permission has dates, and the first letter's ended. A retest looks for regressions as well as fixes, and it tests the class of problem, not only the example in the report. A check only earns trust once you have seen it fail where the problem exists.
%% end

%% question q12 | predict
What does this print?

```python
sightings = [("F-03", "Thu 09:03"), ("F-05", "Fri 10:20"), ("F-03", "Fri 11:45")]
by_cause = {}
for finding, when in sightings:
    by_cause.setdefault(finding, []).append(when)
print(len(by_cause), by_cause["F-03"])
```
%% answer
2 ['Thu 09:03', 'Fri 11:45']
%% explain
`setdefault` creates an empty list the first time a finding appears and returns the same list after that, so both F-03 sightings land in one list. Three sightings, two causes: the report has one finding per cause.
%% end
