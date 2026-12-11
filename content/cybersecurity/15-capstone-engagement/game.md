---
title: Final Audit
engine: judge
---
Welcome to **Final Audit**, where you write the tools that finish an engagement. You start by checking a target against the scope and the window and rating a weakness, then group addresses by network, redact secrets, build the findings table, sort the retest results, measure how strongly two incidents are linked and, last, write the close-out summary that decides whether the job is done. Your program is tested on several inputs, some of them hidden and full of tricks, so make it work in general and not only for the examples.

%% level l1 | Go or stop?
Read one line: a target address and a time `HH:MM`, separated by spaces. Print `GO` if the address is one of the four in scope (`10.10.0.21`, `10.10.0.22`, `10.10.0.31`, `10.10.0.41`) and the time is inside the window, from `09:00` up to but not including `17:00`. Otherwise print `STOP`. Ignore extra spaces.
%% config
mode: io
par: 3
%% in Amara's first scan
10.10.0.21 09:40
%% out
GO
%% in Zainab's phone
10.10.0.12 11:05
%% out
STOP
%% in hidden After the window
10.10.0.41 18:10
%% out
STOP
%% in hidden The till system is out of scope
10.10.0.50 10:00
%% out
STOP
%% in hidden 17:00 is already closed
10.10.0.22 17:00
%% out
STOP
%% in hidden The first minute
10.10.0.31 09:00
%% out
GO
%% in hidden Extra spaces
  10.10.0.22   16:59 
%% out
GO
%% in hidden Starts like an address in scope
10.10.0.210 10:00
%% out
STOP
%% in hidden The gateway
10.10.0.1 12:00
%% out
STOP
%% starter
IN_SCOPE = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}
target, clock = input().split()
# GO only if both the target and the time are allowed
%% solution
IN_SCOPE = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}
target, clock = input().split()
print("GO" if target in IN_SCOPE and "09:00" <= clock < "17:00" else "STOP")
%% hint
`input().split()` with no argument splits on any run of spaces and ignores spaces at the ends.
%% hint
Times written `HH:MM` compare correctly as text: `"09:00" <= clock < "17:00"`. Check the address with `in IN_SCOPE`, never with `startswith`, or `10.10.0.210` would pass.
%% end

%% level l2 | Rate it
Read one line: a likelihood and an impact, each from 1 to 3, and sometimes the word `exploited`, in any capitals. A weakness that has already been used has likelihood 3. Multiply the two and print the rating: `Critical` for 9, `High` for 6 or more, `Medium` for 3 or more, otherwise `Low`.
%% config
mode: io
par: 6
%% in Possible, serious
2 3
%% out
High
%% in Already used
1 3 exploited
%% out
Critical
%% in hidden Unlikely, minor
1 1
%% out
Low
%% in hidden Four is Medium
2 2
%% out
Medium
%% in hidden Exploited but minor
3 1 exploited
%% out
Medium
%% in hidden Capitals
1 2 EXPLOITED
%% out
High
%% in hidden Nine
3 3
%% out
Critical
%% in hidden Extra spaces
 2  1 
%% out
Low
%% in hidden Not exploited
1 3
%% out
Medium
%% starter
words = input().split()
likelihood, impact = int(words[0]), int(words[1])
# An exploited weakness has likelihood 3
%% solution
words = input().split()
likelihood, impact = int(words[0]), int(words[1])
if len(words) > 2 and words[2].lower() == "exploited":
    likelihood = 3
score = likelihood * impact
print("Critical" if score == 9 else "High" if score >= 6 else "Medium" if score >= 3 else "Low")
%% hint
`len(words) > 2` tells you whether there is a third word; compare it with `.lower()` so `EXPLOITED` counts too.
%% hint
Test the highest score first: 9 is Critical, then `score >= 6` is High, then `score >= 3` is Medium.
%% end

