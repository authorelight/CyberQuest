---
title: "Broken Access Control: Whose Order Is It?"
---
Back to Tunde's terrible week. On Monday 2 March a customer, Mrs Funke Adebayo, called the shop, upset. A text from an unknown number said her order 10471, Ofada rice and palm oil for delivery in Surulere, was "held at the depot" and would be released when she paid ₦1,500. She knew TundeMart never charges for delivery like that, so she did not pay. What frightened her was that a stranger knew exactly what she had ordered and where she lives.

That morning Zainab asked Chidi to export every request for an order page from the night before. He put the file in the evidence folder at 11:40, and nobody has looked at it since. Today you do.

## Who are you, and what may you do?

Two questions protect every page that is not public, and people mix them up all the time:

- **Authentication**: *who are you?* Proving it with a password, a code or a key.
- **Authorisation**, or **access control**: *now that I know who you are, may you do this particular thing?*

A hotel is a good picture. At the front desk you show your passport and get a key card: that is authentication. The card then opens your room and no other: that is authorisation. A hotel where every key card opens every door has a perfectly good front desk and no security at all.

## Reading Sunday night's log

```shell sim label="Analyst workstation"
head -3 evidence/orders-api.log
grep "user=5127" evidence/orders-api.log | head -5
```

Chidi's log records one event per line: the time, what happened, who did it (`user`), which order, whose order it is (`owner`), the result and the address it came from. Recording the owner is unusual and very useful: it lets you ask "did anyone look at an order that was not theirs?"

`head -3` shows the first three lines and `head -5` keeps only five of `grep`'s matches. Account `5127` caught your eye already. Let Python read every line properly:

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
def parse(line):
    date, time, event, *pairs = line.split()
    fields = dict(pair.split("=", 1) for pair in pairs)
    fields["time"] = time
    fields["event"] = event
    return fields

with open("orders-api.log") as f:
    events = [parse(line) for line in f]

print(len(events), "events")
print(events[0])
print(events[6])
```

`date, time, event, *pairs = line.split()` puts the first three words into three names and collects everything left over into the list `pairs`; the `*` means "the rest". Each pair such as `user=3388` is split at the first `=`, and `dict()` turns the list of two-part pieces into a dictionary. Notice that the `signup` line has no order or owner, and the dictionary copes with that.

Now ask the real question: who read an order that was not theirs?

```python run
from collections import Counter

def parse(line):
    date, time, event, *pairs = line.split()
    fields = dict(pair.split("=", 1) for pair in pairs)
    fields["time"], fields["event"] = time, event
    return fields

events = [parse(line) for line in open("orders-api.log")]
STAFF = {"7", "8", "9", "10"}

foreign = Counter()
for e in events:
    if e["event"] == "view_order" and e["status"] == "200" and e["user"] != e["owner"]:
        foreign[e["user"]] += 1
print(foreign)

theirs = [e for e in events if e["user"] == "5127"]
print("first:", theirs[0]["time"], theirs[0]["event"], " last:", theirs[-1]["time"], theirs[-1]["order"])
```

`Counter` from Module 5 counts for you: `foreign[e["user"]] += 1` adds one for that user each time. User `9` read three orders and user `5127` read twenty. User `9` is a staff account, and dispatch staff need to see orders to deliver them, so it belongs in a separate question; hold that thought.

Account `5127` is the story. It was **created** at 22:31:40, logged in eighteen seconds later, and from 22:34:10 asked for order after order, from 10463 up to 10485. The last three did not exist yet, so the shop answered `404` and the requests stopped. Measure the gaps between its requests:

```python run
from datetime import datetime

times = []
for line in open("orders-api.log"):
    if "view_order user=5127 " in line:
        times.append(datetime.strptime(line[:19], "%Y-%m-%d %H:%M:%S"))

gaps = [(later - earlier).seconds for earlier, later in zip(times, times[1:])]
print(len(times), "requests, gaps in seconds:", set(gaps))
print("from", times[0].time(), "to", times[-1].time())
```

`datetime.strptime` reads a date and time from text using a pattern: `%H` is the hour, `%M` the minute, `%S` the second. Subtracting two times gives the gap between them. `zip(times, times[1:])` pairs each time with the next one, and `set()` keeps only the different values.

Every gap is exactly two seconds. No person clicks that regularly: this was a program walking up the order numbers. In 44 seconds it collected twenty orders, including Mrs Adebayo's 10471. How many customers is that?

```python run
owners = set()
for line in open("orders-api.log"):
    if "user=5127 " in line and "status=200" in line:
        owner = line.split("owner=")[1].split()[0]
        owners.add(owner)
