---
title: Mapping an Attack Surface
---
You ask Tunde a simple question: "How could someone get into TundeMart?"

"Through the website, I suppose," he says. "That's the only thing on the internet."

Zainab laughs. "And the staff email. And the shop Wi-Fi. And the old file server Chidi set up. And the WhatsApp group where everyone shares the website password. And the riders' phones. And Chidi's laptop, which he takes home."

Tunde goes quiet. He has met the idea of an **attack surface** for the first time, and most business owners are as surprised as he is by how big theirs is. In this lesson you will map TundeMart's attack surface, find the places where trust changes hands, and see how defenders make the surface smaller.

## What an attack surface is

An **entry point** is any place where someone could try to get in, send something in, or cause harm. The **attack surface** is all of the entry points together.

Think of a house. The obvious entry point is the front door, but there are also the windows, the back door, the letterbox, the spare key under the flower pot, the neighbour who has a copy of the key, and the delivery person you let into the hallway. A burglar looks at all of them and picks the weakest.

The comparison is useful, but it stops working in two ways. A website has thousands of small "doors" (every page, every form, every box you can type in), and every one of them faces the whole internet at the same time. And online, the burglar can try every door of a million houses in an afternoon with an automated program.

Attack surfaces come in three kinds:

- **Digital**: websites, servers, email accounts, Wi-Fi networks, apps.
- **Physical**: laptops, phones, the office door, a USB stick left on a desk.
- **Human**: people who can be tricked, rushed or confused. Tricking people into helping an attacker is called **social engineering**.

```python run
surface = {
    "digital": ["website", "staff email", "shop Wi-Fi", "file server"],
    "physical": ["Chidi's laptop", "riders' phones", "office door"],
    "human": ["staff WhatsApp group", "new staff", "suppliers"],
}
total = 0
for kind, points in surface.items():
    print(f"{kind}: {len(points)} entry points")
    total = total + len(points)
print("Total:", total)
```

Each value in this dictionary is a list. The loop counts each list and adds it to a running `total`, which starts at 0 and grows each time round. A count like this is not a risk score, but it makes the conversation with Tunde concrete.

## The human side: a message to Chidi

On Wednesday, Chidi received a text message. He forwarded it to you because it looked odd. It is saved in your evidence folder.

```shell sim label="Analyst workstation"
cat evidence/suspicious-sms.txt
```

This is a **phishing** message: a fake message that tries to make someone hand over a password or click a harmful link. Notice the tricks: it pretends to come from "TundeMart-IT", it threatens a loss ("your staff email will be closed"), it adds time pressure ("within 30 minutes") and the link points to a website that is not TundeMart's at all. Those four signs (a borrowed name, a threat, a rush and a strange link) appear in most phishing messages.

The human attack surface cannot be patched like software, but it can be strengthened. Staff who know these signs, and who know that IT will never ask for a password by text, are a strong defence.

```python run
message = "Confirm your password within 30 minutes to keep your account"
warning_signs = ["password", "within 30 minutes", "keep your account"]

found = 0
for sign in warning_signs:
    if sign in message:
        print("Warning sign:", sign)
        found = found + 1
print(found, "warning signs found")
```

`in` also works on strings: `"password" in message` is `True` when that word appears anywhere inside the message. Real email filters use far more signs than three, but they work on the same idea.

%% question q-surface-kinds | multi
Select every entry point that belongs to TundeMart's **human** attack surface.
%% choice correct
A new cashier who does not yet know which messages are fake
%% choice
The web server's open network ports
%% choice correct
A supplier's accounts clerk who could be phoned by someone pretending to be Tunde
%% choice
A laptop left unlocked in the shop
%% choice correct
The staff WhatsApp group where the website password is shared
%% explain
The human surface is about people and how they can be tricked or make mistakes: new staff, suppliers who trust a phone call, and a group chat where secrets are shared casually. The open ports are digital and the unlocked laptop is physical, although the laptop shows how the kinds overlap: a person left it unlocked.
%% end

## The digital side: an inventory

You cannot defend what you do not know exists. Chidi has started an **asset inventory**: a list of the machines TundeMart runs. It is a **CSV** file, which stands for comma-separated values: a table saved as plain text, with one row per line and commas between the columns.

```shell sim label="Analyst workstation"
cat evidence/inventory.csv
head -n 3 evidence/inventory.csv
```

`head -n 3` shows only the first three lines, which is handy for a quick look at a long file. The first line is the **header**: the names of the columns.

Python can read the same file. The file is attached to this lesson, so every program below can open it.