%% level l3 | Shared networks
Write `shared_networks(sightings)`. `sightings` maps a label to a list of IPv4 addresses. Return a dictionary from each `/24` network, written like `"203.0.113.0/24"`, that appears under **two or more different labels** to the list of those labels, sorted with `sorted()`. Leave out networks seen under only one label, however many addresses it has there. `SIGHTINGS` holds the fortnight's addresses.
%% config
mode: function
function: shared_networks
par: 8
%% prelude
SIGHTINGS = {
    "01 Mar leak": ["203.0.113.62"],
    "01 Mar customer": ["198.51.100.140"],
    "04 Mar price": ["10.10.0.12"],
    "07 Mar outage": ["203.0.113.52"],
    "12 Mar intrusion": ["203.0.113.45", "198.51.100.77", "198.51.100.23"],
}
%% call The fortnight
shared_networks(SIGHTINGS)
%% returns
{"203.0.113.0/24": ["01 Mar leak", "07 Mar outage", "12 Mar intrusion"], "198.51.100.0/24": ["01 Mar customer", "12 Mar intrusion"]}
%% call hidden Neighbouring networks are different
shared_networks({"a": ["10.10.0.5", "10.10.0.9"], "b": ["10.10.1.5"]})
%% returns
{}
%% call hidden One label, many addresses
shared_networks({"a": ["203.0.113.45", "203.0.113.46"]})
%% returns
{}
%% call hidden Nothing seen
shared_networks({})
%% returns
{}
%% call hidden Labels sorted
shared_networks({"zeta": ["192.0.2.30"], "alpha": ["192.0.2.31"], "mid": ["192.0.2.200"]})
%% returns
{"192.0.2.0/24": ["alpha", "mid", "zeta"]}
%% starter
import ipaddress

def shared_networks(sightings):
    seen = {}
    # For each address, record which labels its network appears under
    return seen
%% solution
import ipaddress

def shared_networks(sightings):
    seen = {}
    for label, addresses in sightings.items():
        for address in addresses:
            net = str(ipaddress.ip_network(address + "/24", strict=False))
            seen.setdefault(net, set()).add(label)
    return {net: sorted(labels) for net, labels in seen.items() if len(labels) > 1}
%% hint
`str(ipaddress.ip_network(address + "/24", strict=False))` gives the network as text. Without the module, `address.rsplit(".", 1)[0] + ".0/24"` does the same for IPv4.
%% hint
Collect the labels for each network in a **set**, so one label with several addresses counts once, then keep the networks whose set has more than one label.
%% end

%% level l4 | Redact
Write `redact(text)`. Hide four kinds of secret and return the result:

- after `session=`, the letters and digits become `[removed]`
- after `password=` in any capitals, also inside keys such as `DB_PASSWORD=`, everything up to the next space or line end becomes `[removed]`
- a phone number written `dddd ddd dddd` keeps its first four and last two digits: `0800 *** **01`
- an email address keeps the first character of the name and the whole domain: `c***@tundemart.example`

Everything else stays exactly as it was.
%% config
mode: function
function: redact
par: 6
%% call A cookie
redact("Set-Cookie: session=9d41c07be2; Path=/")
%% returns
"Set-Cookie: session=[removed]; Path=/"
%% call A test account's details
redact("test-a: session=9d41c07be2, phone 0800 555 0101, email test.a@tundemart.example")
%% returns
"test-a: session=[removed], phone 0800 *** **01, email t***@tundemart.example"
%% call hidden A password setting
redact("DB_PASSWORD=example-only!")
%% returns
"DB_PASSWORD=[removed]"
%% call hidden An email in a sentence
redact("write to chidi@tundemart.example today")
%% returns
"write to c***@tundemart.example today"
%% call hidden Dots in the name
redact("zainab.yusuf@tundemart.example")
%% returns
"z***@tundemart.example"
%% call hidden Other numbers stay
redact("order 10562 total 6800 at 09:15")
%% returns
"order 10562 total 6800 at 09:15"
%% call hidden The word alone is not a secret
redact("the password reset page")
%% returns
"the password reset page"
%% call hidden Several lines
redact("a\nPassword=x1 y\nsession=abc")
%% returns
"a\nPassword=[removed] y\nsession=[removed]"
%% starter
import re

def redact(text):
    text = re.sub(r"(session=)[A-Za-z0-9]+", r"\1[removed]", text)
    # Passwords, phone numbers, then email addresses
    return text
