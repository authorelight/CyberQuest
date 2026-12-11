---
title: "Clean Up, Recover and Learn Without Blame"
---
You have found the intruder, warned Zainab, blocked the addresses, built the timeline and read the attack stage by stage. What remains is the part people imagine when they hear "incident response": throwing the intruder out, removing everything they left behind, getting the shop back to normal and making sure it does not happen again.

Most teams follow the cycle in NIST's 2012 incident handling guide: **preparation**; **detection and analysis**; **containment, eradication and recovery**; and **post-incident activity**. In April 2025 NIST replaced that guide with a new one (SP 800-61 Revision 3) that files the same work under the six functions of its Cybersecurity Framework 2.0, so you will meet both sets of names. The work does not change. Lessons 1 to 3 were detection and analysis; this lesson is the rest.

## Evidence before anything changes

Every step that removes the intruder also destroys evidence. End the session and the record of who was connected disappears; restart the server and Ubuntu empties `/tmp`, taking `update.sh` with it. So the rule is: collect first, in order of how quickly each thing vanishes. This **order of volatility** comes from an old internet standard for evidence collection (RFC 3227):

```python run
EVIDENCE = [
    ("logs in /var/log", 5),
    ("who is logged in (w, last)", 2),
    ("copy of /tmp/.cache/update.sh", 4),
    ("running processes (ps -ef)", 3),
    ("last night's database backup", 6),
    ("open connections (ss -tnp)", 2),
    ("contents of memory", 1),
]

for item, rank in sorted(EVIDENCE, key=lambda e: e[1]):
    print(rank, item)
```

`key=lambda e: e[1]` sorts by the second item of each pair, the rank. Memory comes first but needs special tools, so a small shop usually skips it. You saved the next three in Lesson 1, in your notes, with the time. The script comes next. Record its fingerprint and its times before anyone touches it:

```shell sim label="Web server" host="web01"
sha256sum /tmp/.cache/update.sh
ls -l /tmp/.cache/update.sh /usr/local/bin/backup.sh /opt/tools/logviewer
```

Chidi copies the evidence into a folder only root can read, with the times kept (`cp -p`), and writes the hashes down. A note of who collected what, when, and where it is kept is called the **chain of custody**. If the incident ever reaches a court, an insurer or the regulator, that note is what makes the evidence believable.

## Containment: Chidi's steps

At 09:27 Chidi logs in to web01. Your firewall blocks already stop new connections; his job is the ones that are open and the job that would reopen them:

```
# 09:27 evidence: copies with their times kept, then fingerprints
sudo mkdir -m 700 /root/evidence-2026-03-12
sudo cp -p /tmp/.cache/update.sh /etc/crontab /root/evidence-2026-03-12/
sudo sha256sum /root/evidence-2026-03-12/*

# 09:31 the intruder
sudo usermod -L -e 1 emeka        # lock the password and expire the account
sudo pkill -KILL -u emeka         # end every process it runs, including the session
sudo nano /etc/crontab            # put a # in front of the update.sh line
sudo kill 1420                    # the copy of update.sh that is running now

# 09:33 the forgotten web server with the database copy
sudo kill 1180
```

`usermod -L` locks the password and `-e 1` sets the account to have expired on 2 January 1970, which also stops key logins. `pkill -KILL -u emeka` ends every process belonging to the account. The order matters. Lock before you end the session, or the intruder can log straight back in from a different address. Disable the cron line before killing the script, or cron starts it again within five minutes: that is what persistence means. A checklist catches mistakes in the order:

```python run
RULES = [("save evidence", "end the session"),
         ("lock the account", "end the session"),
         ("save evidence", "disable the cron line"),
         ("disable the cron line", "kill the running script")]

plan = ["lock the account", "end the session", "kill the running script",
        "disable the cron line", "save evidence"]

for first, then in RULES:
    if plan.index(first) > plan.index(then):
        print(f"problem: '{first}' must come before '{then}'")
```

`plan.index(step)` gives a step's position in the list, so a rule is broken when its first step sits later than its second. Reorder `plan` until nothing prints.