print(len(owners), "customers:", sorted(owners))
```

`line.split("owner=")[1]` keeps everything after `owner=`, and `.split()[0]` takes the first word of that, the owner's number. A set ignores repeats, which matters here: customer 2954 had two orders in the list. Nineteen customers had their names, phone numbers and addresses taken.

## How the shop let it happen

Chidi opens the code behind the order page. It looks like this (Flask, the web framework the shop uses, is not part of this course; the shape is what matters):

```python
@app.get("/api/orders/<int:order_id>")
def get_order(order_id):
    if "user_id" not in session:
        return {"error": "sign in first"}, 401
    order = db.find_order(order_id)
    if order is None:
        return {"error": "no such order"}, 404
    return order
```

It checks **authentication** (is anyone signed in?) and then hands over whatever order was asked for. Nothing checks that the order belongs to the person asking. Model it in Python:

```python run
ORDERS = {10471: {"owner": 3388, "items": ["Ofada rice (5 kg)"], "area": "Surulere"},
          10474: {"owner": 4102, "items": ["Honey beans (2 kg)"], "area": "Yaba"}}

def get_order(session_user, order_id):
    if session_user is None:
        return 401, "sign in first"
    order = ORDERS.get(order_id)
    if order is None:
        return 404, "no such order"
    return 200, order

print(get_order(None, 10471))
print(get_order(3388, 10471))
print(get_order(5127, 10471))
```

The third call is Sunday night: a brand-new account reads Mrs Adebayo's order. This flaw is called an **IDOR**, an *insecure direct object reference*: the address refers directly to a record (`/api/orders/10471`), and the server trusts that anyone who asks may see it. Counting order numbers upwards makes every order reachable.

It is the most common serious flaw on the web. Broken access control is number one in the OWASP Top 10, both in 2021 and in the 2025 edition. In May 2019 the American insurance company First American Financial was found to be serving about 885 million documents, bank statements and identity documents among them, to anyone who changed a single digit in a document link.

There are two directions. Reading another customer's order is **horizontal**: the same kind of user, someone else's data. A customer reaching the staff pages would be **vertical**: climbing to powers they should not have. Both are broken access control.

## The fix

The rule is short: **for every request, on the server, check that this signed-in user may act on this particular record.** Here that means the order's owner must be the user in the session:

```python run
ORDERS = {10471: {"owner": 3388, "items": ["Ofada rice (5 kg)"], "area": "Surulere"},
          10474: {"owner": 4102, "items": ["Honey beans (2 kg)"], "area": "Yaba"}}

def get_order(session_user, order_id):
    if session_user is None:
        return 401, "sign in first"
    order = ORDERS.get(order_id)
    if order is None or order["owner"] != session_user:
        return 404, "no such order"
    return 200, order

for user, order_id in [(3388, 10471), (5127, 10471), (5127, 99999)]:
    print(user, order_id, get_order(user, order_id))
```

Three details make it solid:

- The user comes from the **session**, which the server controls. Never from something the browser sends, such as `?customer=3388`, which an attacker can change in the same way as the order number.
- Someone else's order and a missing order get the **same** answer, `404`. A `403 Forbidden` would confirm that order 10471 exists.
- The check sits where the data is fetched, and the default is **deny**: the code returns the order only when a rule says yes.

Would random order numbers have stopped it? Python can make them:

```python run
import uuid

for _ in range(3):
    print(uuid.uuid4())
