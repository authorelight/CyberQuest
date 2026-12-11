---
title: "Two Readers: The Report for Tunde and for Chidi"
---
Monday 16 March, 09:00. The meeting is at 15:00, and the report has two readers who need different things from it.

**Tunde** is not technical. He cares about customers, money and reputation, and he will read one page carefully and skim the rest. He needs to know what happened, how bad it is, what has been done and what he must decide. **Chidi** runs every system you tested. He needs to know exactly what is wrong, where, how to see it for himself, how to fix it and how to check the fix. A report that serves only one of them fails the other, so a professional report is written in layers.

| Section | For | What it holds |
| --- | --- | --- |
| Executive summary | Tunde | one page: what happened, what it means, what was done, what he must decide |
| Scope, method and limits | both | the letter, the rules, the dates, what was and was not tested |
| Incidents | both | the timeline from Lesson 2, with the strength of every link |
| Findings | Chidi | one entry per cause, worst first, each with evidence, a fix and a check |
| Observations | Tunde | what was seen outside the scope, and the decisions it needs |
| Appendices | Chidi | the command log, evidence hashes, a glossary |

## Numbers Tunde can trust

An executive summary lives on a few numbers, and every one of them must come from the evidence, worked out the same way each time. How many customers did the leak on Sunday 1 March touch?

%% file orders-api.log
2026-03-01 21:02:17 view_order user=3388 order=10471 owner=3388 status=200 ip=198.51.100.140
2026-03-01 21:15:40 view_order user=9 order=10474 owner=4102 status=200 ip=10.10.0.14
2026-03-01 21:15:52 view_order user=9 order=10475 owner=2210 status=200 ip=10.10.0.14
2026-03-01 21:16:05 view_order user=9 order=10476 owner=1866 status=200 ip=10.10.0.14
2026-03-01 21:40:03 view_order user=4102 order=10474 owner=4102 status=200 ip=198.51.100.152
2026-03-01 22:05:11 view_order user=2210 order=10475 owner=2210 status=200 ip=198.51.100.31
2026-03-01 22:31:40 signup user=5127 ip=203.0.113.62
2026-03-01 22:31:58 login user=5127 ip=203.0.113.62
2026-03-01 22:34:10 view_order user=5127 order=10463 owner=2954 status=200 ip=203.0.113.62
2026-03-01 22:34:12 view_order user=5127 order=10464 owner=3017 status=200 ip=203.0.113.62
2026-03-01 22:34:14 view_order user=5127 order=10465 owner=1188 status=200 ip=203.0.113.62
2026-03-01 22:34:16 view_order user=5127 order=10466 owner=4410 status=200 ip=203.0.113.62
2026-03-01 22:34:18 view_order user=5127 order=10467 owner=1207 status=200 ip=203.0.113.62
2026-03-01 22:34:20 view_order user=5127 order=10468 owner=2954 status=200 ip=203.0.113.62
2026-03-01 22:34:22 view_order user=5127 order=10469 owner=3702 status=200 ip=203.0.113.62
2026-03-01 22:34:24 view_order user=5127 order=10470 owner=2861 status=200 ip=203.0.113.62
2026-03-01 22:34:26 view_order user=5127 order=10471 owner=3388 status=200 ip=203.0.113.62
2026-03-01 22:34:28 view_order user=5127 order=10472 owner=4977 status=200 ip=203.0.113.62
2026-03-01 22:34:30 view_order user=5127 order=10473 owner=1530 status=200 ip=203.0.113.62
2026-03-01 22:34:32 view_order user=5127 order=10474 owner=4102 status=200 ip=203.0.113.62
2026-03-01 22:34:34 view_order user=5127 order=10475 owner=2210 status=200 ip=203.0.113.62
2026-03-01 22:34:36 view_order user=5127 order=10476 owner=1866 status=200 ip=203.0.113.62
2026-03-01 22:34:38 view_order user=5127 order=10477 owner=3145 status=200 ip=203.0.113.62
2026-03-01 22:34:40 view_order user=5127 order=10478 owner=4021 status=200 ip=203.0.113.62
2026-03-01 22:34:42 view_order user=5127 order=10479 owner=2689 status=200 ip=203.0.113.62
2026-03-01 22:34:44 view_order user=5127 order=10480 owner=3920 status=200 ip=203.0.113.62
2026-03-01 22:34:46 view_order user=5127 order=10481 owner=1745 status=200 ip=203.0.113.62
2026-03-01 22:34:48 view_order user=5127 order=10482 owner=4458 status=200 ip=203.0.113.62
2026-03-01 22:34:50 view_order user=5127 order=10483 owner=- status=404 ip=203.0.113.62
2026-03-01 22:34:52 view_order user=5127 order=10484 owner=- status=404 ip=203.0.113.62
2026-03-01 22:34:54 view_order user=5127 order=10485 owner=- status=404 ip=203.0.113.62
2026-03-01 22:52:30 view_order user=1866 order=10476 owner=1866 status=200 ip=198.51.100.9
%% end