%% file inventory.csv
hostname,ip,owner,os,purpose,in_scope
shop.tundemart.internal,10.10.0.21,Chidi,Ubuntu 22.04,online shop,yes
staging.tundemart.internal,10.10.0.22,Chidi,Ubuntu 22.04,staging shop,yes
db.tundemart.internal,10.10.0.31,Chidi,Ubuntu 22.04,database,yes
files.tundemart.internal,10.10.0.41,Zainab,Windows Server 2016,file shares,yes
pos.tundemart.internal,10.10.0.50,payment provider,vendor appliance,card payments,no
gw.tundemart.internal,10.10.0.1,internet provider,router software,router and firewall,no
%% end

```python run
lines = open("inventory.csv").read().splitlines()
for line in lines[1:]:
    columns = line.split(",")
    print(columns[0], "->", columns[4])
```

`open(...).read()` reads the whole file as one string, and `.splitlines()` cuts it into a list of lines. `lines[1:]` means "every line except the first", which skips the header. `line.split(",")` cuts a line at each comma, and `columns[0]` is the first piece (Python counts from 0).

The last column says whether each machine is in scope. The same loop can count the machines you may test and list the ones you may not.

```python run
lines = open("inventory.csv").read().splitlines()
allowed = 0
for line in lines[1:]:
    columns = line.split(",")
    if columns[5] == "yes":
        allowed = allowed + 1
    else:
        print("Out of scope:", columns[0], "owned by", columns[2])
print(allowed, "machines in scope")
```

The inventory and the scope letter tell the same story, which is a good sign. When they disagree, that is a finding in itself: either the letter is out of date, or something exists that nobody wrote down.

An inventory also tells you what each machine exposes. The lab includes a scanner called `nmap`, which asks a machine which network services it is offering. Each open **port** is like a door into the machine: one for the website, one for remote logins, and so on. You will learn exactly what ports are in Module 3. For now, count the doors.

```shell sim label="Analyst workstation"
nmap shop.tundemart.internal
```

Five open ports on one server. The website needs two of them (80 and 443). The others deserve questions, and you will come back to them.

## Trust boundaries

Data does not stay in one place. A customer types an address into the website, the website stores it in the database, and a rider's phone downloads it to deliver an order. Every time data or control moves from a place you trust less to a place you trust more, it crosses a **trust boundary**.

Think of the security desk in an office building. Outside the desk, anyone can walk past. Inside, people are trusted more. The desk is where visitors are checked. A trust boundary in a computer system is where checks must happen: anything arriving from the less trusted side might be harmful, so it is checked before it is used.

Common trust boundaries at TundeMart:

- the **internet** to the **website** (anyone in the world can send anything)
- the **website** to the **database** (the website passes on what customers typed)
- a **staff phone** to the **shop systems**
- a **supplier email** to the **accounts team**

```python run
zones = {"internet": 0, "website": 1, "database": 2}
flows = [
    ("internet", "website", "customer search"),
    ("website", "database", "order lookup"),
    ("database", "website", "product list"),
]
for source, destination, what in flows:
    if zones[source] < zones[destination]:
        print("Check needed:", what, f"({source} -> {destination})")
```

Each zone gets a trust number: higher means more trusted. A flow that goes from a lower number to a higher one crosses a boundary inward, so the program flags it. The product list moving outward is not flagged, although a defender would still make sure it reveals nothing private.

%% question q-surface-boundary | choice
A customer types `Ofada rice` into the shop's search box, and the website uses that text to look up products in the database. Where is the most important check?
%% choice
On the customer's phone, before the text is sent
%% choice correct
At the website, before the text is used to query the database
%% choice
In the database, after the results have been sent back
%% explain
The text comes from the internet, the least trusted zone, so the website must check it before using it. A check on the customer's phone is helpful for the customer, but an attacker controls their own device and can skip it. This exact boundary is where one of the most famous attacks, **SQL injection**, happens, as you will see in Module 9.
%% end

## Making the surface smaller

Every entry point is something to defend, watch and update. The cheapest way to reduce risk is often to remove entry points that nobody needs. This is called **reducing the attack surface**.

%% redteam What attackers hope you forgot
Old test pages, a former employee's account, a service someone started "for a minute" two years ago. Forgotten things are not updated or watched, which makes them the favourite way in.
%% end

%% blueteam Close what you do not need
Turn off unused services, close the accounts of people who leave, remove old pages and copies, and limit who can reach admin pages. Each removal is a door an attacker can no longer try.
%% end

Python's sets make this comparison neat. Subtracting one set from another leaves the items that are in the first set but not the second.

```python run
open_ports = {22, 80, 443, 3306, 8080}
needed = {22, 80, 443}

unneeded = open_ports - needed
print("Ask Chidi about:", sorted(unneeded))
```