The session ends at 09:31, about fifteen minutes after you first saw it. That figure, **time to contain**, belongs in the report alongside the dwell time from Lesson 3.

%% question q-ir-first | choice
Chidi is about to end the intruder's session. What should already have happened?
%% choice correct
The output of `w`, `ss` and `ps` is saved with the time, and `update.sh` is copied and hashed
%% choice
The server has been restarted to clear out the intruder
%% choice
`update.sh` has been deleted
%% choice
Every log has been backed up and deleted to save space
%% explain
Ending the session destroys the live record of it, and a restart would also empty `/tmp`. Deleting the script removes the best evidence of what the intruder did. Collect the most volatile evidence first, then contain.
%% end

## Eradication: every foothold, not only the obvious one

Containment stops the bleeding; **eradication** removes everything the intruder left and every way back in. An intruder who still has a second door watches you close the first. Compare the server with the hardened baseline planned in Module 13:

```python run
BASELINE = {"accounts that can log in": {"root", "chidi", "analyst"},
            "commands in /etc/crontab": {"run-parts", "/usr/local/bin/backup.sh"},
            "ports open to every network": {22, 80, 443},
            "extra SUID programs": set()}

THURSDAY = {"accounts that can log in": {"root", "chidi", "analyst", "emeka"},
            "commands in /etc/crontab": {"run-parts", "/usr/local/bin/backup.sh", "/tmp/.cache/update.sh"},
            "ports open to every network": {22, 80, 443, 3306, 8080},
            "extra SUID programs": {"/opt/tools/logviewer"}}

for check, expected in BASELINE.items():
    extra = sorted(THURSDAY[check] - expected)
    print(f"{check:28}", extra if extra else "as expected")
```

`THURSDAY[check] - expected` is a set difference: what is there that should not be. Some of it the intruder used, some of it was waiting to be used, and all of it goes. Then the checks only root can do, from Lesson 3's gaps: every `authorized_keys` file and every crontab, including the per-user ones in `/var/spool/cron/crontabs`, for entries nobody recognises; the emeka account's shell history; the database server's logs for the 09:09 connection.

Finally, change every secret the intruder could have seen, from a clean machine. The database password was in `.env`, which 203.0.113.45 downloaded at 09:03:12, so assume an attacker has it. It gets changed, and it moves out of the website's folder, as Chidi's own to-do list said.

%% redteam Watching the clean-up
An intruder with a second way in, such as a planted key or a job you missed, sees you close the first and may dig in deeper or destroy what they can on the way out. That is why eradication is planned first and done in one go, and why new passwords are set from a machine you trust, not from the one that was attacked.
%% end

## Recovery: clean it or rebuild it?

Recovery means getting the shop running normally, safely. The big decision is whether web01 can be trusted once cleaned, and it comes down to one question: could the intruder have become root? If so, they could have changed anything, including the tools you would use to check.

```python run
ROADS_TO_ROOT = {
    "sudo": "ruled out: refused at 09:06:02, not in the sudo group",
    "backup.sh, run by root at 02:30": "ruled out: unchanged since 2 February",
    "logviewer, SUID root": None,
}

for road, answer in ROADS_TO_ROOT.items():
    print(f"{road:32} {answer or 'UNKNOWN: it leaves no record'}")

still_open = [road for road, answer in ROADS_TO_ROOT.items() if answer is None]
print("decision:", "rebuild web01" if still_open else "clean it in place")
```

`answer or '...'` uses the text after `or` when `answer` is `None`. The time on `backup.sh` rules it out: any change would have set its time to Thursday, and only the file's owner, root, can set its time back. But `logviewer` runs as root for anyone and records nothing, so nobody can prove it was not used. When you cannot rule out root, you **rebuild**: a fresh install, set up from Module 13's hardening plan and tested on staging first, the shop's code from Chidi's own copy rather than from web01, the data from the last backup before Thursday morning, every pending update applied, and every password and key used on the old server changed. Then watch it closely for a few weeks: an alert on any of the indicators, and someone who reads it.