%% solution
import re

def redact(text):
    text = re.sub(r"(session=)[A-Za-z0-9]+", r"\1[removed]", text)
    text = re.sub(r"(password=)\S+", r"\1[removed]", text, flags=re.IGNORECASE)
    text = re.sub(r"\b(\d{4}) \d{3} \d{2}(\d{2})\b", r"\1 *** **\2", text)
    return re.sub(r"\b(\w)[\w.+-]*@([\w-]+(\.[\w-]+)+)", r"\1***@\2", text)
%% hint
Capture what you keep in brackets and put it back with `\1` and `\2`. For a password: `(password=)\S+` with `flags=re.IGNORECASE`.
%% hint
For an email, capture the first character `(\w)`, skip the rest of the name with `[\w.+-]*`, and capture the domain after the `@`, which must contain at least one dot.
%% end

%% level l5 | The findings table
Write `findings_table(findings)`. Each finding is `(title, rating)`, in the order you noted it; the rating may be in any capitals. Return a list of strings. The first counts every rating in `ORDER`, even when the count is 0, like `"2 Critical, 1 High, 1 Medium, 1 Low"`. Then one line per finding, worst first, with ties in their noted order, numbered from `F-01`: `"F-01 Critical: Any signed-in customer can read any order"`. Write ratings with a capital first letter only.
%% config
mode: function
function: findings_table
par: 5
%% prelude
ORDER = ["Critical", "High", "Medium", "Low"]
NOTES = [
    ("Search page reflects input", "Medium"),
    ("Any signed-in customer can read any order", "Critical"),
    ("TLS 1.0 and 1.1 accepted", "Low"),
    ("Price changes can be forged", "High"),
    ("Database password downloadable from /.env", "Critical"),
]
%% call Five notes
findings_table(NOTES)
%% returns
["2 Critical, 1 High, 1 Medium, 1 Low", "F-01 Critical: Any signed-in customer can read any order", "F-02 Critical: Database password downloadable from /.env", "F-03 High: Price changes can be forged", "F-04 Medium: Search page reflects input", "F-05 Low: TLS 1.0 and 1.1 accepted"]
%% call hidden Nothing found
findings_table([])
%% returns
["0 Critical, 0 High, 0 Medium, 0 Low"]
%% call hidden Any capitals
findings_table([("x", "critical"), ("y", "HIGH"), ("z", "low")])
%% returns
["1 Critical, 1 High, 0 Medium, 1 Low", "F-01 Critical: x", "F-02 High: y", "F-03 Low: z"]
%% call hidden Ties keep their order
findings_table([("b", "High"), ("a", "High"), ("c", "Critical")])
%% returns
["1 Critical, 2 High, 0 Medium, 0 Low", "F-01 Critical: c", "F-02 High: b", "F-03 High: a"]
%% call hidden Two-digit numbers
findings_table([(f"weakness {i}", "Medium") for i in range(1, 12)])[-2:]
%% returns
["F-10 Medium: weakness 10", "F-11 Medium: weakness 11"]
%% starter
def findings_table(findings):
    clean = [(title, rating.capitalize()) for title, rating in findings]
    # Count each rating, then sort worst first and number from F-01
    return []
%% solution
def findings_table(findings):
    clean = [(title, rating.capitalize()) for title, rating in findings]
    ranked = sorted(clean, key=lambda f: ORDER.index(f[1]))
    counts = ", ".join(f"{sum(r == rating for t, r in clean)} {rating}" for rating in ORDER)
    return [counts] + [f"F-{n:02} {rating}: {title}" for n, (title, rating) in enumerate(ranked, 1)]
%% hint
`sorted(clean, key=lambda f: ORDER.index(f[1]))` puts Critical first, and Python's sort keeps ties in their original order.
%% hint
`enumerate(ranked, 1)` numbers from 1, and `f"F-{n:02}"` pads to two digits. `sum(r == rating for t, r in clean)` counts one rating, because `True` counts as 1.
%% end