`sorted()` returns the items in order as a list, so the output is the same every time. Port 3306 is a database and 8080 is a second web server. Whether they are needed is a question for Chidi, and the answer goes into your notes.

%% question q-surface-predict | predict
What does this program print?

```python
accounts = {"tunde", "zainab", "chidi", "emeka"}
current_staff = {"tunde", "zainab", "chidi"}
print(sorted(accounts - current_staff))
```
%% answer
['emeka']
%% explain
`accounts - current_staff` keeps the accounts that do not belong to current staff, which is only `emeka`. `sorted()` turns the set into a list, which Python prints with square brackets and quotes. An account like this, belonging to someone who has left, is part of the attack surface that nobody is watching.
%% end

## Your turn

%% exercise ex-surface-count | Count the entry points
Print how many entry points are in the `entry_points` list, in exactly this format. Use `len()` rather than counting by hand.

```output
Entry points: 6
```
%% starter
entry_points = ["website", "staff email", "shop Wi-Fi",
                "file server", "riders' phones", "WhatsApp group"]
# Print the number of entry points
%% solution
entry_points = ["website", "staff email", "shop Wi-Fi",
                "file server", "riders' phones", "WhatsApp group"]
print("Entry points:", len(entry_points))
%% tests
expect_output("Entry points: 6")
check(calls("len"), "uses len() to count")
%% hint
`len(entry_points)` gives the number of items in the list.
%% hint
`print("Entry points:", len(entry_points))` adds the space between the two parts.
%% end

%% exercise ex-surface-in-scope | Read the inventory
Each string in `rows` is one line of the inventory: hostname, address and whether it is in scope, separated by commas. Print the hostname of every machine that is in scope (`yes`), one per line, in the same order.

```output
shop.tundemart.internal
db.tundemart.internal
files.tundemart.internal
```
%% starter
rows = [
    "shop.tundemart.internal,10.10.0.21,yes",
    "pos.tundemart.internal,10.10.0.50,no",
    "db.tundemart.internal,10.10.0.31,yes",
    "files.tundemart.internal,10.10.0.41,yes",
]
# Split each row at the commas and print the in-scope hostnames
%% solution
rows = [
    "shop.tundemart.internal,10.10.0.21,yes",
    "pos.tundemart.internal,10.10.0.50,no",
    "db.tundemart.internal,10.10.0.31,yes",
    "files.tundemart.internal,10.10.0.41,yes",
]
for row in rows:
    columns = row.split(",")
    if columns[2] == "yes":
        print(columns[0])
%% tests
expect_output("shop.tundemart.internal\ndb.tundemart.internal\nfiles.tundemart.internal")
check(calls("split"), "splits each row at the commas")
check(uses("For"), "goes through the rows with a loop")
%% hint
Inside a `for row in rows:` loop, `row.split(",")` gives a list of three pieces.
%% hint
The third piece is `columns[2]` (counting from 0). Compare it with `==` to `"yes"`.
%% end

%% exercise ex-surface-close | Challenge: which doors to close?
Write a function `ports_to_close(open_ports, needed)` that returns a **sorted list** of the ports that are open but not needed. For example, `ports_to_close({22, 80, 3306}, {22, 80})` returns `[3306]`. If nothing needs closing, it returns an empty list `[]`.
%% starter
def ports_to_close(open_ports, needed):
    # Return the open ports that are not needed, in order
    pass
%% solution
def ports_to_close(open_ports, needed):
    return sorted(open_ports - needed)
%% tests
expect(ports_to_close({22, 80, 3306}, {22, 80}), [3306], "one port to close")
expect(ports_to_close({22, 80, 443, 3306, 8080}, {22, 80, 443}), [3306, 8080], "the shop server")
expect(ports_to_close({80, 443}, {80, 443}), [], "nothing to close")
expect(ports_to_close({8080, 21, 445}, {445}), [21, 8080], "the result is sorted")
%% hint
Subtracting sets with `-` keeps the items of the first set that are not in the second.
%% hint
Wrap the result in `sorted(...)` to get a list in order, and `return` it.
%% end

## What you learned

- An **entry point** is any place someone could try to get in; the **attack surface** is all of them together.
- Attack surfaces are **digital**, **physical** and **human**. Tricking people is **social engineering**, and fake messages are **phishing**.
- An **asset inventory** lists what exists; you cannot defend what you do not know about.
- Each open **port** on a server is a door; a scanner such as `nmap` lists them.
- A **trust boundary** is where data moves from less trusted to more trusted, and it is where checks must happen.
- **Reducing the attack surface** (closing unused services, accounts and pages) is often the cheapest way to cut risk.
- In Python, `split(",")` cuts a line into columns, `lines[1:]` skips a header, and set subtraction finds what is open but not needed.