%% question q-ir-rebuild | choice
Why does the team rebuild web01 instead of cleaning it?
%% choice correct
`logviewer` let any account act as root without leaving a record, so they cannot prove the intruder did not, and a root intruder could hide anything
%% choice
Rebuilding is faster than cleaning
%% choice
The intruder deleted the logs
%% choice
The law requires every hacked server to be rebuilt
%% explain
The deciding question is whether root can be ruled out. `sudo` and `backup.sh` can be; `logviewer` cannot, because it leaves no trace. Once root is possible, nothing on the machine can be trusted, including the tools you would check it with.
%% end

## Closing the phishing thread

The attack began with a text message on Wednesday, so recovery is not finished until that door is shut too. The riders stop sharing Emeka's account: each gets their own, with MFA (Module 11), and the password taped to the back of the tablet goes in the bin. Every account that used the same password as Emeka's is changed. Zainab sends staff a short note on reporting suspicious messages, with the link written safely as `hxxp://tundemart-staff-login[.]example`, never as a working link. Chidi reports the domain to its registrar's abuse team and to the Lagos Retail Security Network, whose bulletin you used in Lesson 1.

And the office router, which answers every machine's DNS questions, refuses to look up the fake site at all. Check which of Wednesday's lookups that would have stopped:

%% file dns.log
time      client      type  name                           answer
15:02:11  10.10.0.7   A     mail.tundemart.example         192.0.2.20
15:09:48  10.10.0.12  A     www.tundemart.example          192.0.2.10
15:14:40  10.10.0.9   A     tundemart.example              192.0.2.10
15:20:52  10.10.0.14  A     tundemart-staff-login.example  203.0.113.80
15:31:07  10.10.0.7   A     shop.tundemart.internal        10.10.0.21
15:40:19  10.10.0.41  A     update.windows.example         192.0.2.70
16:05:02  10.10.0.14  A     tundemart-staff-login.example  203.0.113.80
16:30:45  10.10.0.9   A     fonts.cdn.example              192.0.2.60
%% end

```python run
BLOCKLIST = {"tundemart-staff-login.example", "adebayo-foods-login.example"}

for line in open("dns.log").read().splitlines()[1:]:
    time, client, kind, name, answer = line.split()
    if name in BLOCKLIST:
        print(time, client, name, "-> would be refused")
```

`[1:]` skips the header line, and `line.split()` splits on any run of spaces. Both of Musa's visits from the dispatch tablet would have failed with "site not found". A real blocklist must also catch names such as `www.tundemart-staff-login.example`; you will write that check below.

```shell sim label="Analyst workstation"
grep tundemart-staff-login evidence/dns.log
grep dispatch evidence/dhcp-leases.csv
```

## Telling the people affected

Two things might have exposed customers' personal data: the database copy offered on port 8080 since 08:41, which kept no record of downloads, and the 48 KB sent to the malware server. Nobody knows yet whether either reached anyone. That uncertainty does not make the question go away.

Nigeria's Data Protection Act 2023 (section 40) says a business that suffers a personal data breach likely to put people's rights and freedoms at risk must tell the Nigeria Data Protection Commission within **72 hours** of becoming aware of it, and must tell the people affected straight away when the risk to them is high. Whether this incident meets that test is Tunde's decision, made with a lawyer; this course is not legal advice. Your job is to give him the facts, the unknowns and the clock:

```python run
from datetime import datetime, timedelta

aware = datetime.fromisoformat("2026-03-12T09:15:42+01:00")
deadline = aware + timedelta(hours=72)
print("aware of it:", aware.strftime("%A %d %B, %H:%M"))
print("notify by:  ", deadline.strftime("%A %d %B, %H:%M"))

review = datetime.fromisoformat("2026-03-13T17:00:00+01:00")
left = deadline - review
print(f"at Friday's 17:00 meeting, {left.total_seconds() / 3600:.0f} hours remain")
```

`%A` is the day's name and `%B` the month's. The clock counts from the earliest moment the business knew, not from when the investigation finishes, so it runs out on Sunday morning. Waiting for certainty is not an option the law gives.

## Learning without blame

