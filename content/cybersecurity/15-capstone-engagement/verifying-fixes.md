---
title: "Proving the Fixes, Closing the Job and What Comes Next"
---
Monday 23 March, 09:00. A week ago you handed Tunde the report. Since then, Module 14's review has met, Chidi has rebuilt web01 and changed the shop's code, and the critical findings are marked "fixed" on his list. Tunde wants to know whether "fixed" is true.

Finding out is a test, so it needs permission. The first letter's window closed at 17:00 on 16 March, and testing even one day later without a new letter would be unauthorised access, however well meant. Tunde signed a second letter on 18 March: the same systems, Monday 23 March only, 09:00 to 17:00, to check the fixes and nothing else. The rules of engagement carry over unchanged.

A retest asks two questions about every finding. Is the problem gone? And does everything that used to work still work? A fix that breaks the shop is a new problem, and a retest that only checks the old ones will miss it.

## A check you have never seen fail

Each check is a small command or program that answers PASS or FAIL. Before you trust its PASS, you have to see it FAIL where the problem really exists, because a check with a typo in it can pass everything. The lab still holds the shop as it was on 12 March, the broken version. Staging shows what fixed looks like: it has always been set up the way the shop should be, as you saw in Module 4. A good check fails on the first and passes on the second.

```shell sim label="Analyst workstation"
curl -sI https://shop.tundemart.internal/
curl -sI https://staging.tundemart.internal/
```

Here is a check for the session cookie's protections (Module 4), run on the two `Set-Cookie` lines with their values removed, as Lesson 3 taught:

```python run
SHOP = "Set-Cookie: session=[removed]; Path=/"
STAGING = "Set-Cookie: session=[removed]; Path=/; HttpOnly; Secure; SameSite=Lax"

def cookie_check(line):
    flags = [part.strip().split("=")[0].lower() for part in line.split(";")[1:]]
    missing = [flag for flag in ("HttpOnly", "Secure", "SameSite") if flag.lower() not in flags]
    return "PASS" if not missing else "FAIL, missing " + ", ".join(missing)

print("shop on 12 March:", cookie_check(SHOP))
print("staging:         ", cookie_check(STAGING))
```

`line.split(";")[1:]` skips the cookie itself and keeps its settings, and `.split("=")[0]` turns `SameSite=Lax` into its name. The check failed where it should and passed where it should, so its PASS on Monday's shop can be believed.

The same pairing works for the other web findings. Test-a asks for test-b's order on both sites, and the requests for `/.env` and an old TLS version go to both:

```shell sim label="Analyst workstation"
curl -s -b "session=9d41c07be2" https://shop.tundemart.internal/api/orders/10562
curl -s -b "session=e3b8a1c94f2d7065b1a8c3e9d4f70a62" https://staging.tundemart.internal/api/orders/10562
```

```shell sim label="Analyst workstation"
curl -sI https://staging.tundemart.internal/.env
openssl s_client -connect staging.tundemart.internal:443 -tls1_1 -cipher "DEFAULT:@SECLEVEL=0" -brief
```

On the old shop each one shows the problem you reported; on staging the order is a `404`, `/.env` is a `404`, and TLS 1.1 is refused.

%% question q-fix-fail | choice
You write a new check for the order fix. Why run it first against the shop as it was on 12 March?
%% choice correct
To see it fail where the problem exists; a check that has never failed may not be able to
%% choice
To read more customers' orders while the flaw is still there
%% choice
Because staging is out of scope for the retest
%% choice
To measure how fast the old server answers
%% explain
A check with a mistake in it can report PASS for everything. Seeing it FAIL on the broken version and PASS on the fixed one proves it measures the right thing. Reading customers' data is never the point, and rule 5 still applies.
%% end

## Check the setting in effect, not the line you added

Server settings need the same care. Here is web01's SSH configuration on 12 March:

```shell sim label="Web server" host="web01"
grep -E "^(PermitRootLogin|PasswordAuthentication)" /etc/ssh/sshd_config
ss -tln
```

When Chidi first tried the fix on staging, he added two new lines at the bottom of the file and left the old ones above them. The file looked right, but the SSH server reads **the first value** it finds for each setting and ignores the rest. A check that reads settings the same way catches it:

```python run
WANT = {"permitrootlogin": "no", "passwordauthentication": "no"}

def ssh_problems(config):
    found = {}
    for line in config.splitlines():
        words = line.split()
        if len(words) >= 2 and not words[0].startswith("#"):
            found.setdefault(words[0].lower(), words[1].lower())
    return [f"{key} is {found.get(key, 'not set')}" for key, want in WANT.items() if found.get(key) != want]

BEFORE = """# TundeMart web01: SSH server settings
Port 22
PermitRootLogin yes
PasswordAuthentication yes
PubkeyAuthentication yes
MaxAuthTries 6
X11Forwarding yes
AllowUsers chidi analyst emeka"""

FIRST_TRY = BEFORE + "\nPermitRootLogin no\nPasswordAuthentication no"

REBUILT = """# web01, rebuilt 19 March
Port 22
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
X11Forwarding no
AllowUsers chidi"""

for name, config in (("12 March", BEFORE), ("first try", FIRST_TRY), ("rebuilt", REBUILT)):
    problems = ssh_problems(config)
    print(f"{name:10} {'PASS' if not problems else 'FAIL: ' + ', '.join(problems)}")
```

`setdefault` stores a value only if the key is not there yet, so the first value wins, as it does for the SSH server. On a real server, `sudo sshd -T` prints the settings the server is actually using, which is even better than reading the file. The listening ports from `ss -tln` get the same treatment: anything reachable from the network that is not on the allowed list fails.

```python run
BEFORE = """Netid State  Recv-Q Send-Q   Local Address:Port  Peer Address:Port
tcp   LISTEN 0      128             0.0.0.0:22  0.0.0.0:*
tcp   LISTEN 0      511             0.0.0.0:80  0.0.0.0:*
tcp   LISTEN 0      511            0.0.0.0:443  0.0.0.0:*
tcp   LISTEN 0      151           0.0.0.0:3306  0.0.0.0:*
tcp   LISTEN 0      5             0.0.0.0:8080  0.0.0.0:*
tcp   LISTEN 0      100           127.0.0.1:25  0.0.0.0:*"""

REBUILT = """Netid State  Recv-Q Send-Q   Local Address:Port  Peer Address:Port
tcp   LISTEN 0      128             0.0.0.0:22  0.0.0.0:*
tcp   LISTEN 0      511             0.0.0.0:80  0.0.0.0:*
tcp   LISTEN 0      511            0.0.0.0:443  0.0.0.0:*
tcp   LISTEN 0      151          127.0.0.1:3306  0.0.0.0:*
tcp   LISTEN 0      100           127.0.0.1:25  0.0.0.0:*"""

ALLOWED = {22, 80, 443}

def open_to_network(ss_output):
    ports = set()
    for line in ss_output.splitlines()[1:]:
        address, port = line.split()[4].rsplit(":", 1)
        if address not in ("127.0.0.1", "[::1]"):
            ports.add(int(port))
    return ports

for name, output in (("12 March", BEFORE), ("rebuilt", REBUILT)):
    extra = sorted(open_to_network(output) - ALLOWED)
    print(f"{name:10} {'PASS' if not extra else 'FAIL, also open: ' + str(extra)}")
```

`rsplit(":", 1)` splits once, from the right, so an address that itself contains colons stays in one piece. On the rebuilt server MySQL listens only on `127.0.0.1`, for the shop on the same machine, and nothing listens on 8080 at all.

%% question q-fix-first | predict
What does this print?
```python
config = "PasswordAuthentication yes\nPasswordAuthentication no"
found = {}
for line in config.splitlines():
    key, value = line.split()
    found.setdefault(key, value)
print(found["PasswordAuthentication"])
```
%% answer
yes
%% explain
`setdefault` keeps the first value it sees and ignores the second, as the SSH server does. A fix added below the old line changes nothing, which is why the retest checks the setting in effect.
%% end

## Four answers, not two

Put every check in one list, the **regression suite**, and run it all on the retest morning. "Regression" means going backwards: something that worked and now does not. Comparing each check's result on 12 March with today's gives four possible answers. Here is part of TundeMart's suite:

```python run
STATUS = {
    (False, True): "fixed",
    (False, False): "still open",
    (True, False): "BROKEN BY THE CHANGE",
    (True, True): "still works",
}

SUITE = [
    # check, finding, passed on 12 March, passed on 23 March
    ("leavers' accounts closed", "F-01", False, True),
    ("SSH refuses passwords and root", "F-02", False, True),
    ("/.env not served", "F-03", False, True),
    ("no world-writable script in cron", "F-04", False, True),
    ("orders shown only to their owner", "F-05", False, True),
    ("product API rejects injected SQL", "F-06", False, True),
    ("ports 3306 and 8080 closed", "F-07, F-12", False, True),
    ("outgoing traffic only to an allow list", "F-13", False, True),
    ("search page encodes input", "F-14", False, False),
    ("TLS 1.1 refused", "F-17", False, True),
    ("home page loads", "", True, True),
    ("customers can pay", "", True, True),
    ("order texts reach customers", "", True, False),
]

counts = {}
for check, finding, before, after in SUITE:
    result = STATUS[(before, after)]
    counts[result] = counts.get(result, 0) + 1
    print(f"{result:21} {finding or '-':11} {check}")
print(counts)
```

