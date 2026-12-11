---
title: "One Story or Five? Connecting the Fortnight"
---
Tunde's second question comes on Friday afternoon: "Was it all the same people?" It is a fair question. In twelve days TundeMart lost customers' privacy, the price of its rice, a morning's sales and, on Thursday, control of its web server. It is tempting to draw one villain behind all of it. A good analyst resists that temptation and lets the evidence decide how far the story goes.

This lesson connects what each module found, one layer at a time: the order API (Module 11), the admin pages (Module 10), the web server's traffic (Module 12), DNS and the phishing text (Modules 3 and 11) and the server itself (Modules 13 and 14). Then it weighs every link and writes down what nobody can know.

## Five incidents on one line

Start by putting every key event on a single timeline, with the record it came from:

```python run
from datetime import datetime

EVENTS = [
    ("2026-03-12 09:05:44", "emeka logs in to web01 from 198.51.100.77", "auth.log"),
    ("2026-03-01 22:34:10", "account 5127 starts reading other people's orders", "orders-api.log"),
    ("2026-03-07 08:12:30", "203.0.113.52 floods the shop with requests", "access-0307.log"),
    ("2026-03-04 14:21:07", "a forged request sets rice to ₦7,800", "admin-2026-03-04.log"),
    ("2026-03-09", "tundemart-staff-login.example is registered", "whois"),
    ("2026-03-11 15:14", "Chidi forwards the phishing text to the staff group", "Chidi"),
    ("2026-03-11 15:20:52", "the dispatch tablet looks up the fake page", "dns.log"),
    ("2026-03-12 09:03:12", "203.0.113.45 downloads /.env", "access.log"),
    ("2026-03-12 09:12:30", "web01 sends 48,210 bytes to 198.51.100.23", "flows.csv"),
]

for stamp, what, source in sorted(EVENTS):
    when = datetime.fromisoformat(stamp)
    shown = when.strftime("%a %d %b") if len(stamp) == 10 else when.strftime("%a %d %b %H:%M")
    print(f"{shown:16} {what:52} [{source}]")
```