On Tuesday 17 March, everyone involved meets for a **post-incident review**: Tunde, Zainab, Chidi, you and Musa, who is there to help, not to be judged. It goes through the timeline, what went well (an alert fired; a person checked within minutes; the intruder was out within fifteen), what went badly, why, and what will change.

The rule that makes it work is that it is **blameless**: it asks how the system let a sensible person make a mistake, not who to punish. Musa tapped a link that had been forwarded to the staff group as a warning, and typed a password that had been taped to the tablet since January. Blame him and the next person who makes a mistake hides it; fix the system and the mistake cannot happen the same way twice. Blameless does not mean nobody is responsible. Every action from the review gets an **owner** and a **date**, and the review checks them later.

%% question q-ir-blameless | multi
Which of these findings are written the blameless way?
%% choice correct
"Leavers' accounts had no closing step, so Emeka's stayed active for two months"
%% choice correct
"The riders shared one account whose password was taped to the tablet, because nobody had set up rider accounts"
%% choice correct
"The warning was forwarded with a working link, because staff had no guidance on sharing suspicious messages"
%% choice
"Musa was careless and typed a password into a fake page"
%% choice
"Chidi caused the breach by writing a world-writable script"
%% explain
Each blameless finding names a gap in how the business works and points straight at a fix: a leavers' checklist, rider accounts, guidance on sharing warnings. The other two name a person and point at nothing, and they teach everyone to stay quiet next time.
%% end

%% blueteam Write the playbook now
Preparation is the first phase for a reason. One page is enough: who to call and in what order, who may approve changes to live systems, where evidence is kept, how to reach the hosting company and the domain registrar, and the 72-hour clock. Thursday went well partly because rule 7 already named Zainab. Write the rest down before the next incident, not during it.
%% end

## Your turn

%% exercise ex-ir-order | Check the order
Write `order_problems(plan, rules)`. `plan` is a list of step names in the order they will be done; `rules` is a list of `(first, then)` pairs meaning `first` must happen before `then`. Return a list of strings `"FIRST before THEN"`, one for each broken rule, in the order of `rules`. Ignore a rule if either of its steps is not in the plan.
%% starter
def order_problems(plan, rules):
    problems = []
    for first, then in rules:
        # Skip rules about steps that are not in the plan
        pass
    return problems
%% solution
def order_problems(plan, rules):
    problems = []
    for first, then in rules:
        if first not in plan or then not in plan:
            continue
        if plan.index(first) > plan.index(then):
            problems.append(f"{first} before {then}")
    return problems
%% tests
RULES = [("save evidence", "end the session"), ("lock the account", "end the session"),
         ("save evidence", "disable the cron line"), ("disable the cron line", "kill the running script")]
good = ["save evidence", "lock the account", "end the session", "disable the cron line", "kill the running script"]
expect(order_problems(good, RULES), [], "Chidi's order")
bad = ["lock the account", "end the session", "kill the running script", "disable the cron line", "save evidence"]
expect(order_problems(bad, RULES), ["save evidence before end the session", "save evidence before disable the cron line",
                                    "disable the cron line before kill the running script"], "the order from the lesson")
expect(order_problems(["end the session", "lock the account"], RULES), ["lock the account before end the session"], "steps missing from the plan are ignored")
expect(order_problems([], RULES), [], "an empty plan")
%% hint
`if first not in plan or then not in plan: continue` skips rules that do not apply.
%% hint
A rule is broken when `plan.index(first) > plan.index(then)`; then append `f"{first} before {then}"`.
%% end

%% exercise ex-ir-blocklist | Block a domain and everything under it
Write `blocked(name, blocklist)`. Return `True` if `name` is one of the domains in `blocklist` or any name under one of them, such as `www.tundemart-staff-login.example`. Ignore capital letters and a dot at the very end of `name` (DNS names are sometimes written with one). A different name that merely ends with the same letters, such as `evil-tundemart-staff-login.example`, is not blocked.
%% starter
def blocked(name, blocklist):
    name = name.lower().rstrip(".")
    # The name itself, or a name ending in "." + a blocked domain
    return False
%% solution
def blocked(name, blocklist):
    name = name.lower().rstrip(".")
    return any(name == domain or name.endswith("." + domain) for domain in blocklist)
