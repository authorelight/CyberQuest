---
title: Surface Mapper
engine: judge
---
Welcome to **Surface Mapper**, the tool kit of a recon analyst. Each level adds one skill: cleaning host names, reading certificate logs, telling your client's names from look-alikes, checking addresses against the scope, collecting every name the client owns, spotting shadow IT and checking a target before you touch it. The last level puts them together into a map of TundeMart's whole attack surface. Your program is tested on several inputs, some of them hidden, so make it work in general and not only for the examples.

%% level l1 | Clean a name
Host names reach you from many tools, and each one writes them a little differently: DNS adds a dot at the end, people type capital letters, copying adds spaces, and wildcard certificates start with `*.`.

Read one host name and print it cleaned: no spaces around it, all lower case, no dot at the end and no `*.` at the start.
%% config
mode: io
par: 3
%% in From a DNS answer
www.tundemart.example.
%% out
www.tundemart.example
%% in A wildcard certificate
*.tundemart.example
%% out
tundemart.example
%% in hidden Copied with spaces and capitals
   Mail.TundeMart.Example   
%% out
mail.tundemart.example
%% in hidden Everything at once
*.VPN.TundeMart.Example.
%% out
vpn.tundemart.example
%% in hidden Already clean
staging-old.tundemart.example
%% out
staging-old.tundemart.example
%% starter
# Read one host name and print it cleaned
%% solution
name = input().strip().lower().rstrip(".")
print(name.removeprefix("*."))
%% hint
String methods can be chained: `input().strip().lower()` removes the spaces, then lowers the case.
%% hint
`.rstrip(".")` removes a final dot and `.removeprefix("*.")` removes a wildcard.
%% end

%% level l2 | Names on a certificate
Each line of a certificate log has four columns: the date the certificate was logged, its expiry date, the names it covers (separated by commas, with no spaces) and the issuer, whose name can contain spaces.

Read one line and print each name the certificate covers on its own line, in the order they appear.
%% config
mode: io
par: 3
%% in Two names
2026-02-01  2026-05-02  tundemart.example,www.tundemart.example  Let's Encrypt R11
%% out
tundemart.example
www.tundemart.example
%% in One name
2025-01-20  2025-04-20  staging-old.tundemart.example            Let's Encrypt R10
%% out
staging-old.tundemart.example
%% in hidden Three names and a long issuer
2025-12-01  2026-03-01  kemifoods.example,www.kemifoods.example,shop.kemifoods.example  Sectigo Public Server Authentication CA DV R36
%% out
kemifoods.example
www.kemifoods.example
shop.kemifoods.example
%% in hidden A wildcard
2026-03-01  2026-05-30  *.tundemart.example,tundemart.example  Let's Encrypt E5
%% out
*.tundemart.example
tundemart.example
%% starter
# Read one line of the certificate log and print its names, one per line
%% solution
logged, expires, names, issuer = input().split(maxsplit=3)
for name in names.split(","):
    print(name)
%% hint
`split(maxsplit=3)` splits at the first three runs of spaces only, so the issuer stays in one piece.
%% hint
The names are the third column. `names.split(",")` turns them into a list you can loop over.
%% end

%% level l3 | Ours or a look-alike?
Read one host name, which may need cleaning as in level 1. Print `OURS` if it is `tundemart.example` itself or a name under it, and `NOT OURS` otherwise.

Careful: `eviltundemart.example` ends with the letters `tundemart.example`, but it is a different domain that anyone could register. The dot in front, `.tundemart.example`, is what makes a name part of TundeMart's domain.
%% config
mode: io
par: 3
%% in A subdomain
mail.tundemart.example
%% out
OURS
%% in The phishing domain
tundemart-staff-login.example
%% out
NOT OURS
%% in Ends with the same letters
eviltundemart.example
%% out
NOT OURS
%% in hidden The domain itself, as DNS writes it
TundeMart.Example.
%% out
OURS
%% in hidden Our name inside someone else's
tundemart.example.attacker.example
%% out
NOT OURS
%% in hidden Two levels down
api.shop.tundemart.example
%% out
OURS
%% in hidden A wildcard
*.tundemart.example
%% out
OURS
%% starter
# Read a host name, clean it, then print OURS or NOT OURS
%% solution
name = input().strip().lower().rstrip(".").removeprefix("*.")
ours = name == "tundemart.example" or name.endswith(".tundemart.example")
print("OURS" if ours else "NOT OURS")
%% hint
Clean the name first, exactly as in level 1.
%% hint
There are two ways to be ours: `name == "tundemart.example"`, or `name.endswith(".tundemart.example")` with the dot included.
%% end