```python run
reads = []
for line in open("orders-api.log"):
    fields = dict(part.split("=") for part in line.split()[3:])
    if fields.get("user") == "5127" and fields.get("status") == "200":
        reads.append((line.split()[1], fields))

orders = {f["order"] for t, f in reads}
customers = {f["owner"] for t, f in reads}
print(len(orders), "orders from", len(customers), "customers")
print("from", reads[0][0], "to", reads[-1][0])
print("Chidi's account (1207) among them:", "1207" in customers)
```

`dict(part.split("=") for part in ...)` turns pieces such as `order=10463` into a dictionary, `{"order": "10463"}`, so each value can be looked up by name. `fields.get("user")` returns `None` instead of an error for lines without a user. One customer had two orders, so 20 orders means 19 people.

Saturday's figure comes from the ten-minute summaries in Module 12. Customers' requests are everything except the scanner's own:

%% file web-0307.csv
time,requests,sources,top_src,top_requests,ok,not_found,failed
07:30,412,58,198.51.100.140,14,405,7,0
07:40,446,61,198.51.100.31,15,438,8,0
07:50,489,64,198.51.100.152,17,480,9,0
08:00,531,69,198.51.100.9,16,521,10,0
08:10,13184,71,203.0.113.52,12600,402,6558,6224
08:20,17402,66,203.0.113.52,16800,214,7397,9791
08:30,17398,63,203.0.113.52,16800,199,7396,9803
08:40,17391,60,203.0.113.52,16800,187,7398,9806
08:50,17377,58,203.0.113.52,16800,176,7395,9806
09:00,17389,61,203.0.113.52,16800,181,7397,9811
09:10,17462,72,203.0.113.52,16800,240,7398,9824
09:20,17401,64,203.0.113.52,16800,198,7397,9806
09:30,14920,66,203.0.113.52,14280,236,6575,8109
09:40,702,84,198.51.100.140,19,690,12,0
09:50,688,86,198.51.100.31,18,677,11,0
10:00,655,81,198.51.100.9,17,645,10,0
%% end

```python run
import csv

rows = list(csv.DictReader(open("web-0307.csv")))
before = [r for r in rows if r["time"] < "08:10"]
attack = [r for r in rows if r["top_src"] == "203.0.113.52"]

def success(slots, minus_scanner=False):
    asked = sum(int(r["requests"]) - (int(r["top_requests"]) if minus_scanner else 0) for r in slots)
    return sum(int(r["ok"]) for r in slots) / asked

print(f"normal morning: {success(before):.0%} of requests worked")
print(f"during the flood: {success(attack, True):.0%} of customers' requests worked")
print(f"flood lasted {len(attack)} ten-minute periods, from {attack[0]['time']} to {attack[-1]['time']}")
```

`{:.0%}` prints a fraction as a whole percentage. On a normal morning 98% of requests worked; during the flood only 37% of customers' did, so about two in three failed for an hour and a half. "About two in three" is what goes to Tunde; the 37% and how it was worked out go in the appendix for anyone who wants to check.

## Write it plainly

Tunde should never need a dictionary to read his page. Keep sentences short, use everyday words, and describe impact in customers, money and time. A small script catches the worst habits:

```python run
import re

JARGON = {"ssh", "cron", "idor", "csrf", "suid", "xss", "c2", "exfiltration", "credentials", "persistence"}

def check(text):
    sentences = [s for s in re.split(r"(?<=[.!?])\s+", text.strip()) if s]
    words = re.findall(r"[A-Za-z0-9']+", text)
    found = sorted({w.lower() for w in words if w.lower() in JARGON})
    return len(words) / len(sentences), found

DRAFT = ("A threat actor leveraged phished SSH credentials for a deprecated account, achieved persistence "
         "via a world-writable cron script, established C2 on port 4444 and carried out exfiltration of 48 KB, "
         "and IDOR and CSRF weaknesses were also identified.")
PLAIN = ("On Thursday an outsider logged in to the shop's server with a former employee's password. "
         "A fake website had most likely tricked it out of a rider the day before. "
         "We saw them ten minutes later, and they were locked out fifteen minutes after that. "
         "Before that, they sent a small amount of data out, and we do not yet know what it was.")

for name, text in (("draft", DRAFT), ("plain", PLAIN)):
    average, jargon = check(text)
    print(f"{name}: {average:.0f} words a sentence, jargon: {jargon or 'none'}")
```

`re.split(r"(?<=[.!?])\s+", ...)` splits the text at the spaces that follow a full stop, question mark or exclamation mark, which is a rough but useful way to count sentences. Both versions are accurate; only one can be read by the person who has to act on it. Here is the whole page Tunde will read:

```
TUNDEMART SECURITY ASSESSMENT, 12 TO 16 MARCH 2026: SUMMARY
Confidential. For Tunde Bakare, Zainab Yusuf and Chidi Okafor only.

What happened
Four attacks hit TundeMart in twelve days.
- 1 March: a stranger used a flaw in the shop to read 20 orders belonging to
  19 customers. One was Chidi's own order, with his mobile number, which may
  be how the fake text of 11 March reached him.
- 4 March: a fake website used Zainab's signed-in phone to cut the price of a
  50 kg bag of rice from ₦78,000 to ₦7,800. Forty orders came in during the
  hour before it was put back.
- 7 March: a flood of junk requests made about two in three customers' visits
  fail for an hour and a half.
- 12 March: an outsider logged in to the shop's server with a former employee's
  password, most likely stolen the day before by a fake login page. We saw them
  ten minutes later, and they were locked out fifteen minutes after that.
The flood, the fake login page and the break-in are most likely the work of one
group that is attacking other Lagos shops, and the leak may be too. We found
nothing linking the price change to the others.

What it means for customers
The personal details of 19 customers were exposed on 1 March. On 12 March an
old copy of the customer database was open to anyone for almost an hour, and
some data left the server; we cannot yet say whether customers' details were in
either.

What has been done
The intruder is locked out, the server is being rebuilt, the exposed passwords
have been changed and, on legal advice, the Nigeria Data Protection Commission
and ngCERT, the national computer emergency response team, were told on
Saturday.

What we need from you
1. Approve the plan to fix the seven critical problems by Friday 20 March.
2. Approve letters to the 19 customers (Zainab has a draft).
3. Decide what to do about the riders' tablet and a forgotten old server.
4. Book the retest for Monday 23 March.
```

Every figure on that page can be traced back to the evidence, and every link between events carries its strength word from Lesson 2: *may be* for possible, *most likely* for likely. Bad news comes first, plainly, followed straight away by what has been done about it.

%% question q-report-exec | choice
Which sentence belongs on Tunde's page?
%% choice correct
For an hour and a half on Saturday, about two in three customers' visits failed.
%% choice
nginx returned 502 and 504 because its upstream workers were exhausted.
%% choice
The intrusion maps to ATT&CK techniques T1078 and T1053.003.
%% choice
The 203.0.113.0/24 range appears in four evidence files.
%% explain
Tunde decides with impact on customers, money and time. The other three are true and useful, but they belong in Chidi's findings or the appendix.
%% end

## Findings Chidi can act on

The findings section lists every cause from the register, worst first. Here are all seventeen, in the order you noted them during the fortnight, counted and sorted:

```python run
ORDER = ["Critical", "High", "Medium", "Low"]

FINDINGS = [
    ("F-17", "Low", "TLS 1.0 and 1.1 accepted; certificate expires 28 March"),
    ("F-15", "Medium", "Weak session cookies and missing security headers"),
    ("F-03", "Critical", "Database password downloadable from /.env"),
    ("F-14", "Medium", "Search page reflects input without encoding"),
    ("F-08", "High", "Price changes can be forged from another website"),
    ("F-06", "Critical", "Product API runs injected SQL"),
    ("F-16", "Medium", "Any website can read the product API with a customer's cookies"),
    ("F-05", "Critical", "Any signed-in customer can read any order"),
    ("F-09", "High", "Unknown pages are costly and there is no rate limit"),
    ("F-12", "High", "MySQL on web01 open to every network"),
    ("F-02", "Critical", "SSH accepted passwords, including root's, from anywhere"),
    ("F-10", "High", "logviewer lets any account act as root"),
    ("F-11", "High", "Security updates missing for OpenSSH, sudo, nginx and OpenSSL"),
    ("F-07", "Critical", "Copy of the customer database offered on port 8080"),
    ("F-04", "Critical", "World-writable script run by cron every five minutes"),
    ("F-01", "Critical", "A leaver's account was active and used to break in"),
    ("F-13", "High", "Outbound traffic unrestricted and alerts reached nobody"),
]

counts = {rating: 0 for rating in ORDER}
for fid, rating, title in FINDINGS:
    counts[rating] += 1
print(", ".join(f"{n} {rating}" for rating, n in counts.items()))

for fid, rating, title in sorted(FINDINGS, key=lambda f: (ORDER.index(f[1]), f[0])):
    print(f"{fid}  {rating:9} {title}")
```

`ORDER.index(f[1])` turns a rating into its position in `ORDER`, so sorting puts Critical first; the finding's id breaks ties. The ids were given out after sorting, so F-01 is the worst and the numbers alone tell a reader where to start. Each entry then follows the same pattern, so Chidi always knows where to look: the **rating** and why, **where** it is, the **evidence** he can check himself, the **fix**, and the **check** that proves the fix worked.

```python run
FINDING = {
    "id": "F-05",
    "title": "Any signed-in customer can read any order",
    "rating": "Critical: likelihood 3 (used on 1 March), impact 3 (customers' personal data)",
    "where": "https://shop.tundemart.internal/api/orders/N",
    "evidence": [
        "orders-api.log, 1 March 22:34:10 to 22:34:48: account 5127 read 20 orders owned by 19 other customers",
        "curl with test-a's session cookie returns test-b's order 10562",
    ],
    "fix": "Before returning an order, check that its owner is the signed-in customer; otherwise answer 404.",
    "check": "Repeat the curl as test-a for order 10562 and expect 404, as staging already does.",
}

print(FINDING["id"], FINDING["title"])
for heading in ("rating", "where", "evidence", "fix", "check"):
    value = FINDING[heading]
    if isinstance(value, list):
        print(f"  {heading}:")
        for item in value:
            print("   -", item)
    else:
        print(f"  {heading}: {value}")
```

`isinstance(value, list)` asks whether a value is a list, so the evidence prints one item per line. Evidence is a command and its output, recorded when you ran it, so Chidi can run the same command and compare. These are the commands behind F-03, F-17, F-12 and F-13, as the appendix records them from Thursday morning:

```shell sim label="Analyst workstation"
curl -sI https://shop.tundemart.internal/.env
openssl s_client -connect shop.tundemart.internal:443 -tls1_1 -cipher "DEFAULT:@SECLEVEL=0" -brief
```

```shell sim label="Web server" host="web01"
sudo ufw status verbose
```

Notice what F-03's evidence is: a `200` answer and a length of 88 bytes, from a request that asked only for the headers. That proves the password file is exposed without anyone copying the password. Rule 5 told you to stop at passwords, and the report keeps that promise.

%% question q-report-parts | multi
Which parts does every finding for Chidi need?
%% choice correct
Where the weakness is
%% choice correct
Evidence he can check for himself
%% choice correct
How to fix it
%% choice correct
How to check that the fix worked
%% choice
The name of the person who caused it
%% explain
A finding Chidi cannot reproduce, he cannot fix, and one without a check cannot be closed. Naming a person helps nobody fix anything; Module 14's post-incident review is blameless for the same reason.
%% end

## Keep secrets out of it

Reports get printed, forwarded and left on desks. Before the report leaves your machine, run every pasted excerpt through a redaction pass: session cookies, passwords and personal details come out, even the test accounts', by habit.