ISO dates sort correctly as text, so `sorted(EVENTS)` puts the fortnight in order. A date with no time (the domain's registration, from `whois`) is printed without one, so the timeline never claims more precision than its source. Read in order, it looks like a campaign. Looking like one is not the same as being one.

## Shared addresses

Indicators are what link incidents: addresses, domains, file hashes, tools. Count how often one network range appears across the evidence:

```shell sim label="Analyst workstation"
grep -c 203.0.113 evidence/orders-api.log evidence/access-0307.log evidence/auth.log evidence/dns.log evidence/intel-bulletin.txt
```

The same range turns up on 1 March, 7 March, 11 March and 12 March. Python's `ipaddress` module groups addresses by network properly:

```python run
import ipaddress

SEEN = {
    "203.0.113.62": "1 Mar: account 5127 read 20 orders",
    "198.51.100.140": "1 Mar: a customer opening her own order",
    "203.0.113.52": "7 Mar: the scanner that took the shop down",
    "203.0.113.80": "11 Mar: the fake login page",
    "203.0.113.45": "12 Mar: password guessing, /.env download",
    "203.0.113.46": "12 Mar: password guessing",
    "198.51.100.77": "12 Mar: logged in as emeka",
    "198.51.100.23": "12 Mar: the malware server",
}

networks = {}
for address, what in SEEN.items():
    network = ipaddress.ip_network(f"{address}/24", strict=False)
    networks.setdefault(str(network), []).append(f"{address:15} {what}")

for network, rows in networks.items():
    print(network)
    for row in rows:
        print("   ", row)
```

`ip_network(".../24", strict=False)` gives the `/24` network an address belongs to (Module 3), by setting the last number to 0. Look at the second group: Mrs Adebayo, opening her own order, shares a network with Thursday's intruder and the malware server. A network range belongs to a provider, such as a mobile operator or a hosting company, with thousands of unrelated customers. A shared range is a clue worth checking, never proof on its own.

%% question q-link-net | predict
What does this print?

```python
import ipaddress
net = ipaddress.ip_network("198.51.100.77/24", strict=False)
print(net, ipaddress.ip_address("198.51.100.140") in net)
```
%% answer
198.51.100.0/24 True
%% explain
`strict=False` turns the address into its network by zeroing the last number. `198.51.100.140` is inside that network, so `in` gives `True`, even though the customer and the intruder have nothing to do with each other.
%% end

## Rate every link

Every connection between two incidents goes in the report with a strength word, and the words mean the same thing every time:

- **confirmed**: one record shows it directly.
- **likely**: several independent clues agree, and nothing contradicts them.
- **possible**: one weak clue, such as a shared network range.

```python run
LINKS = [
    ("01 Mar leak", "11 Mar phishing", "possible",
     "the text went to Chidi's mobile; his number was in order 10467, read by 5127, but others know it too"),
    ("11 Mar phishing", "12 Mar intrusion", "likely",
     "Musa typed Emeka's password twice; on Thursday it was tried twice, a failure then a success"),
    ("07 Mar outage", "12 Mar intrusion", "likely",
     "the bulletin names .52 with Thursday's .45 and .46; .52 and .45 both went for /.env"),
    ("01 Mar leak", "12 Mar intrusion", "possible",
     "203.0.113.62 is in the same network as Thursday's attackers, but not in the bulletin"),
    ("11 Mar phishing", "07 Mar outage", "possible",
     "the fake page, 203.0.113.80, is in that network too"),
]

for first, second, strength, why in LINKS:
    print(f"{strength:9} {first} <-> {second}")
    print(f"{'':9} {why}")
print("no link found for: 04 Mar price")
```

Check two of those clues yourself: Chidi's own order among the ones account 5127 read, and the fake page's address.

```shell sim label="Analyst workstation"
grep 1207 evidence/orders-api.log
dig +short tundemart-staff-login.example
```

Now follow the links. Starting from Thursday, which incidents join the story if you accept only links of a certain strength?

```python run
LEVEL = {"possible": 1, "likely": 2, "confirmed": 3}

LINKS = [
    ("01 Mar leak", "11 Mar phishing", "possible"),
    ("11 Mar phishing", "12 Mar intrusion", "likely"),
    ("07 Mar outage", "12 Mar intrusion", "likely"),
    ("01 Mar leak", "12 Mar intrusion", "possible"),
    ("11 Mar phishing", "07 Mar outage", "possible"),
]

def connected(start, minimum):
    found, waiting = {start}, [start]
    while waiting:
        here = waiting.pop()
        for first, second, strength in LINKS:
            if LEVEL[strength] >= LEVEL[minimum] and here in (first, second):
                other = second if here == first else first
                if other not in found:
                    found.add(other)
                    waiting.append(other)
    return sorted(found)

print("likely or better:  ", connected("12 Mar intrusion", "likely"))
print("possible or better:", connected("12 Mar intrusion", "possible"))
print("confirmed only:    ", connected("12 Mar intrusion", "confirmed"))
print("the price change:  ", connected("04 Mar price", "possible"))
```

`waiting` holds incidents still to visit; each visit adds any new neighbour joined by a strong enough link, until nothing new turns up. The answer to Tunde depends on the threshold, and the report says so: Thursday, the phishing and Saturday's outage are **likely** one campaign; the leak of 1 March **possibly** belongs to it; no link between incidents is **confirmed**; and the forged price stands alone.

%% question q-link-range | choice
Account 5127 came from `203.0.113.62`, and Thursday's password guessing from `203.0.113.45`. What does the shared network prove on its own?
%% choice correct
Nothing: a network range belongs to a provider with many unrelated users, so it is a lead to check
%% choice
That the same person did both
%% choice
That the intel bulletin missed an address
%% choice
That account 5127 belonged to Emeka
%% explain
A customer and the intruder share `198.51.100.0/24` too. A range can make a link **possible**; it takes more independent clues, such as the same tools or the same targets, to make it **likely**.
%% end

## Who logged in as emeka?

The account name says Emeka, and the obvious story writes itself: a bitter former employee. Analysts guard against the obvious story with a method called **analysis of competing hypotheses**, from Richards Heuer's 1999 book *Psychology of Intelligence Analysis*, written for CIA analysts. List every reasonable explanation, mark each piece of evidence against each one, and pay most attention to what **contradicts** an explanation, because evidence that fits everything decides nothing.

```python run
HYPOTHESES = ["Emeka himself", "a rider with the taped password", "the phishing group"]

# C = consistent, I = inconsistent, N = says nothing either way
EVIDENCE = {
    "malware came from the bulletin's server, used against other shops": ["I", "I", "C"],
    "the password was typed into the group's fake page the day before":  ["N", "N", "C"],
    "the login used SSH from outside; riders use the shop's website":     ["C", "I", "C"],
    "a failure, then a success 4 seconds later, like Musa's two tries":   ["N", "N", "C"],
}

for i, hypothesis in enumerate(HYPOTHESES):
    against = [clue for clue, marks in EVIDENCE.items() if marks[i] == "I"]
    print(f"{hypothesis:32} inconsistent with {len(against)}")
    for clue in against:
        print("    -", clue)
```

`enumerate()` numbers the hypotheses, so `marks[i]` is the mark for hypothesis number `i`. The phishing group fits every clue; Emeka is contradicted once and the riders twice. The marks are judgements, and one contradiction does not clear Emeka completely. But nothing points to him except his account's name, and the riders' use of that name is exactly why it means so little:

```shell sim label="Analyst workstation"
grep "user=9 " evidence/orders-api.log
whois tundemart-staff-login.example
```

%% redteam Borrowed names
Attackers love an account that belongs to someone else, because the logs then blame the wrong person. Every order the riders opened was logged as Emeka's, and so was Thursday's intrusion. Rented servers, hijacked machines and deliberately planted clues serve the same purpose. Treat a name in a log as the account that acted, not the person.
%% end

## What the evidence cannot tell you

A professional report is as clear about what is unknown as about what is known. List every open question with who could answer it, and what to do if nobody can:

```python run
OPEN = [
    ("Was db-dump-old.sql downloaded from port 8080?", None,
     "treat the copy as exposed"),
    ("What was in the 48,210 bytes sent to 198.51.100.23?", "Chidi",
     "compare the database with the backup; ask LRSN what x.sh does"),
    ("Did 203.0.113.62 belong to the same group?", "LRSN",
     "share the address and ask whether other members saw it"),
    ("Who built the rice-prices-ng.example page?", None,
     "close the ways in instead (CSRF tokens, staff accounts)"),
]

answerable = [q for q in OPEN if q[1]]
print(f"{len(answerable)} of {len(OPEN)} questions can still be answered")
for question, who, next_step in OPEN:
    print("-", question)
    print("   ", f"{who}: {next_step}" if who else f"cannot be answered; {next_step}")
```

`q[1]` is the second item of each question, the person who can answer it; `None` counts as false, so `if q[1]` keeps only the answerable ones. The forged price is the hardest. Module 10 noted that whoever built the page knew the address of the price form and the name of its field. Anyone who has used a staff account could know that, including anyone who picked up the tablet in the open bay. That is a finding about access, which can be fixed, rather than an accusation, which cannot be proved.

%% blueteam Share indicators, not accusations
Send the Lagos Retail Security Network the addresses, domains and hashes, defanged, and ask what other members saw: their answers can turn a **possible** link into a **likely** one. Naming a person is a job for the police, with powers you do not have. Your report names ways in, which TundeMart can close.
%% end

## Writing it down

The strength words go straight into the report. "Consistent with" means the evidence fits, not that it proves. "We found no evidence" is honest about the search; "it did not happen" claims more than any log can show.

%% question q-link-words | multi
Which sentences are fit to go in the report?
%% choice correct
The 12 March login used a password that had been typed into a fake page the day before.
%% choice correct
We found no evidence linking the 4 March price change to the other incidents.
%% choice correct
The 7 March scanner is likely part of the campaign described in bulletin LRSN-2026-014.
%% choice
Emeka Eze broke into the shop's server.
%% choice
One hacker carried out all five incidents.
%% explain
The first three each say exactly what the evidence supports, with the right strength. The last two claim far more: the account name does not identify a person, and no evidence ties the price change to the rest.
%% end

## Your turn

%% exercise ex-link-network | Group addresses by network
Write `by_network(addresses)`. Return a dictionary from each `/24` network, written like `"203.0.113.0/24"`, to the list of its addresses, sorted from the lowest address to the highest. Sort by number, not as text: `198.51.100.23` comes before `198.51.100.140`. An address that appears twice is listed once.
%% starter
import ipaddress

def by_network(addresses):
    groups = {}
    for address in addresses:
        network = str(ipaddress.ip_network(f"{address}/24", strict=False))
        # Add the address to its network's list
    return groups
%% solution
import ipaddress

def by_network(addresses):
    groups = {}
    for address in set(addresses):
        network = str(ipaddress.ip_network(f"{address}/24", strict=False))
        groups.setdefault(network, []).append(address)
    return {net: sorted(found, key=ipaddress.ip_address) for net, found in groups.items()}
%% tests
SEEN = ["203.0.113.62", "198.51.100.140", "203.0.113.52", "203.0.113.80", "203.0.113.45",
        "203.0.113.46", "198.51.100.77", "198.51.100.23"]
result = by_network(SEEN)
expect(result["203.0.113.0/24"], ["203.0.113.45", "203.0.113.46", "203.0.113.52", "203.0.113.62", "203.0.113.80"], "the campaign's network")
expect(result["198.51.100.0/24"], ["198.51.100.23", "198.51.100.77", "198.51.100.140"], "sorted by number, not as text")
expect(len(result), 2, "two networks")
expect(by_network(["10.10.0.5", "10.10.0.5"]), {"10.10.0.0/24": ["10.10.0.5"]}, "a repeat is listed once")
expect(by_network([]), {}, "no addresses")
%% hint
`sorted(found, key=ipaddress.ip_address)` sorts addresses by their value as numbers instead of as text.
%% hint
Loop over `set(addresses)` to drop repeats, and use `groups.setdefault(network, []).append(address)` to build the lists.
%% end

%% exercise ex-link-connected | Follow the links
Write `connected(links, start, minimum)`. Each link is a tuple `(first, second, strength)` and works in both directions. Strengths, from weakest to strongest, are `"possible"`, `"likely"` and `"confirmed"`. Return a sorted list of every incident you can reach from `start` using only links at least as strong as `minimum`, including `start` itself.
%% starter
LEVEL = {"possible": 1, "likely": 2, "confirmed": 3}

def connected(links, start, minimum):
    found, waiting = {start}, [start]
    while waiting:
        here = waiting.pop()
        # Look at every link that touches here and is strong enough
    return sorted(found)
%% solution
LEVEL = {"possible": 1, "likely": 2, "confirmed": 3}

def connected(links, start, minimum):
    found, waiting = {start}, [start]
    while waiting:
        here = waiting.pop()
        for first, second, strength in links:
            if LEVEL[strength] < LEVEL[minimum] or here not in (first, second):
                continue
            other = second if here == first else first
            if other not in found:
                found.add(other)
                waiting.append(other)
    return sorted(found)
%% tests
LINKS = [("01 Mar leak", "11 Mar phishing", "possible"), ("11 Mar phishing", "12 Mar intrusion", "likely"),
         ("07 Mar outage", "12 Mar intrusion", "likely"), ("01 Mar leak", "12 Mar intrusion", "possible"),
         ("11 Mar phishing", "07 Mar outage", "possible")]
expect(connected(LINKS, "12 Mar intrusion", "likely"), ["07 Mar outage", "11 Mar phishing", "12 Mar intrusion"], "likely or better")
expect(connected(LINKS, "01 Mar leak", "possible"),
       ["01 Mar leak", "07 Mar outage", "11 Mar phishing", "12 Mar intrusion"], "from Monday, possible or better")
expect(connected(LINKS, "01 Mar leak", "likely"), ["01 Mar leak"], "Monday on its own")
expect(connected(LINKS, "04 Mar price", "possible"), ["04 Mar price"], "no links at all")
expect(connected([("a", "b", "confirmed"), ("b", "c", "confirmed")], "c", "confirmed"), ["a", "b", "c"], "a chain followed backwards")
%% hint
Skip a link with `continue` when it is too weak (`LEVEL[strength] < LEVEL[minimum]`) or does not touch `here`.
%% hint
The other end is `second if here == first else first`. Add it to `found` and `waiting` only if it is new; otherwise the loop never ends.
%% end

%% exercise ex-link-ach | The least contradicted explanation
Write `best_fit(hypotheses, evidence)`. `evidence` maps each clue to a list of marks, one per hypothesis in the same order: `"C"` consistent, `"I"` inconsistent, `"N"` neutral. Return a list of the hypotheses with the fewest `"I"` marks, in their original order (more than one if they tie).
%% starter
def best_fit(hypotheses, evidence):
    against = [0] * len(hypotheses)
    # Count the I marks for each hypothesis
    return []
%% solution
def best_fit(hypotheses, evidence):
    against = [0] * len(hypotheses)
    for marks in evidence.values():
        for i, mark in enumerate(marks):
            if mark == "I":
                against[i] += 1
    fewest = min(against)
    return [h for h, count in zip(hypotheses, against) if count == fewest]
%% tests
H = ["Emeka himself", "a rider with the taped password", "the phishing group"]
E = {"malware from the bulletin's server": ["I", "I", "C"], "password typed into the fake page": ["N", "N", "C"],
     "SSH from outside the office": ["C", "I", "C"], "a failure then a success, like Musa's tries": ["N", "N", "C"]}
expect(best_fit(H, E), ["the phishing group"], "Thursday's login")
expect(best_fit(["x", "y"], {"clue": ["I", "I"]}), ["x", "y"], "a tie keeps both, in order")
expect(best_fit(["x", "y"], {"clue": ["C", "C"], "another": ["I", "N"]}), ["y"], "consistent marks do not count")
expect(best_fit(["only"], {}), ["only"], "no evidence yet")
%% hint
`[0] * len(hypotheses)` starts one counter per hypothesis. For each list of marks, add 1 to `against[i]` wherever `marks[i] == "I"`.
%% hint
`min(against)` is the smallest count. Keep every hypothesis whose count equals it, walking `zip(hypotheses, against)`.
%% end

## What you learned

- Put every incident on one timeline, with the record each event came from and no more precision than the record gives.
- Link incidents through **indicators** (addresses, domains, hashes, tools), and remember that a shared network range is a lead, not proof.
- Rate each link **confirmed**, **likely** or **possible**, and let the threshold decide how far the story goes.
- Test explanations against each other with **analysis of competing hypotheses**: the evidence that contradicts an explanation matters most.
- A name in a log identifies an account, not a person. Report ways in, share indicators, and leave accusations to the police.
- List what cannot be known, and what to do about it anyway.