%% level l4 | Address check
Colleagues send you addresses to test, typed by hand. Read one line and print:

- `INVALID` if it is not an IP address at all
- `IN SCOPE` if it is one of the four addresses in the signed scope
- `OUT OF SCOPE` for any other valid address

Use `ipaddress.ip_address()`, which raises `ValueError` for anything that is not an address. It also refuses leading zeros, as in `10.10.0.021`: some tools read `021` as the number 17 (counting in eights), so the only safe answer is "invalid, please check".
%% config
mode: io
par: 8
%% in The shop server
10.10.0.21
%% out
IN SCOPE
%% in The dispatch tablet
10.10.0.14
%% out
OUT OF SCOPE
%% in Not a real address
10.10.0.256
%% out
INVALID
%% in hidden A leading zero
10.10.0.021
%% out
INVALID
%% in hidden Spaces around it
  10.10.0.41  
%% out
IN SCOPE
%% in hidden A name, not an address
db.tundemart.internal
%% out
INVALID
%% in hidden The payment terminals
10.10.0.50
%% out
OUT OF SCOPE
%% in hidden Outside the network
192.0.2.30
%% out
OUT OF SCOPE
%% starter
import ipaddress

IN_SCOPE = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}

# Read one line and print INVALID, IN SCOPE or OUT OF SCOPE
%% solution
import ipaddress
IN_SCOPE = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}
text = input().strip()
try:
    ip = str(ipaddress.ip_address(text))
    print("IN SCOPE" if ip in IN_SCOPE else "OUT OF SCOPE")
except ValueError:
    print("INVALID")
%% hint
Remove the spaces with `.strip()` before checking anything.
%% hint
Put `ipaddress.ip_address(text)` inside `try:`, and print `INVALID` in the `except ValueError:` branch.
%% hint
If no error was raised, the text is a valid address: check it against `IN_SCOPE`.
%% end

%% level l5 | Every name we own
Write a function `ct_hosts(text, domain)` that reads a whole certificate search, like `ct-search.txt`, and returns every name that belongs to `domain`: the domain itself or a name under it. The first three lines of the text are headers; skip them, and skip blank lines too.

Clean every name as in level 1, and return each one once, in alphabetical order. Certificates sometimes cover other companies' names as well, for example when a hosting company shares one certificate between customers. Leave those out.
%% config
mode: function
function: ct_hosts
par: 10
%% prelude
HEADER = """Certificate transparency search
Saved 12 March 2026 09:00 WAT.
logged      expires     names                                    issuer
"""
LOG = HEADER + """2026-02-01  2026-05-02  tundemart.example,www.tundemart.example  Let's Encrypt R11
2026-01-17  2026-04-17  mail.tundemart.example                   Let's Encrypt R11
2025-12-03  2026-03-03  tundemart.example,www.tundemart.example  Let's Encrypt R10
2025-01-20  2025-04-20  staging-old.tundemart.example            Let's Encrypt R10
"""
SHARED = HEADER + """2025-06-01  2025-08-30  shop.tundemart.example,shop.kemifoods.example,eviltundemart.example  Hosting Co CA
2025-05-01  2025-07-30  *.TundeMart.Example,TundeMart.Example  Let's Encrypt E5

2025-04-01  2025-06-30  test.tundemart.example  Let's Encrypt R11
"""
%% call A short log
ct_hosts(LOG, "tundemart.example")
%% returns
["mail.tundemart.example", "staging-old.tundemart.example", "tundemart.example", "www.tundemart.example"]
%% call Another company's domain
ct_hosts(LOG, "kemifoods.example")
%% returns
[]
%% call hidden Shared certificates, wildcards and a blank line
ct_hosts(SHARED, "tundemart.example")
%% returns
["shop.tundemart.example", "test.tundemart.example", "tundemart.example"]
%% call hidden The other company in the shared log
ct_hosts(SHARED, "kemifoods.example")
%% returns
["shop.kemifoods.example"]
%% call hidden Headers only
ct_hosts(HEADER, "tundemart.example")
%% returns
[]
%% starter
def ct_hosts(text, domain):
    # Skip the three header lines and blank lines,
    # clean each name, keep the ones under domain
    pass