```python run
import re

EXCERPT = """Set-Cookie: session=4f2a9c1e7b; Path=/
curl -b "session=9d41c07be2" https://shop.tundemart.internal/api/orders/10562
{"order": 10562, "name": "Test Account B", "phone": "0800 555 0102"}"""

clean = re.sub(r"(session=)[0-9a-f]+", r"\1[removed]", EXCERPT)
clean = re.sub(r"\b(\d{4}) \d{3} \d{2}(\d{2})\b", r"\1 *** **\2", clean)
print(clean)
```

`re.sub(pattern, replacement, text)` replaces every match. The brackets in a pattern **capture** a piece of the match, and `\1` and `\2` in the replacement put those pieces back, so the label and the last two digits survive while the secret goes.

%% redteam A report is a map
To an attacker, a penetration test report is a list of the doors that are open and exactly how to walk through them. Until every critical finding is fixed, the report is the most dangerous document TundeMart owns. Number the copies, mark them confidential and give them only to the people named in the letter.
%% end

## Delivering it

Send the report encrypted (Module 6), as a file protected with a passphrase that you give each reader by phone, never in the same message. Email it only to the three people named on its cover. Keep the evidence copies and hashes in the agreed place, and record who has a copy.

At 15:00, open the meeting with Tunde's four decisions, not with the technical detail. Answer "who is to blame?" the way Module 14 taught: with the gaps in the system and the fixes for them, not with names. And make sure nothing in the room is a surprise: Zainab and Chidi saw the draft this morning, checked the facts about their own systems, and corrected two.

%% blueteam No surprises in the meeting
Send the draft to the people whose work it describes before the meeting. They will catch errors you could not, such as a server you thought was live but was retired, and a finding that is fair but unexpected lands far better in private than in front of the managing director. A report that its readers trust is one that gets acted on.
%% end

%% question q-report-send | choice
How should the finished report reach its readers?
%% choice correct
Encrypted, to the three people named on its cover, with the passphrase given by phone
%% choice
Posted in the staff group chat, so everyone learns from it
%% choice
Emailed to the whole company, so nobody is left out
%% choice
Uploaded to a public file-sharing site, so it opens on any phone
%% explain
Until the fixes are in, the report tells an attacker exactly how to get in. The staff group chat is where the phishing link spread on 11 March. Limit who gets it, encrypt it, and keep the passphrase on a different channel.
%% end

## Your turn

%% exercise ex-report-jargon | Spot the jargon
Write `jargon(text, glossary)`. Split `text` into words of letters and digits with `re.findall(r"[A-Za-z0-9]+", text)`, and return, in lower case, the words that are in `glossary` (which is all lower case), each once, in the order they first appear. Compare without regard to capitals, and only whole words count: `cronjob` is not `cron`.
%% starter
import re

def jargon(text, glossary):
    found = []
    for word in re.findall(r"[A-Za-z0-9]+", text):
        # Compare in lower case, and keep each word once
        pass
    return found
%% solution
import re

def jargon(text, glossary):
    found = []
    for word in re.findall(r"[A-Za-z0-9]+", text):
        word = word.lower()
        if word in glossary and word not in found:
            found.append(word)
    return found
%% tests
G = {"ssh", "cron", "idor", "csrf", "xss", "c2"}
expect(jargon("We found IDOR and CSRF, and SSH accepted passwords.", G), ["idor", "csrf", "ssh"], "in order of appearance")
expect(jargon("SSH, ssh and Ssh are one word.", G), ["ssh"], "once, in lower case")
expect(jargon("The cronjob ran.", G), [], "whole words only")
expect(jargon("Traffic to C2 on port 4444.", G), ["c2"], "letters and digits together")
expect(jargon("", G), [], "no text")
%% hint
Lower-case each word with `word.lower()` before checking `word in glossary`.
%% hint
A list keeps the order; check `word not in found` before appending, so each word appears once.
%% end

%% exercise ex-report-redact | Redact before sending
Write `redact(text)`, which returns `text` with three kinds of secret hidden:

- the value after `session=` (letters and digits) becomes `[removed]`
- after `password=` in any capitals, including keys such as `DB_PASSWORD=`, everything up to the next space or line end becomes `[removed]`
- a phone number written `dddd ddd dddd` keeps its first four and last two digits: `0800 *** **02`
%% starter
import re