%% level l6 | Retest results
Write `retest_report(before, after)`. Each dictionary maps a check's name to `True` if it passed, on the first test and on the retest. Return a dictionary with the keys `"fixed"`, `"still open"`, `"broken by the change"`, `"still works"` and `"not run"`, each a list of check names sorted with `sorted()`. A check in `before` that is missing from `after` was not run on the retest. All five keys are always present. `STATUS` maps `(before, after)` pairs to the first four answers.
%% config
mode: function
function: retest_report
par: 8
%% prelude
STATUS = {(False, True): "fixed", (False, False): "still open",
          (True, False): "broken by the change", (True, True): "still works"}
BEFORE = {"SSH refuses passwords and root": False, "/.env not served": False,
          "orders shown only to their owner": False, "search page encodes input": False,
          "order texts reach customers": True, "home page loads": True}
AFTER = {"SSH refuses passwords and root": True, "/.env not served": True,
         "orders shown only to their owner": True, "search page encodes input": False,
         "order texts reach customers": False, "home page loads": True}
%% call Monday 23 March
retest_report(BEFORE, AFTER)
%% returns
{"fixed": ["/.env not served", "SSH refuses passwords and root", "orders shown only to their owner"], "still open": ["search page encodes input"], "broken by the change": ["order texts reach customers"], "still works": ["home page loads"], "not run": []}
%% call hidden Two checks skipped
retest_report(BEFORE, {k: v for k, v in AFTER.items() if k not in ("home page loads", "/.env not served")})
%% returns
{"fixed": ["SSH refuses passwords and root", "orders shown only to their owner"], "still open": ["search page encodes input"], "broken by the change": ["order texts reach customers"], "still works": [], "not run": ["/.env not served", "home page loads"]}
%% call hidden Nothing to check
retest_report({}, {})
%% returns
{"fixed": [], "still open": [], "broken by the change": [], "still works": [], "not run": []}
%% call hidden Sorted, whatever the order given
retest_report({"b": False, "a": False, "c": False}, {"c": True, "a": True, "b": True})
%% returns
{"fixed": ["a", "b", "c"], "still open": [], "broken by the change": [], "still works": [], "not run": []}
%% starter
def retest_report(before, after):
    report = {key: [] for key in ("fixed", "still open", "broken by the change", "still works", "not run")}
    # Go through the checks in sorted order
    return report
%% solution
def retest_report(before, after):
    report = {key: [] for key in ("fixed", "still open", "broken by the change", "still works", "not run")}
    for check in sorted(before):
        if check not in after:
            report["not run"].append(check)
        else:
            report[STATUS[(before[check], after[check])]].append(check)
    return report
%% hint
`sorted(before)` gives the check names in order, so every list comes out sorted without sorting it again.
%% hint
`STATUS[(before[check], after[check])]` is the name of the list to append to, once you know the check was run.
%% end

%% level l7 | How strong is the link?
Write `link_strength(links, a, b)`. Each link is `(incident, incident, strength)` and works in both directions; strengths, strongest first, are in `LEVELS`. A chain of links is only as strong as its weakest link. Return the strongest level at which `a` and `b` are connected by any chain, or `"none"` if no chain joins them. A chain can beat a direct link: two likely links make a likely connection even when the direct link is only possible.
%% config
mode: function
function: link_strength
par: 14
%% prelude
LEVELS = ["confirmed", "likely", "possible"]
LINKS = [
    ("01 Mar leak", "11 Mar phishing", "possible"),
    ("11 Mar phishing", "12 Mar intrusion", "likely"),
    ("07 Mar outage", "12 Mar intrusion", "likely"),
    ("01 Mar leak", "12 Mar intrusion", "possible"),
    ("11 Mar phishing", "07 Mar outage", "possible"),
]
%% call The phishing and the intrusion
link_strength(LINKS, "11 Mar phishing", "12 Mar intrusion")
%% returns
"likely"
%% call The price change
link_strength(LINKS, "04 Mar price", "12 Mar intrusion")
%% returns
"none"
%% call hidden A chain beats the direct link
link_strength(LINKS, "07 Mar outage", "11 Mar phishing")
%% returns
"likely"
%% call hidden Only through a possible link
link_strength(LINKS, "01 Mar leak", "07 Mar outage")
%% returns
"possible"
%% call hidden The other direction
link_strength(LINKS, "12 Mar intrusion", "07 Mar outage")
%% returns
"likely"
%% call hidden A confirmed chain
link_strength([("a", "b", "confirmed"), ("b", "c", "confirmed")], "a", "c")
%% returns
"confirmed"
%% call hidden No links at all
link_strength([], "a", "b")
%% returns
"none"
%% call hidden Loops do not hang
link_strength([("a", "b", "likely"), ("b", "a", "possible"), ("b", "c", "possible")], "a", "c")
%% returns
"possible"
%% call hidden A long way round
link_strength([("a", "b", "likely"), ("b", "c", "likely"), ("c", "d", "confirmed"), ("a", "d", "possible")], "d", "a")
%% returns
"likely"
%% starter
def link_strength(links, a, b):
    for i, level in enumerate(LEVELS):
        # Using only links at least this strong, can you get from a to b?
        pass
    return "none"