%% solution
def ct_hosts(text, domain):
    found = set()
    for line in text.splitlines()[3:]:
        if not line.strip():
            continue
        for name in line.split()[2].split(","):
            name = name.lower().rstrip(".").removeprefix("*.")
            if name == domain or name.endswith("." + domain):
                found.add(name)
    return sorted(found)
%% hint
`text.splitlines()[3:]` gives every line after the headers. `if not line.strip(): continue` skips blank ones.
%% hint
The names are `line.split()[2]`; split them at commas and clean each one.
%% hint
Collect names in a set so each appears once, then return `sorted()` of the set. Use the test from level 3 with `domain` in place of `"tundemart.example"`.
%% end

%% level l6 | Shadow IT
Write a function `shadow_it(inventory_csv, discovered)`. `inventory_csv` is the text of an inventory with the same columns as `inventory.csv`: `hostname,ip,owner,os,purpose,in_scope`. `discovered` is a dictionary from host names found on the network to their addresses; the names are written as the tools wrote them, so they need cleaning.

Return one string for each discovered device whose **address** is not in the inventory: the address and the clean name separated by a space, like `"10.10.0.14 dispatch-tablet"`. Sort them by address as numbers, so `10.10.0.9` comes before `10.10.0.14`.
%% config
mode: function
function: shadow_it
par: 7
%% prelude
INVENTORY = """hostname,ip,owner,os,purpose,in_scope
shop.tundemart.internal,10.10.0.21,Chidi,Ubuntu 22.04,online shop,yes
staging.tundemart.internal,10.10.0.22,Chidi,Ubuntu 22.04,staging shop,yes
db.tundemart.internal,10.10.0.31,Chidi,Ubuntu 22.04,database,yes
files.tundemart.internal,10.10.0.41,Zainab,Windows Server 2016,file shares,yes
pos.tundemart.internal,10.10.0.50,payment provider,vendor appliance,card payments,no
gw.tundemart.internal,10.10.0.1,internet provider,router software,router and firewall,no
"""
FOUND = {"shop.tundemart.internal.": "10.10.0.21", "Dispatch-Tablet": "10.10.0.14", "chidi-laptop": "10.10.0.7", "amara-phone": "10.10.0.9", "DB.TundeMart.Internal": "10.10.0.31"}
%% call The office network
shadow_it(INVENTORY, FOUND)
%% returns
["10.10.0.7 chidi-laptop", "10.10.0.9 amara-phone", "10.10.0.14 dispatch-tablet"]
%% call Nothing new
shadow_it(INVENTORY, {"files.tundemart.internal": "10.10.0.41"})
%% returns
[]
%% call hidden An empty inventory
shadow_it("hostname,ip,owner,os,purpose,in_scope\n", {"web": "10.10.0.21", "laptop": "10.10.0.100", "printer": "10.10.0.3"})
%% returns
["10.10.0.3 printer", "10.10.0.21 web", "10.10.0.100 laptop"]
%% call hidden Nothing discovered
shadow_it(INVENTORY, {})
%% returns
[]
%% call hidden A known address under a new name
shadow_it(INVENTORY, {"backup.tundemart.internal": "10.10.0.41", "Old-NAS.": "10.10.0.60"})
%% returns
["10.10.0.60 old-nas"]
%% starter
import csv
import ipaddress

def shadow_it(inventory_csv, discovered):
    # Collect the inventory's addresses, then find discovered
    # devices whose address is not among them
    pass
%% solution
import csv, ipaddress
def shadow_it(inventory_csv, discovered):
    known = {row["ip"] for row in csv.DictReader(inventory_csv.splitlines())}
    by_ip = {ip: name.strip().lower().rstrip(".") for name, ip in discovered.items()}
    unknown = sorted([ip for ip in by_ip if ip not in known], key=ipaddress.ip_address)
    return [ip + " " + by_ip[ip] for ip in unknown]
%% hint
`csv.DictReader()` accepts a list of lines, so `csv.DictReader(inventory_csv.splitlines())` reads the text as rows. Collect `row["ip"]` into a set.
%% hint
Turn `discovered` round into a dictionary from address to clean name, so you can sort the addresses.
%% hint
`sorted(addresses, key=ipaddress.ip_address)` sorts addresses as numbers.
%% end