def redact(text):
    text = re.sub(r"(session=)[A-Za-z0-9]+", r"\1[removed]", text)
    # Passwords next, then phone numbers
    return text
%% solution
import re

def redact(text):
    text = re.sub(r"(session=)[A-Za-z0-9]+", r"\1[removed]", text)
    text = re.sub(r"(password=)\S+", r"\1[removed]", text, flags=re.IGNORECASE)
    text = re.sub(r"\b(\d{4}) \d{3} \d{2}(\d{2})\b", r"\1 *** **\2", text)
    return text
%% tests
expect(redact("Set-Cookie: session=4f2a9c1e7b; Path=/"), "Set-Cookie: session=[removed]; Path=/", "a session cookie")
expect(redact("DB_PASSWORD=example-only!"), "DB_PASSWORD=[removed]", "a password setting")
expect(redact("login password=hunter2 ok"), "login password=[removed] ok", "lower case, in the middle of a line")
expect(redact('"phone": "0800 555 0102"'), '"phone": "0800 *** **02"', "a phone number")
expect(redact("order 10562 cost 6800"), "order 10562 cost 6800", "other numbers stay")
expect(redact("a\nDB_PASSWORD=x1\nsession=abc"), "a\nDB_PASSWORD=[removed]\nsession=[removed]", "several lines")
%% hint
`(password=)\S+` with `flags=re.IGNORECASE` also matches inside `DB_PASSWORD=...`, and `\1` puts back the key in its original capitals. `\S+` stops at a space or the end of the line.
%% hint
For phone numbers, capture the parts you keep, `(\d{4})` and `(\d{2})`, and put them back with `\1` and `\2`.
%% end

%% exercise ex-report-roadmap | What to fix first
Write `roadmap(findings)`. Each finding is a tuple `(id, rating, effort)`, where effort is `"hours"`, `"days"` or `"weeks"`. Return a dictionary with the keys `"this week"`, `"this month"` and `"this quarter"`, each a list of ids in the order given. Every Critical finding, and any High finding that takes only hours, goes in `"this week"`; other High findings go in `"this month"`; Medium and Low go in `"this quarter"`. All three keys are always present.
%% starter
def roadmap(findings):
    plan = {"this week": [], "this month": [], "this quarter": []}
    for fid, rating, effort in findings:
        pass
    return plan
%% solution
def roadmap(findings):
    plan = {"this week": [], "this month": [], "this quarter": []}
    for fid, rating, effort in findings:
        if rating == "Critical" or (rating == "High" and effort == "hours"):
            plan["this week"].append(fid)
        elif rating == "High":
            plan["this month"].append(fid)
        else:
            plan["this quarter"].append(fid)
    return plan
%% tests
F = [("F-01", "Critical", "hours"), ("F-08", "High", "days"), ("F-12", "High", "hours"),
     ("F-14", "Medium", "days"), ("F-06", "Critical", "weeks"), ("F-17", "Low", "hours")]
expect(roadmap(F), {"this week": ["F-01", "F-12", "F-06"], "this month": ["F-08"], "this quarter": ["F-14", "F-17"]}, "a mixed register")
expect(roadmap([("F-09", "High", "weeks")]), {"this week": [], "this month": ["F-09"], "this quarter": []}, "a slow High fix waits")
expect(roadmap([]), {"this week": [], "this month": [], "this quarter": []}, "nothing to fix")
%% hint
Test the week rule first: `rating == "Critical" or (rating == "High" and effort == "hours")`.
%% hint
Then `elif rating == "High"` for the month, and `else` for everything left.
%% end

## What you learned

- A report has two readers: a one-page **executive summary** for the decision-maker, and **findings** detailed enough for the engineer.
- Work every number out from the evidence with code you can run again, and put the method in an appendix.
- Write the summary in short sentences and everyday words, about customers, money and time, ending with the decisions needed.
- Each finding gives its rating, where it is, checkable evidence, the fix and the check. Quick, important fixes go first.
- Prove exposure without copying secrets, and **redact** cookies, passwords and personal details from every excerpt.
- Deliver the report encrypted to named readers, and make sure the meeting holds no surprises.