%% solution
def link_strength(links, a, b):
    for i, level in enumerate(LEVELS):
        seen, waiting = {a}, [a]
        while waiting:
            here = waiting.pop()
            for x, y, strength in links:
                if LEVELS.index(strength) <= i and here in (x, y):
                    other = y if here == x else x
                    if other not in seen:
                        seen.add(other)
                        waiting.append(other)
        if b in seen:
            return level
    return "none"
%% hint
Try the levels strongest first. For each, walk from `a` as in Lesson 2: keep a `seen` set and a `waiting` list, and follow only links whose `LEVELS.index(strength)` is no bigger than the level's.
%% hint
A link `(x, y, strength)` leads from `here` to the other end: `y if here == x else x`. The first level at which `b` ends up in `seen` is the answer.
%% end

%% level l8 | Ready to close?
Write `close_out_summary(findings, retest, accepted, regressions, today)`. `findings` is a list of `(id, rating)`, `retest` maps every id to `True` if it is fixed, `accepted` maps ids to the last day (`YYYY-MM-DD`) their written acceptance is valid, `regressions` lists checks broken by the changes, and `today` is a `YYYY-MM-DD` date. Return these lines:

1. `"Fixed N of M"`
2. for each finding that is not fixed, worst rating first and then by id: `"F-14 Medium: accepted until 2026-04-30"` if its acceptance is still valid today, `"F-14 Medium: acceptance expired 2026-04-30"` if it has run out, or `"F-09 High: open, no acceptance"`
3. `"Regression: NAME"` for each regression, in the order given
4. `"Ready to close"` if nothing blocks closing, otherwise `"Not ready: N to resolve"`, where N counts every expired or missing acceptance and every regression

An acceptance is valid up to and including its last day.
%% config
mode: function
function: close_out_summary
par: 14
%% prelude
ORDER = ["Critical", "High", "Medium", "Low"]
FINDINGS = [("F-01", "Critical"), ("F-05", "Critical"), ("F-09", "High"),
            ("F-14", "Medium"), ("F-17", "Low"), ("F-02", "Critical")]
