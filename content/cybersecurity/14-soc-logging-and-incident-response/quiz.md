---
title: "SOC Logging and Incident Response: module quiz"
pass: 70
---
Twelve questions on the whole module: triage and escalation, timelines, reading an attack in stages, and the response from evidence to review. Several show a short program; work out what each line does before you answer.

%% question q1 | choice
A-1006 says "Antivirus definitions updated" on your own workstation. The update really happened and was expected. What kind of alert is it?
%% choice correct
A benign positive: the alert is correct, but the activity is harmless and needs no action
%% choice
A false positive: the event never happened
%% choice
A false negative: an attack that raised no alert
%% choice
A true positive that needs an emergency call
%% explain
The alert describes something real, so it is not false, but nothing bad happened. Alerts like this are worth tuning out of the queue, because every alert nobody needs to act on teaches people to skim the next one.
%% end

%% question q2 | predict
What does this print?

```python
log = ["Failed password for emeka from 198.51.100.77",
       "Accepted password for emeka from 198.51.100.77",
       "Failed password for root from 203.0.113.45"]
wins = [line.split()[-1] for line in log if line.startswith("Accepted")]
print(wins, len(log) - len(wins))
```
%% answer
['198.51.100.77'] 2
%% explain
Only one line starts with `Accepted`, and its last word is the address. The other two lines are failures. One failure followed by a success from the same address means the password was known, not guessed.
%% end

%% question q3 | multi
At 09:24 you add `sudo ufw insert 1 deny from 198.51.100.77` and `sudo ufw deny out to 198.51.100.23`. Which statements are true?
%% choice correct
New connections from `198.51.100.77` are refused
%% choice correct
web01 can no longer start new connections to `198.51.100.23`
%% choice correct
The intruder's open SSH session carries on until someone ends it
%% choice
The intruder's session is ended at once
%% choice
The cron job stops running `update.sh`
%% explain
ufw lets packets from connections that are already open through before it reads its rules, so the blocks stop the next connection, not the current one. Cron still starts the script every five minutes; it can no longer reach the malware server. Ending the session and disabling the job need root.
%% end

%% question q4 | fill
Fill the gap so the program prints the time in UTC.

```python
from datetime import datetime, timezone
when = datetime.strptime("12/Mar/2026:09:03:12 +0100", "%d/%b/%Y:%H:%M:%S %z")
print(when.astimezone(timezone.___).strftime("%H:%M:%S"))
```
%% answer
utc
%% expected
08:03:12
%% explain
`timezone.utc` is UTC, and `astimezone()` converts to it. The stamp says it is one hour ahead of UTC (`+0100`), so the `.env` download at 09:03:12 in Lagos is 08:03:12 UTC.
%% end

%% question q5 | choice
What does the rsyslog line `*.* @@logs.tundemart.internal:514` do?
%% choice correct
Sends a copy of every log message to the log server over TCP, as it is written
%% choice
Deletes logs older than 514 days
%% choice
Blocks the log server from reaching web01
%% choice
Moves the logs to the log server and removes them from web01
%% explain
`*.*` means every kind of message at every level, and two `@` signs mean TCP (one would mean UDP). The local logs stay; the copies on the log server are out of reach of anyone who later breaks into web01.
%% end

%% question q6 | choice
web01's clock is four minutes fast, while the router's flow records are right. What goes wrong when you merge them into one timeline?
%% choice correct
Events from web01 appear later than they happened, so the cron run seems to come after the data it sent
%% choice
Nothing, because sorting fixes the order
%% choice
The flow records disappear from the timeline
%% choice
Python refuses to sort times from two machines
%% explain
Sorting puts events in the order of their **recorded** times. If one clock is wrong, cause and effect can swap places. Keep clocks right with NTP, and check each machine's clock against a trusted one during an incident.
%% end

%% question q7 | multi
Which ATT&CK tactics does Thursday's evidence actually show?
%% choice correct
Initial Access: the login with a captured password
%% choice correct
Persistence: the edited cron script
%% choice correct
Command and Control: web01 calling `198.51.100.23` on port 4444
%% choice
Lateral Movement: logging in to another machine
%% choice
Impact: changing or destroying the shop's data
%% explain
The first three are in the logs and flows. No record shows a login to another machine or a change to the shop's data. "Not seen" is not "did not happen": both go on the list of questions for Chidi to check as root.
%% end

%% question q8 | predict
The first attack was at 09:02:14 and the session was ended at 09:31:00. What does this print?

```python
from datetime import datetime
start = datetime.fromisoformat("2026-03-12T09:02:14")
end = datetime.fromisoformat("2026-03-12T09:31:00")
print(end - start)
```
%% answer
0:28:46
%% explain
Subtracting two `datetime` values gives a `timedelta`, which prints as hours, minutes and seconds: 28 minutes and 46 seconds from the first attack to the intruder being thrown out.
%% end

%% question q9 | order
Put these lines in order to print the day and time by which the regulator must be told, 72 hours after 09:15:42 on Thursday 12 March. One line is not needed.
%% lines
from datetime import datetime, timedelta
aware = datetime.fromisoformat("2026-03-12T09:15:42+01:00")
deadline = aware + timedelta(hours=72)
print(deadline.strftime("%A %H:%M"))
%% distractors
deadline = aware + timedelta(days=72)
%% expected
Sunday 09:15
%% explain
Each line needs the one before it: the import, the moment of awareness, the deadline, the output. 72 hours is three days, so Thursday morning becomes Sunday morning. `timedelta(days=72)` would give a date in May.
%% end

%% question q10 | choice
Why must Chidi disable the `update.sh` line in `/etc/crontab` before killing the running copy of the script?
%% choice correct
Otherwise cron starts the script again within five minutes
%% choice
Killing a process is impossible while its cron line exists
%% choice
The crontab is evidence and must be changed first
%% choice
It makes no difference which comes first
%% explain
The cron job is the intruder's persistence: it runs the script again and again by itself. Kill the process first and the job brings it back at the next five-minute mark; disable the job first and the kill is final.
%% end

%% question q11 | choice
Under Nigeria's Data Protection Act 2023, when must a business tell the Nigeria Data Protection Commission about a personal data breach that is likely to put people's rights at risk?
%% choice correct
Within 72 hours of becoming aware of it
%% choice
Only once the investigation has proved what was taken
%% choice
Within 30 days of the breach happening
%% choice
Never, if the business fixes the weakness
%% explain
Section 40 sets a 72-hour clock from awareness, and the people affected must be told straight away when the risk to them is high. The clock does not wait for certainty, which is why the analyst's job is to give the decision-makers facts, unknowns and the deadline quickly.
%% end

%% question q12 | multi
Which of these actions from the post-incident review are written well?
%% choice correct
"Zainab: leavers' checklist used on every last day, starting 20 March"
%% choice correct
"Chidi: rider accounts, each with MFA, by 16 March"
%% choice correct
"Chidi: high-severity alerts sent to his phone by 31 March"
%% choice
"Everyone: be more careful with links"
%% choice
"Musa: write a letter apologising for the breach"
%% explain
A good action names one owner, says exactly what will change and gives a date, so the next review can check it. "Be more careful" has no owner, no date and no way to check it, and a letter of apology blames a person for a gap in the system.
%% end