%% tests
BL = {"tundemart-staff-login.example", "adebayo-foods-login.example"}
expect(blocked("tundemart-staff-login.example", BL), True, "the fake site")
expect(blocked("www.tundemart-staff-login.example", BL), True, "a name under it")
expect(blocked("Login.TundeMart-Staff-Login.example.", BL), True, "capitals and a final dot")
expect(blocked("tundemart.example", BL), False, "the real site")
expect(blocked("evil-tundemart-staff-login.example", BL), False, "same ending, different domain")
expect(blocked("anything.example", set()), False, "an empty blocklist")
%% hint
Compare each blocked domain with the name: equal, or the name ends with `"." + domain`. The dot is what stops `evil-tundemart-staff-login.example` matching.
%% hint
`any(... for domain in blocklist)` is `True` as soon as one domain matches.
%% end

%% exercise ex-ir-actions | Overdue actions
Write `overdue(actions, today)`. Each action is a dictionary with `"what"`, `"owner"`, `"due"` (a date such as `"2026-03-16"`) and `"done"` (`True` or `False`). Return strings `"OWNER: WHAT (due DATE)"` for every action that is not done and whose due date is before `today`, sorted by due date and then by owner.
%% starter
def overdue(actions, today):
    late = []
    # Not done, and due before today
    return [f"{a['owner']}: {a['what']} (due {a['due']})" for a in late]
%% solution
def overdue(actions, today):
    late = [a for a in actions if not a["done"] and a["due"] < today]
    late.sort(key=lambda a: (a["due"], a["owner"]))
    return [f"{a['owner']}: {a['what']} (due {a['due']})" for a in late]
%% tests
ACTIONS = [
    {"what": "move the database password out of .env", "owner": "Chidi", "due": "2026-03-12", "done": True},
    {"what": "SSH keys only, from the office only", "owner": "Chidi", "due": "2026-03-13", "done": False},
    {"what": "rider accounts with MFA", "owner": "Chidi", "due": "2026-03-16", "done": False},
    {"what": "staff guidance on suspicious messages", "owner": "Zainab", "due": "2026-03-16", "done": False},
    {"what": "leavers' checklist and quarterly account review", "owner": "Zainab", "due": "2026-03-20", "done": False},
    {"what": "rebuild web01 from the hardening plan", "owner": "Chidi", "due": "2026-03-19", "done": False},
]
expect(overdue(ACTIONS, "2026-03-17"), ["Chidi: SSH keys only, from the office only (due 2026-03-13)",
                                        "Chidi: rider accounts with MFA (due 2026-03-16)",
                                        "Zainab: staff guidance on suspicious messages (due 2026-03-16)"], "at the review on 17 March")
expect(overdue(ACTIONS, "2026-03-13"), [], "an action due today is not late yet")
expect(overdue(ACTIONS, "2026-04-01")[-1], "Zainab: leavers' checklist and quarterly account review (due 2026-03-20)", "two weeks later")
expect(overdue([], "2026-03-17"), [], "no actions")
%% hint
ISO dates compare correctly as text, so `a["due"] < today` works. Keep only actions where `not a["done"]` too.
%% hint
Sort with `key=lambda a: (a["due"], a["owner"])`: a tuple sorts by its first item, then its second.
%% end

## What you learned

- The response cycle: preparation; detection and analysis; containment, eradication and recovery; post-incident activity. NIST's 2025 guide files the same work under CSF 2.0's functions.
- Collect evidence in **order of volatility** before changing anything, hash it, and keep a **chain of custody**.
- Contain in the right order: block, lock, end the session, disable the job, then kill it. **Eradicate** every foothold and change every secret the intruder could have seen.
- If root cannot be ruled out, **rebuild** from a known-good setup instead of cleaning, then watch closely.
- Close the human route too: own accounts, MFA, a DNS block, defanged warnings. Personal data at risk starts a **72-hour** clock under Nigeria's Data Protection Act: give the decision-makers facts, unknowns and the deadline.
- A **blameless** review fixes systems, not people, and every action gets an owner and a date.