RETEST = {"F-01": True, "F-02": True, "F-05": True, "F-09": False, "F-14": False, "F-17": True}
ACCEPTED = {"F-14": "2026-04-30"}
%% call Monday morning
close_out_summary(FINDINGS, RETEST, ACCEPTED, ["order texts reach customers"], "2026-03-23")
%% returns
["Fixed 4 of 6", "F-09 High: open, no acceptance", "F-14 Medium: accepted until 2026-04-30", "Regression: order texts reach customers", "Not ready: 2 to resolve"]
%% call Monday afternoon
close_out_summary(FINDINGS, RETEST | {"F-09": True}, ACCEPTED, [], "2026-03-23")
%% returns
["Fixed 5 of 6", "F-14 Medium: accepted until 2026-04-30", "Ready to close"]
%% call hidden The acceptance has run out
close_out_summary(FINDINGS, RETEST | {"F-09": True}, ACCEPTED, [], "2026-05-04")
%% returns
["Fixed 5 of 6", "F-14 Medium: acceptance expired 2026-04-30", "Not ready: 1 to resolve"]
%% call hidden The last valid day
close_out_summary(FINDINGS, RETEST | {"F-09": True}, ACCEPTED, [], "2026-04-30")
%% returns
["Fixed 5 of 6", "F-14 Medium: accepted until 2026-04-30", "Ready to close"]
%% call hidden Worst first, then by id
close_out_summary([("F-12", "High"), ("F-17", "Low"), ("F-08", "High"), ("F-03", "Critical")], {"F-12": False, "F-17": False, "F-08": False, "F-03": False}, {}, [], "2026-03-23")
%% returns
["Fixed 0 of 4", "F-03 Critical: open, no acceptance", "F-08 High: open, no acceptance", "F-12 High: open, no acceptance", "F-17 Low: open, no acceptance", "Not ready: 4 to resolve"]
%% call hidden Nothing found
close_out_summary([], {}, {}, [], "2026-03-23")
%% returns
["Fixed 0 of 0", "Ready to close"]
%% call hidden Only regressions
close_out_summary([("F-01", "Critical")], {"F-01": True}, {}, ["a", "b"], "2026-03-23")
%% returns
["Fixed 1 of 1", "Regression: a", "Regression: b", "Not ready: 2 to resolve"]
%% call hidden A fixed finding is not listed, even with a valid acceptance
close_out_summary([("F-14", "Medium")], {"F-14": True}, {"F-14": "2026-04-30"}, [], "2026-04-01")
%% returns
["Fixed 1 of 1", "Ready to close"]
%% call hidden A fixed finding is not listed after its acceptance runs out
close_out_summary([("F-14", "Medium")], {"F-14": True}, {"F-14": "2026-04-30"}, [], "2026-06-01")
%% returns
["Fixed 1 of 1", "Ready to close"]
%% call hidden A new finding, numbered last but rated worst
close_out_summary([("F-02", "Low"), ("F-18", "Critical")], {"F-02": False, "F-18": False}, {}, [], "2026-03-23")
%% returns
["Fixed 0 of 2", "F-18 Critical: open, no acceptance", "F-02 Low: open, no acceptance", "Not ready: 2 to resolve"]
%% call hidden One expired, one valid
close_out_summary([("F-10", "High"), ("F-09", "High")], {"F-10": False, "F-09": False}, {"F-10": "2026-03-31", "F-09": "2026-03-01"}, [], "2026-03-23")
%% returns
["Fixed 0 of 2", "F-09 High: acceptance expired 2026-03-01", "F-10 High: accepted until 2026-03-31", "Not ready: 1 to resolve"]
%% starter
def close_out_summary(findings, retest, accepted, regressions, today):
    lines = [f"Fixed {sum(1 for fid, r in findings if retest[fid])} of {len(findings)}"]
    blockers = len(regressions)
    # Every finding that is not fixed, worst first, then the regressions and the verdict
    return lines
%% solution
def close_out_summary(findings, retest, accepted, regressions, today):
    lines = [f"Fixed {sum(1 for fid, r in findings if retest[fid])} of {len(findings)}"]
    blockers = len(regressions)
    for fid, rating in sorted(findings, key=lambda f: (ORDER.index(f[1]), f[0])):
        if retest[fid]:
            continue
        if fid in accepted and today <= accepted[fid]:
            lines.append(f"{fid} {rating}: accepted until {accepted[fid]}")
        else:
            blockers += 1
            note = f"acceptance expired {accepted[fid]}" if fid in accepted else "open, no acceptance"
            lines.append(f"{fid} {rating}: {note}")
    lines += [f"Regression: {name}" for name in regressions]
    return lines + ["Ready to close" if blockers == 0 else f"Not ready: {blockers} to resolve"]
%% hint
Sort with `key=lambda f: (ORDER.index(f[1]), f[0])`: the rating's position first, then the id. Skip fixed findings with `continue`.
%% hint
Dates written `YYYY-MM-DD` compare correctly as text, so `today <= accepted[fid]` means the acceptance is still valid. Count a blocker for every other open finding and for every regression.
%% end