%% level l7 | Before you touch it
Write a function `scope_check(target, dns)`. `target` is a host name, which may need cleaning, or an IP address, which may have spaces around it. `dns` is a dictionary from clean names to the **list** of addresses each name resolves to: busy services often have several. The four in-scope addresses are in `IN_SCOPE`.

Return:

- `"NO DNS"` if `target` is a name that is not in `dns`
- `"REFUSE "` followed by the first address that is not in scope, if there is one
- otherwise `"TEST "` followed by all the addresses, separated by commas

A name is safe to test only if **every** address is in scope, because you cannot choose which one your tool connects to.
%% config
mode: function
function: scope_check
par: 14
%% prelude
IN_SCOPE = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}
DNS = {
    "shop.tundemart.internal": ["10.10.0.21"],
    "db.tundemart.internal": ["10.10.0.31"],
    "staging-old.tundemart.example": ["192.0.2.30"],
    "app.tundemart.internal": ["10.10.0.21", "10.10.0.22"],
    "checkout.tundemart.internal": ["10.10.0.21", "10.10.0.50"],
}
%% call The shop by name
scope_check("shop.tundemart.internal", DNS)
%% returns
"TEST 10.10.0.21"
%% call A name that points outside
scope_check("staging-old.tundemart.example", DNS)
%% returns
"REFUSE 192.0.2.30"
%% call An address
scope_check("10.10.0.31", DNS)
%% returns
"TEST 10.10.0.31"
%% call hidden Capitals and a final dot
scope_check("DB.TundeMart.Internal.", DNS)
%% returns
"TEST 10.10.0.31"
%% call hidden Two addresses, both in scope
scope_check("app.tundemart.internal", DNS)
%% returns
"TEST 10.10.0.21,10.10.0.22"
%% call hidden Two addresses, one outside
scope_check("checkout.tundemart.internal", DNS)
%% returns
"REFUSE 10.10.0.50"
%% call hidden A name that does not resolve
scope_check("dev.tundemart.example", DNS)
%% returns
"NO DNS"
%% call hidden The tablet's address
scope_check("10.10.0.14", DNS)
%% returns
"REFUSE 10.10.0.14"
%% call hidden An address with spaces
scope_check(" 10.10.0.22 ", DNS)
%% returns
"TEST 10.10.0.22"
%% starter
import ipaddress

def scope_check(target, dns):
    # Work out the list of addresses first (an address, or a name to look up),
    # then check every one against IN_SCOPE
    pass
%% solution
import ipaddress
def scope_check(target, dns):
    target = target.strip()
    try:
        addresses = [str(ipaddress.ip_address(target))]
    except ValueError:
        name = target.lower().rstrip(".")
        if name not in dns:
            return "NO DNS"
        addresses = dns[name]
    outside = [ip for ip in addresses if ip not in IN_SCOPE]
    if outside:
        return "REFUSE " + outside[0]
    return "TEST " + ",".join(addresses)
%% hint
Try `ipaddress.ip_address(target)`: if it works, the list of addresses has one item. In `except ValueError:`, clean the name and look it up in `dns`.
%% hint
`[ip for ip in addresses if ip not in IN_SCOPE]` lists the addresses outside scope. If that list is not empty, refuse with its first item.
%% hint
`",".join(addresses)` joins the addresses with commas.
%% end

%% level l8 | Boss: map the surface
Time to put it all together. Write a function `surface_map(names, dns, inventory)` that turns a week of recon into the start of a report.

- `names` is a list of host names collected from certificate logs, guesses and the website. They are messy: some need cleaning, some appear more than once, and some entries are blank (ignore those).
- `dns` maps clean names to the list of addresses they resolve to today. A name that is not in `dns` no longer resolves.
- `inventory` is a set of the clean names Chidi's inventory lists. `IN_SCOPE` holds the four in-scope addresses.

Return one line for each different clean name:

- `"TEST name"` if the name resolves and **every** address is in scope
- `"REPORT name"` if it resolves but at least one address is outside scope: you report it, you do not test it
- `"GONE name"` if it no longer resolves