A dictionary can use a pair such as `(False, True)` as its key, so one lookup turns two results into an answer. `finding or '-'` prints a dash for the checks that belong to no finding.

The last line matters most today. The suite places an order as test-b and checks that the "on its way" text reaches the test number `0800 555 0102`. On 12 March it did; today it does not. The new outgoing rules, the fix for F-13, left out the company that sends the shop's text messages. Nobody had complained, because nobody notices a text they never get. Chidi adds the provider to the allow list before lunch, and the check passes at 14:10.

F-14 is still open: the new search page that replaces the old one is not ready. A finding left open needs either a date for its fix or a written decision to live with it until then, signed by someone with the authority to accept the risk. Here that is Tunde:

```
RISK ACCEPTANCE: F-14, search page reflects input (Medium)
Reason:     the new search page replaces it on 30 April
Meanwhile:  the shop now sends staging's Content-Security-Policy, which
            stops injected scripts from running
Expires:    30 April 2026; retest that week
Accepted:   Tunde Bakare, Managing Director, 23 March 2026
```

An acceptance has an end date, so it cannot quietly become permanent.

%% redteam Retest the idea, not the example
Attackers do not repeat your proof; they try its neighbours. If `/.env` is blocked, they ask for `/.env.bak` or `/.git/config`. If one order address checks the owner, they try the invoice address or a different method. Retest the class of problem, not only the one request in your report.
%% end

```shell sim label="Analyst workstation"
curl -sI https://shop.tundemart.internal/.env.bak
curl -sI https://shop.tundemart.internal/.git/config
```

## Leave nothing behind

A tester who leaves accounts, files or access behind has created new findings. Before the engagement closes, everything you were given goes back:

```shell sim label="Web server" host="web01"
grep -v nologin /etc/passwd
cat /etc/crontab
find / -perm -4000 -type f 2>/dev/null
```

On 12 March that list of accounts included `analyst`, which is you; on the rebuilt server it must not. The crontab and the list of SUID programs (Module 13) are where forgotten things hide, as F-04 and F-10 showed, so they are checked again too. The same goes for test-a and test-b on the shop and staging, your network access, and every copy of the evidence.

```python run
CLOSE_OUT = [
    ("delete test-a and test-b on the shop and staging", "Chidi", True),
    ("remove the tester's network access and logins", "Chidi", True),
    ("allow the SMS provider; order texts pass again", "Chidi", True),
    ("sign the acceptance of F-14 until 30 April", "Tunde", True),
    ("hand the evidence to Zainab and delete your copies", "you", False),
    ("send report version 1.1 with the retest results", "you", False),
]

left = [f"{who}: {task}" for task, who, done in CLOSE_OUT if not done]
if left:
    print("Still to do before the engagement closes:")
    for item in left:
        print(" -", item)
else:
    print("Engagement closed.")
```

Both open items are yours. Report version 1.1 adds a retest section: each finding's status, the date it was checked, and the F-14 acceptance.

%% question q-fix-close | multi
Which must happen before the engagement is closed?
%% choice correct
The test accounts are deleted
%% choice correct
The tester's access to the network and servers is removed
%% choice correct
Any finding left open has a fix date or a signed, dated acceptance
%% choice correct
The evidence is handed over and the tester's copies are deleted
%% choice
The tester keeps the customers' order data for a portfolio
%% choice
The test accounts stay, ready for next year's tester
%% explain
Closing means nothing of yours is left in the client's systems and nothing of theirs is left with you. Customers' data never goes into a portfolio, and test accounts left behind are a way in for someone else.
%% end

## Keep checking

Tunde's last question is how he will know if things slip again. A fix can be undone: a contractor turns password logins back on to save time, or a new page brings an old mistake back. The answer is to run the suite every week and compare it with the week before. Here is the run of Monday 4 May:

```python run
LAST_WEEK = {
    "SSH refuses passwords and root": True,
    "/.env not served": True,
    "search page encodes input": False,
    "order texts reach customers": True,
}
THIS_WEEK = {
    "SSH refuses passwords and root": False,
    "/.env not served": True,
    "search page encodes input": True,
    "order texts reach customers": True,
}

changes = [(check, now) for check, now in THIS_WEEK.items() if LAST_WEEK.get(check) != now]
for check, now in changes:
    print(f"CHANGED: {check}: {'now passes' if now else 'NOW FAILS'}")
print(len(changes), "change(s) to look at;", len(THIS_WEEK) - len(changes), "the same as last week")
```

Reporting only what changed keeps the message short enough to be read. The new search page went live, so F-14 now passes; the SSH check caught the contractor's shortcut within a week instead of after the next break-in.

%% blueteam Make the checks permanent
Chidi runs the suite from cron every Monday at 07:00. The script belongs to root and nobody else can change it, the lesson of F-04, and its results go to a person who reads them, the lesson of F-13. Every new finding from now on gets a check in the suite the day it is fixed, so it can never quietly come back.
%% end

## Your turn

%% exercise ex-fix-status | Four answers
Write `retest_status(before_ok, after_ok)`. Both are `True` or `False`: whether a check passed on the first test and on the retest. Return `"fixed"`, `"still open"`, `"broken by the change"` or `"still works"`.
%% starter
def retest_status(before_ok, after_ok):
    if before_ok and after_ok:
        return "still works"
    # Three more cases
%% solution
def retest_status(before_ok, after_ok):
    if before_ok and after_ok:
        return "still works"
    if after_ok:
        return "fixed"
    if before_ok:
        return "broken by the change"
    return "still open"
%% tests
expect(retest_status(False, True), "fixed", "failed, then passed")
expect(retest_status(False, False), "still open", "failed both times")
expect(retest_status(True, False), "broken by the change", "passed, then failed")
expect(retest_status(True, True), "still works", "passed both times")
%% hint
Once the first `if` has handled both being `True`, a passing retest can only mean the check failed before.
%% hint
After that, `before_ok` being `True` means it passed before and fails now.
%% end

%% exercise ex-fix-headers | Missing security headers
Write `missing_headers(headers_text, required)`. `headers_text` is the output of `curl -sI`: a status line, then one `Name: value` header per line. Return the names in `required` that are not among the headers, in the order of `required`. Header names ignore capitals, so `x-frame-options` counts as `X-Frame-Options`, and only a header's name counts, never words inside its value.
%% starter
def missing_headers(headers_text, required):
    present = set()
    # Skip the status line, then add each header's name in lower case
    return []
%% solution
def missing_headers(headers_text, required):
    present = set()
    for line in headers_text.splitlines()[1:]:
        if ":" in line:
            present.add(line.split(":", 1)[0].strip().lower())
    return [name for name in required if name.lower() not in present]
%% tests
SHOP = "HTTP/1.1 200 OK\nServer: nginx/1.18.0 (Ubuntu)\nContent-Type: text/html\nSet-Cookie: session=[removed]; Path=/"
STAGING = "HTTP/1.1 200 OK\nServer: nginx\nStrict-Transport-Security: max-age=31536000\nContent-Security-Policy: default-src 'self'\nX-Frame-Options: DENY\nX-Content-Type-Options: nosniff"
R = ["Strict-Transport-Security", "Content-Security-Policy", "X-Frame-Options", "X-Content-Type-Options"]
expect(missing_headers(SHOP, R), R, "the shop on 12 March")
expect(missing_headers(STAGING, R), [], "staging")
expect(missing_headers("HTTP/1.1 200 OK\nx-frame-options: DENY", ["X-Frame-Options", "X-Content-Type-Options"]), ["X-Content-Type-Options"], "names in any capitals")
expect(missing_headers("HTTP/1.1 200 OK\nX-Note: Content-Security-Policy: planned", ["Content-Security-Policy"]), ["Content-Security-Policy"], "a name inside a value does not count")
expect(missing_headers("HTTP/1.1 200 OK", R), R, "no headers at all")
%% hint
`headers_text.splitlines()[1:]` skips the status line. `line.split(":", 1)[0]` is the part before the first colon, the header's name.
%% hint
Store names with `.strip().lower()`, then return `[name for name in required if name.lower() not in present]`.
%% end

%% exercise ex-fix-close | Ready to close?
Write `close_out(results, accepted)`. `results` is a list of `(finding, before_ok, after_ok)` tuples and `accepted` is a set of findings whose risk has been accepted in writing. Return a list of what blocks closing, in the order of `results`:

- a check that passed before and fails now gives `"F-xx: broken by the change"`, even if it is in `accepted`
- a check that failed both times and is not in `accepted` gives `"F-xx: still open, no written acceptance"`

If nothing blocks closing, return `["ready to close"]`.
%% starter
def close_out(results, accepted):
    blockers = []
    for finding, before_ok, after_ok in results:
        pass
    return blockers or ["ready to close"]
%% solution
def close_out(results, accepted):
    blockers = []
    for finding, before_ok, after_ok in results:
        if before_ok and not after_ok:
            blockers.append(f"{finding}: broken by the change")
        elif not before_ok and not after_ok and finding not in accepted:
            blockers.append(f"{finding}: still open, no written acceptance")
    return blockers or ["ready to close"]
%% tests
R = [("F-02", False, True), ("F-14", False, False), ("texts", True, False), ("F-05", False, True)]
expect(close_out(R, {"F-14"}), ["texts: broken by the change"], "a regression blocks closing")
expect(close_out(R, set()), ["F-14: still open, no written acceptance", "texts: broken by the change"], "in the order given")
expect(close_out([("F-02", False, True), ("F-14", False, False)], {"F-14"}), ["ready to close"], "open, but accepted in writing")
expect(close_out([("texts", True, False)], {"texts"}), ["texts: broken by the change"], "acceptance does not cover a regression")
expect(close_out([("home", True, True)], set()), ["ready to close"], "still works")
expect(close_out([], set()), ["ready to close"], "nothing to retest")
%% hint
Check for a regression first: `before_ok and not after_ok`. Acceptance does not matter for those.
%% hint
`blockers or ["ready to close"]` returns the list if it has anything in it, and `["ready to close"]` if it is empty.
%% end

## What comes next

You have now done, start to finish, what security professionals do: you agreed the rules, mapped the systems, found the weaknesses, handled a real intrusion, connected the evidence, wrote it up for two very different readers, and proved the fixes. Each part of that is somebody's whole job.

| Role | What the work looks like | Modules to revisit |
| --- | --- | --- |
| SOC analyst | watching alerts, triage, timelines, the first call to the client | 12, 14 |
| Penetration tester | permission letters, testing, reports like yours | 1, 7 to 11, 15 |
| Security engineer | hardening, firewalls, logging, fixing what testers find | 6, 12, 13 |
| Governance, risk and compliance | risk ratings, policies, data protection law, audits | 1, 8, 14 |

Skills fade without practice, so keep practising, legally:

- **Your own lab.** OWASP Juice Shop and DVWA (Damn Vulnerable Web Application) are shops built to be attacked. Run them on your own computer, and nobody else's data is at risk.
- **Free challenges.** CyLab Security Academy is Carnegie Mellon University's free challenge site; it was called picoCTF until 2026. OverTheWire's Bandit game drills the Linux of Module 2.
- **Guided labs.** TryHackMe and Hack The Box have free and paid levels, with machines that are yours to attack within their rules.

Write up what you practise in the shape of this report: the finding, the evidence, the fix and the check. Three clear write-ups on practice targets tell an employer more than a list of tools, and they are the start of a portfolio. Never publish anything about a real organisation's systems.

Entry-level certificates such as CompTIA Security+ and ISC2's Certified in Cybersecurity appear in many job adverts. Exams are revised every few years and prices change, so check the current version on the official site before you buy a study guide.

One rule never changes. Test only with written permission. Without it, testing someone else's system is a crime under Nigeria's Cybercrimes Act (2015, amended in 2024) and similar laws everywhere; with it, it is a profession. Tunde trusted you with his shop because you asked first, kept to the rules, and told him the truth in words he could use. Keep doing those three things and you will be trusted with a lot more.

## What you learned

- A **retest** needs its own written permission and checks two things: that each problem is gone, and that everything which worked still works.
- Trust a check only after seeing it **fail** where the problem exists, and **pass** where it does not.
- Check the setting in effect, not the line you added: SSH uses the first value it reads.
- A regression suite gives four answers: fixed, still open, broken by the change, still works. A finding left open needs a fix date or a signed, dated acceptance.
- Retest the class of problem, not only the example in your report.
- Leave nothing behind, then keep checking: a weekly suite that reports what changed, run by a script nobody else can edit.
- Practise only where you are allowed to, write up what you find, and never test without written permission.