print(f"{2 ** 122:,} possible values")
```

`uuid.uuid4()` makes a random identifier with 122 random bits, written in a standard format; `_` is the usual name for a loop variable you do not use. Nobody walks through 2^122 numbers, so random identifiers stop the walk up the numbers, and they are worth having. But order links get shared in emails, screenshots and logs, and one leaked link is then readable by anyone. Hard-to-guess numbers are a second layer, never a replacement for the ownership check.

## Proving it with test accounts

You have read the log; now confirm the flaw yourself, without touching anyone's data. Zainab made two test customers for exactly this. Each has one order and a saved session cookie:

```shell sim label="Analyst workstation"
cat test-accounts.txt
curl -s -b "session=9d41c07be2" http://shop.tundemart.internal/api/orders/10561
curl -s -b "session=9d41c07be2" http://shop.tundemart.internal/api/orders/10562
curl -s -b "session=e3b8a1c94f2d7065b1a8c3e9d4f70a62" https://staging.tundemart.internal/api/orders/10562
```

`-b` sends a cookie with the request, as in Module 4. Signed in as **test-a**, the live shop hands over test-a's order and then **test-b's** order: the flaw, confirmed. Staging, which already has the ownership check, answers `no such order`.

%% redteam Prove it with two accounts you own
Testers confirm an IDOR with two accounts they control: sign in as A, ask for B's record. That proves the flaw without reading a real person's data, which your rules of engagement (rule 5) forbid. Try asking the shop for order 10471 as test-a, and the lab stops you, as a careful tester stops themselves.
%% end

## What the log tells you next

Look at order 10467 in the log: its owner is `1207`. That is **Chidi's own customer account**; he buys his groceries from the shop like anyone else, and the order carries his name and mobile number. The shop's About page (Module 7) names him as the person who runs TundeMart's IT. Put the two together, and you know how a stranger could send Chidi a text on 11 March that began "Hi Chidi". Monday's leak was not only about customers.

The account was created from `203.0.113.62`. That address is in `203.0.113.0/24`, the same range as Thursday's password guesser (`203.0.113.45`) and the phishing site (`203.0.113.80`). Write that down, but do not call it proof: many unrelated people rent servers from the same provider.

One more thing should bother you. User `9`, the staff account reading orders from `10.10.0.14` on Sunday evening, belongs to **emeka**. Emeka left in January, and Module 3 showed you that `10.10.0.14` is the dispatch tablet. You will come back to this in Lesson 4.

%% blueteam Log who saw whose data, and act on it
Chidi's log made this investigation possible because each line records the record's owner. Add an alert as well: one account reading many orders it does not own, or any account walking up record numbers, should wake someone up within minutes, not be found ten days later. And a leak of customers' personal data has legal duties attached. Under Nigeria's Data Protection Act 2023, a business must tell the Nigeria Data Protection Commission within 72 hours of learning of a breach that puts people's rights at risk, and tell the people affected when the risk is high. Zainab needs legal advice on that today.
%% end

%% question q-idor-fix | choice
Which change to the shop's order page stops what happened on Sunday night?
%% choice correct
Return the order only if its owner is the user in the server's session, and answer `404` otherwise
%% choice
Check that the visitor is signed in before returning the order
%% choice
Check that the `customer` number sent with the request matches the order's owner
%% choice
Hide the order number from the address bar by sending it in a POST body instead
%% explain
Account 5127 was signed in, so a sign-in check changes nothing. A customer number sent by the browser can be changed in the same way as the order number, and moving the number into a POST body only moves the same request somewhere else. The owner must be compared with the user the server itself knows from the session.
%% end

%% question q-idor-order | order
Put the lines in order to build the fixed check, so the program prints `404`. One line does not belong.
%% lines
ORDERS = {10471: {"owner": 3388}}
session_user, order_id = 5127, 10471
order = ORDERS.get(order_id)
allowed = order is not None and order["owner"] == session_user
print(200 if allowed else 404)
%% distractors
allowed = order is not None
%% expected
404
%% explain
The orders and the request must exist before the order is looked up, and the decision compares the owner with the session's user before anything is printed. The line that only checks that the order exists is Sunday's bug: it would print `200`.
%% end

%% question q-idor-layers | multi
Chidi is about to change order numbers from counting upwards to long random values. Which statements are true?
%% choice correct
Random numbers stop an attacker from walking through orders one after another
%% choice correct
The ownership check is still needed, because order links get shared and leak
%% choice
With random numbers, the ownership check can be removed to make the page faster
%% choice
Random numbers make the flaw impossible to find in a test
%% explain
Hard-to-guess numbers are a useful second layer: they stop the walk up the numbers. They are not access control. Any order link that leaks, in an email, a screenshot or a log, is readable by anyone without the ownership check, and a tester with two accounts finds the missing check in seconds.
%% end

## Your turn

%% exercise ex-idor-parse | Read one log line
Write `parse_event(line)` that turns one line of the order log into a dictionary. It holds `"time"` and `"event"`, plus one entry for every `name=value` pair on the line, with the values kept as text. The date at the start is not needed.
%% starter
def parse_event(line):
    date, time, event, *pairs = line.split()
    fields = {}
    # Add each name=value pair, then the time and the event
    return fields
%% solution
def parse_event(line):
    date, time, event, *pairs = line.split()
    fields = dict(pair.split("=", 1) for pair in pairs)
    fields["time"] = time
    fields["event"] = event
    return fields
%% tests
log = open("orders-api.log").read().splitlines()
expect(parse_event(log[0]), {"time": "21:02:17", "event": "view_order", "user": "3388", "order": "10471", "owner": "3388", "status": "200", "ip": "198.51.100.140"}, "Mrs Adebayo checks her order")
expect(parse_event(log[6]), {"time": "22:31:40", "event": "signup", "user": "5127", "ip": "203.0.113.62"}, "the new account")
expect(parse_event(log[28])["owner"], "-", "a missing order")
expect(parse_event("2026-03-02 08:00:00 login user=7 ip=10.10.0.7 note=a=b"), {"time": "08:00:00", "event": "login", "user": "7", "ip": "10.10.0.7", "note": "a=b"}, "split at the first = only")
%% hint
`pair.split("=", 1)` splits at the first `=` only, giving a name and a value. A loop can then do `fields[name] = value`.
%% hint
`dict(pair.split("=", 1) for pair in pairs)` builds the whole dictionary in one step; then add `fields["time"] = time` and `fields["event"] = event`.
%% end

%% exercise ex-idor-foreign | Who read other people's orders?
Write `foreign_reads(lines, staff)`. `lines` are lines of the order log and `staff` is a set of staff user numbers, as text. Return a dictionary mapping each non-staff user to the number of orders they **successfully** read (status `200`) that belong to someone else. Users with none do not appear.
%% starter
def foreign_reads(lines, staff):
    counts = {}
    for line in lines:
        date, time, event, *pairs = line.split()
        fields = dict(pair.split("=", 1) for pair in pairs)
        # Only successful view_order events by non-staff users for someone else's order
    return counts
%% solution
def foreign_reads(lines, staff):
    counts = {}
    for line in lines:
        date, time, event, *pairs = line.split()
        fields = dict(pair.split("=", 1) for pair in pairs)
        if event != "view_order" or fields["status"] != "200":
            continue
        user = fields["user"]
        if user not in staff and user != fields["owner"]:
            counts[user] = counts.get(user, 0) + 1
    return counts
%% tests
log = open("orders-api.log").read().splitlines()
STAFF = {"7", "8", "9", "10"}
expect(foreign_reads(log, STAFF), {"5127": 20}, "Sunday night")
expect(foreign_reads(log, set()), {"9": 3, "5127": 20}, "with no staff list, the dispatch account shows up too")
more = ["2026-03-02 09:00:00 view_order user=4102 order=10474 owner=4102 status=200 ip=198.51.100.152",
        "2026-03-02 09:00:05 view_order user=4102 order=10471 owner=3388 status=200 ip=198.51.100.152",
        "2026-03-02 09:00:09 view_order user=3017 order=10999 owner=- status=404 ip=198.51.100.7",
        "2026-03-02 09:01:00 login user=3017 ip=198.51.100.7"]
expect(foreign_reads(more, STAFF), {"4102": 1}, "own orders, missing orders and logins do not count")
expect(foreign_reads([], STAFF), {}, "an empty log")
%% hint
Skip anything that is not a successful view: `if event != "view_order" or fields["status"] != "200": continue`. Only `view_order` lines have a `status`, so test the event first.
%% hint
Count with `counts[user] = counts.get(user, 0) + 1` when the user is not in `staff` and is not the order's `owner`.
%% end

%% exercise ex-idor-guard | Challenge: the order check
Write `order_status(session_user, order_id, orders, staff)` that returns the status code the fixed order page should give:

- `401` if `session_user` is `None` (nobody signed in)
- `404` if the order does not exist
- `200` if the order's `"owner"` is `session_user`, or if `session_user` is in the `staff` set
- `404` for everything else, the same answer as a missing order
%% starter
def order_status(session_user, order_id, orders, staff):
    if session_user is None:
        return 401
    order = orders.get(order_id)
    # Missing orders, then the two ways to be allowed, then deny
%% solution
def order_status(session_user, order_id, orders, staff):
    if session_user is None:
        return 401
    order = orders.get(order_id)
    if order is None:
        return 404
    if order["owner"] == session_user or session_user in staff:
        return 200
    return 404
%% tests
ORDERS = {10471: {"owner": 3388}, 10474: {"owner": 4102}}
STAFF = {8, 10}
expect(order_status(None, 10471, ORDERS, STAFF), 401, "nobody signed in")
expect(order_status(3388, 10471, ORDERS, STAFF), 200, "her own order")
expect(order_status(5127, 10471, ORDERS, STAFF), 404, "Sunday night's request")
expect(order_status(5127, 10485, ORDERS, STAFF), 404, "an order that does not exist")
expect(order_status(8, 10474, ORDERS, STAFF), 200, "a staff member")
expect(order_status(None, 99999, ORDERS, STAFF), 401, "sign-in comes first")
expect(order_status(4102, 10471, ORDERS, STAFF), 404, "another customer")
%% hint
After the missing-order check, one `if` allows the request: `order["owner"] == session_user or session_user in staff`.
%% hint
End with `return 404`, so anything no rule allowed is denied with the same answer as a missing order.
%% end

## What you learned

- **Authentication** asks who you are; **authorisation** asks whether you may do this particular thing. A site can get the first right and still leak everything.
- The shop checked that someone was signed in, but not that the order was theirs: an **IDOR**. A new account walked up the order numbers and read twenty orders in 44 seconds.
- The fix is an ownership check on the server for every request, using the user from the session, denying by default, and giving the same `404` for "not yours" and "not there".
- Random record numbers are a useful second layer, not a fix. Prove access-control flaws with two test accounts, never with real people's data.
- Logs that record whose data was read make investigations possible, and alerts on unusual reading catch leaks early. Leaks of personal data also carry legal duties to report them.