Add `" NEW"` to the end of a TEST or REPORT line when the name is not in the inventory: it is running, and nobody listed it. List every TEST line first, then REPORT, then GONE, with the names in alphabetical order inside each group.
%% config
mode: function
function: surface_map
par: 16
%% prelude
IN_SCOPE = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}
DNS = {
    "tundemart.example": ["192.0.2.10"],
    "www.tundemart.example": ["192.0.2.10"],
    "mail.tundemart.example": ["192.0.2.20"],
    "staging-old.tundemart.example": ["192.0.2.30"],
    "vpn.tundemart.example": ["192.0.2.40"],
    "shop.tundemart.internal": ["10.10.0.21"],
    "staging.tundemart.internal": ["10.10.0.22"],
    "db.tundemart.internal": ["10.10.0.31"],
    "files.tundemart.internal": ["10.10.0.41"],
    "pos.tundemart.internal": ["10.10.0.50"],
}
# Chidi's inventory, with the public website added this week
INVENTORY = {
    "shop.tundemart.internal", "staging.tundemart.internal", "db.tundemart.internal",
    "files.tundemart.internal", "pos.tundemart.internal", "gw.tundemart.internal",
    "tundemart.example", "www.tundemart.example",
}
RECON = ["www.tundemart.example", "mail.tundemart.example.", "*.tundemart.example",
         "staging-old.tundemart.example", "test.tundemart.example", "vpn.tundemart.example",
         "Shop.TundeMart.Internal", "pos.tundemart.internal", "www.tundemart.example"]
%% call This week's recon
surface_map(RECON, DNS, INVENTORY)
%% returns
["TEST shop.tundemart.internal", "REPORT mail.tundemart.example NEW", "REPORT pos.tundemart.internal", "REPORT staging-old.tundemart.example NEW", "REPORT tundemart.example", "REPORT vpn.tundemart.example NEW", "REPORT www.tundemart.example", "GONE test.tundemart.example"]
%% call Inside the network
surface_map(["db.tundemart.internal", "DB.TundeMart.Internal.", "files.tundemart.internal", "staging.tundemart.internal"], DNS, INVENTORY)
%% returns
["TEST db.tundemart.internal", "TEST files.tundemart.internal", "TEST staging.tundemart.internal"]
%% call hidden A new server inside the scope
surface_map(["shop.tundemart.internal", "backup.tundemart.internal"], {**DNS, "backup.tundemart.internal": ["10.10.0.41"]}, INVENTORY)
%% returns
["TEST backup.tundemart.internal NEW", "TEST shop.tundemart.internal"]
%% call hidden One address of several outside
surface_map(["checkout.tundemart.internal"], {**DNS, "checkout.tundemart.internal": ["10.10.0.21", "10.10.0.50"]}, INVENTORY)
%% returns
["REPORT checkout.tundemart.internal NEW"]
%% call hidden Blank entries
surface_map(["", "   ", "pos.tundemart.internal."], DNS, INVENTORY)
%% returns
["REPORT pos.tundemart.internal"]
%% call hidden Only names that are gone
surface_map(["test.tundemart.example", "dev.tundemart.example", "TEST.tundemart.example.", "gw.tundemart.internal"], DNS, INVENTORY)
%% returns
["GONE dev.tundemart.example", "GONE gw.tundemart.internal", "GONE test.tundemart.example"]
%% call hidden Nothing found
surface_map([], DNS, INVENTORY)
%% returns
[]
%% starter
def surface_map(names, dns, inventory):
    # 1. Clean every name into a set, and drop blank ones
    # 2. Decide TEST, REPORT or GONE for each, adding NEW where needed
    # 3. Order: TEST, then REPORT, then GONE, names alphabetical in each group
    pass
%% solution
def surface_map(names, dns, inventory):
    clean = {n.strip().lower().rstrip(".").removeprefix("*.") for n in names}
    clean.discard("")
    rows = []
    for name in clean:
        if name not in dns:
            rows.append((2, name, "GONE " + name))
            continue
        safe = all(ip in IN_SCOPE for ip in dns[name])
        line = ("TEST " if safe else "REPORT ") + name
        if name not in inventory:
            line += " NEW"
        rows.append((0 if safe else 1, name, line))
    return [line for group, name, line in sorted(rows)]
%% hint
A set comprehension cleans and removes duplicates in one step; `clean.discard("")` then removes the blank entry if there is one.
%% hint
`all(ip in IN_SCOPE for ip in dns[name])` is `True` only when every address is in scope.
%% hint
Store each result as a tuple `(group, name, line)` with group 0 for TEST, 1 for REPORT and 2 for GONE. Sorting the tuples orders them by group, then by name.
%% end
