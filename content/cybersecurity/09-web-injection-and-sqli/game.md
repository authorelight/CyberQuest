---
title: Query Shield
engine: judge
---
Welcome to **Query Shield**, where you defend TundeMart's product API one layer at a time. Each level adds one skill from the module: decoding requests, refusing the wrong shapes, spotting probes in the log, writing safe queries, sorting by allowlist and keeping file paths inside their folder. The last level puts them together into the safe endpoint Chidi should have written. Your program is tested on several inputs, some of them hidden and full of attacks, so make it work in general and not only for the examples.

%% level l1 | Decode the request
Read one URL-encoded value from a request, like `3%27%20OR%20%271%27=%271`, and print it decoded, as a person would read it.
%% config
mode: io
par: 2
%% in The attacker's first probe
3%27%20OR%20%271%27=%271
%% out
3' OR '1'='1
%% in An honest search
Mama%27s%20Kitchen
%% out
Mama's Kitchen
%% in hidden A script tag
%3Cscript%3Ealert(1)%3C/script%3E
%% out
<script>alert(1)</script>
%% in hidden An encoded percent sign
100%25%20natural
%% out
100% natural
%% in hidden Nothing to decode
rice
%% out
rice
%% starter
from urllib.parse import unquote

# Read the value and print it decoded
%% solution
from urllib.parse import unquote
print(unquote(input()))
%% hint
`unquote()` turns `%27` back into `'` and `%20` back into a space.
%% hint
You can pass `input()` straight to `unquote()` and print the result.
%% end

%% level l2 | Whole numbers only
Read a product id. If it is 1 to 6 of the digits 0 to 9 and nothing else, print `OK` and the number (without leading zeros). Otherwise print `400 id must be a whole number`.
%% config
mode: io
par: 3
%% in An honest id
3
%% out
OK 3
%% in The attacker's probe
3' OR '1'='1
%% out
400 id must be a whole number
%% in hidden Leading zeros
000042
%% out
OK 42
%% in hidden Seven digits
1234567
%% out
400 id must be a whole number
%% in hidden A digit from another script
٣
%% out
400 id must be a whole number
%% in hidden An always-true condition
3 OR 1=1
%% out
400 id must be a whole number
%% in hidden A minus sign
-1
%% out
400 id must be a whole number
%% starter
import re

# Check the whole text with re.fullmatch and [0-9]{1,6}
%% solution
import re
text = input()
print(f"OK {int(text)}" if re.fullmatch(r"[0-9]{1,6}", text) else "400 id must be a whole number")
%% hint
`re.fullmatch(r"[0-9]{1,6}", text)` matches only when the whole text is one to six ordinary digits. `\d` would also accept digits from other writing systems.
%% hint
`int(text)` drops the leading zeros: `int("000042")` is `42`.
%% end

%% level l3 | Spot the probe
Read one line from the web server's access log. Decode it, and if the decoded line contains a single quote, `--`, or the words `union`, `select` or `sqlmap` in any capitals, print `ALERT` and the IP address (the first word of the line). Otherwise print `OK`.

Some alerts will be false alarms, such as a customer searching for `Mama's Kitchen`. That is why a person reviews them.
%% config
mode: io
par: 7
%% in The sqlmap request
203.0.113.45 - - [12/Mar/2026:09:04:01 +0100] "GET /api/products?id=3%27%20OR%20%271%27=%271 HTTP/1.1" 500 431 "-" "sqlmap/1.8"
%% out
ALERT 203.0.113.45
%% in A customer browsing
10.10.0.9 - - [12/Mar/2026:09:01:15 +0100] "GET /products?category=rice HTTP/1.1" 200 7340 "-" "Mozilla/5.0 (Android 14)"
%% out
OK
%% in hidden Mixed capitals
198.51.100.77 - - [12/Mar/2026:09:12:40 +0100] "GET /api/products?id=3%20uNiOn%20sElEcT%20name,price%20FROM%20products HTTP/1.1" 500 431 "-" "Mozilla/5.0 (Windows NT 10.0)"
%% out
ALERT 198.51.100.77
%% in hidden The home page
10.10.0.7 - - [12/Mar/2026:09:00:02 +0100] "GET / HTTP/1.1" 200 5120 "-" "Mozilla/5.0 (X11; Linux x86_64)"
%% out
OK
%% in hidden A login bypass attempt
203.0.113.46 - - [12/Mar/2026:09:13:05 +0100] "GET /login?user=tunde%27%20-- HTTP/1.1" 200 3011 "-" "curl/8.5.0"
%% out
ALERT 203.0.113.46
%% in hidden Only the tool's name
10.10.0.12 - - [12/Mar/2026:09:14:00 +0100] "GET /products?category=oil HTTP/1.1" 200 2210 "-" "sqlmap/1.8"
%% out
ALERT 10.10.0.12
%% in hidden A false alarm
10.10.0.9 - - [12/Mar/2026:09:15:31 +0100] "GET /search?q=Mama%27s%20Kitchen HTTP/1.1" 200 1893 "-" "Mozilla/5.0 (Android 14)"
%% out
ALERT 10.10.0.9
%% starter
from urllib.parse import unquote

# Decode the line, lower-case it, and look for the warning signs
%% solution
from urllib.parse import unquote
line = input()
text = unquote(line).lower()
if any(sign in text for sign in ["'", "--", "union", "select", "sqlmap"]):
    print("ALERT", line.split()[0])
else:
    print("OK")
%% hint
Decode first, then lower-case: `unquote(line).lower()`. An encoded quote, `%27`, only becomes `'` after decoding.
%% hint
`any(sign in text for sign in signs)` is `True` as soon as one sign is found, and `line.split()[0]` is the IP address.
%% end

%% level l4 | A safe lookup
Write a function `find_product(con, product_id)` that returns the `(name, price)` tuple for that id, or `None` if there is none. Each test gives you a fresh copy of the shop's database from `shop()`, and some ids are attacks.
%% config
mode: function
function: find_product
par: 2
%% prelude
import sqlite3, hashlib
PRODUCTS = [
    (1, "Ofada rice (5 kg)", "rice", 9500),
    (2, "Honey beans (2 kg)", "beans", 4200),
    (3, "Yellow garri (5 kg)", "garri", 6800),
    (4, "Basmati rice (5 kg)", "rice", 12500),
    (5, "Mama's Kitchen palm oil (1 L)", "oil", 3100),
    (6, "Groundnut oil (1 L)", "oil", 3600),
]
def h(text):
    return hashlib.sha256(text.encode()).hexdigest()
def shop():
    con = sqlite3.connect(":memory:")
    con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, category TEXT, price INTEGER)")
    con.executemany("INSERT INTO products VALUES (?, ?, ?, ?)", PRODUCTS)
    con.execute("CREATE TABLE users (username TEXT, password_hash TEXT)")
    con.executemany("INSERT INTO users VALUES (?, ?)", [("tunde", h("Garri&Beans#2026")), ("chidi", h("correct horse staple"))])
    return con
%% call Product 3
find_product(shop(), "3")
%% returns
("Yellow garri (5 kg)", 6800)
%% call An apostrophe in the name
find_product(shop(), "5")
%% returns
("Mama's Kitchen palm oil (1 L)", 3100)
%% call hidden An always-true condition
find_product(shop(), "3 OR 1=1")
%% returns
None
%% call hidden A stray quote
find_product(shop(), "3'")
%% returns
None
%% call hidden A UNION aimed at the users table
find_product(shop(), "0 UNION SELECT username, password_hash FROM users")
%% returns
None
%% call hidden No such product
find_product(shop(), "99")
%% returns
None
%% starter
def find_product(con, product_id):
    # One query with a ? placeholder; .fetchone() gives a row or None
    pass
%% solution
def find_product(con, product_id):
    return con.execute("SELECT name, price FROM products WHERE id = ?", (product_id,)).fetchone()
%% hint
The query text is fixed: `"SELECT name, price FROM products WHERE id = ?"`. The id travels separately in `(product_id,)`.
%% hint
`.fetchone()` returns the first row as a tuple, or `None` when nothing matched, which is exactly what this level wants.
%% end

%% level l5 | A login that cannot be talked round
Write a function `login(con, username, password)` that returns `True` only if the `users` table has a row with this username and `h(password)` as its hash. `shop()` and `h()` are ready for you.
%% config
mode: function
function: login
par: 4
%% prelude
import sqlite3, hashlib
PRODUCTS = [
    (1, "Ofada rice (5 kg)", "rice", 9500),
    (2, "Honey beans (2 kg)", "beans", 4200),
    (3, "Yellow garri (5 kg)", "garri", 6800),
    (4, "Basmati rice (5 kg)", "rice", 12500),
    (5, "Mama's Kitchen palm oil (1 L)", "oil", 3100),
    (6, "Groundnut oil (1 L)", "oil", 3600),
]
def h(text):
    return hashlib.sha256(text.encode()).hexdigest()
def shop():
    con = sqlite3.connect(":memory:")
    con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, category TEXT, price INTEGER)")
    con.executemany("INSERT INTO products VALUES (?, ?, ?, ?)", PRODUCTS)
    con.execute("CREATE TABLE users (username TEXT, password_hash TEXT)")
    con.executemany("INSERT INTO users VALUES (?, ?)", [("tunde", h("Garri&Beans#2026")), ("chidi", h("correct horse staple"))])
    return con
%% call The right password
login(shop(), "tunde", "Garri&Beans#2026")
%% returns
True
%% call A wrong password
login(shop(), "tunde", "wrong guess")
%% returns
False
%% call hidden The comment trick
login(shop(), "tunde' --", "anything")
%% returns
False
%% call hidden The always-true trick
login(shop(), "' OR '1'='1' --", "anything")
%% returns
False
%% call hidden Chidi's account
login(shop(), "chidi", "correct horse staple")
%% returns
True
%% call hidden An apostrophe, no error
login(shop(), "o'neil", "anything")
%% returns
False
%% call hidden Capitals matter
login(shop(), "TUNDE", "Garri&Beans#2026")
%% returns
False
%% starter
def login(con, username, password):
    # Two placeholders: one for the username, one for the hash
    pass
%% solution
def login(con, username, password):
    row = con.execute("SELECT username FROM users WHERE username = ? AND password_hash = ?",
                      (username, h(password))).fetchone()
    return row is not None
%% hint
`WHERE username = ? AND password_hash = ?` with the values `(username, h(password))`, in that order.
%% hint
`.fetchone()` gives `None` when no row matched, so return `row is not None`.
%% end

%% level l6 | Sort by allowlist
Write a function `list_products(con, sort)` that returns all product names as a list, ordered by the `ORDER BY` text that the dictionary `SORTS` gives for `sort`. Anything not in `SORTS` sorts by `name`. Placeholders cannot hold column names, so the allowlist is the only safe way.
%% config
mode: function
function: list_products
par: 4
%% prelude
import sqlite3, hashlib
PRODUCTS = [
    (1, "Ofada rice (5 kg)", "rice", 9500),
    (2, "Honey beans (2 kg)", "beans", 4200),
    (3, "Yellow garri (5 kg)", "garri", 6800),
    (4, "Basmati rice (5 kg)", "rice", 12500),
    (5, "Mama's Kitchen palm oil (1 L)", "oil", 3100),
    (6, "Groundnut oil (1 L)", "oil", 3600),
]
def h(text):
    return hashlib.sha256(text.encode()).hexdigest()
def shop():
    con = sqlite3.connect(":memory:")
    con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, category TEXT, price INTEGER)")
    con.executemany("INSERT INTO products VALUES (?, ?, ?, ?)", PRODUCTS)
    con.execute("CREATE TABLE users (username TEXT, password_hash TEXT)")
    con.executemany("INSERT INTO users VALUES (?, ?)", [("tunde", h("Garri&Beans#2026")), ("chidi", h("correct horse staple"))])
    return con
SORTS = {"name": "name", "price": "price", "price_desc": "price DESC", "newest": "id DESC"}
%% call Cheapest first
list_products(shop(), "price")
%% returns
["Mama's Kitchen palm oil (1 L)", "Groundnut oil (1 L)", "Honey beans (2 kg)", "Yellow garri (5 kg)", "Ofada rice (5 kg)", "Basmati rice (5 kg)"]
%% call Newest first
list_products(shop(), "newest")
%% returns
["Groundnut oil (1 L)", "Mama's Kitchen palm oil (1 L)", "Basmati rice (5 kg)", "Yellow garri (5 kg)", "Honey beans (2 kg)", "Ofada rice (5 kg)"]
%% call hidden A second statement
list_products(shop(), "price; DROP TABLE products")
%% returns
["Basmati rice (5 kg)", "Groundnut oil (1 L)", "Honey beans (2 kg)", "Mama's Kitchen palm oil (1 L)", "Ofada rice (5 kg)", "Yellow garri (5 kg)"]
%% call hidden Not an exact key
list_products(shop(), "PRICE")
%% returns
["Basmati rice (5 kg)", "Groundnut oil (1 L)", "Honey beans (2 kg)", "Mama's Kitchen palm oil (1 L)", "Ofada rice (5 kg)", "Yellow garri (5 kg)"]
%% call hidden No choice at all
list_products(shop(), "")
%% returns
["Basmati rice (5 kg)", "Groundnut oil (1 L)", "Honey beans (2 kg)", "Mama's Kitchen palm oil (1 L)", "Ofada rice (5 kg)", "Yellow garri (5 kg)"]
%% call hidden Dearest first
list_products(shop(), "price_desc")
%% returns
["Basmati rice (5 kg)", "Ofada rice (5 kg)", "Yellow garri (5 kg)", "Honey beans (2 kg)", "Groundnut oil (1 L)", "Mama's Kitchen palm oil (1 L)"]
%% starter
def list_products(con, sort):
    # Pick the ORDER BY text from SORTS (default "name"), then collect the names
    pass
%% solution
def list_products(con, sort):
    order = SORTS.get(sort, "name")
    rows = con.execute(f"SELECT name FROM products ORDER BY {order}")
    return [row[0] for row in rows]
%% hint
`SORTS.get(sort, "name")` returns the allowed text, or `"name"` for anything else, including `"PRICE"` and attacks.
%% hint
The f-string is safe here only because `order` came from your dictionary. Collect the names with `[row[0] for row in rows]`.
%% end

%% level l7 | Stay in the folder
Write a function `safe_path(base, name)` that joins a folder and a requested file name, works out the final path, and returns it only if it is **inside** the folder. Return `None` for anything that escapes the folder, and for the folder itself.
%% config
mode: function
function: safe_path
par: 6
%% call An invoice
safe_path("/srv/invoices", "INV-1042.pdf")
%% returns
"/srv/invoices/INV-1042.pdf"
%% call Climbing out
safe_path("/srv/invoices", "../../etc/passwd")
%% returns
None
%% call hidden An absolute path
safe_path("/srv/invoices", "/etc/passwd")
%% returns
None
%% call hidden A subfolder
safe_path("/srv/invoices", "2026/INV-1050.pdf")
%% returns
"/srv/invoices/2026/INV-1050.pdf"
%% call hidden Down and back up, still inside
safe_path("/srv/invoices", "2026/../INV-1042.pdf")
%% returns
"/srv/invoices/INV-1042.pdf"
%% call hidden A neighbour with a similar name
safe_path("/srv/invoices", "../invoices-old/INV-0001.pdf")
%% returns
None
%% call hidden The folder itself
safe_path("/srv/invoices", ".")
%% returns
None
%% starter
import os

def safe_path(base, name):
    # Join, normalise, then check the result is inside base
    pass
%% solution
import os
def safe_path(base, name):
    full = os.path.normpath(os.path.join(base, name))
    if full != base and os.path.commonpath([base, full]) == base:
        return full
    return None
%% hint
`os.path.normpath(os.path.join(base, name))` gives the final path with every `..` worked out.
%% hint
`os.path.commonpath([base, full]) == base` means the file is inside the folder. `startswith()` is not enough: `/srv/invoices-old` starts with `/srv/invoices`.
%% end

%% level l8 | Boss: the safe product API
Write a function `handle(con, params)` that answers a request to `/api/products` and returns a `(status, body)` tuple. `params` is a dictionary of the decoded query values.

- **With an `"id"`**: if it is not 1 to 6 of the digits 0 to 9, return `(400, {"error": "id must be a whole number"})`. If no product has it, return `(404, {"error": "no product with that id"})`. Otherwise return `(200, {"id": 3, "name": "...", "price_naira": 6800})`.
- **Without an `"id"`**: list products. If there is a `"category"` that is not in `CATEGORIES`, return `(400, {"error": "unknown category"})`. Otherwise return `(200, {"products": [names]})`: only that category if one was given, ordered by `SORTS` (default `"name"`, as in level 6).

Use placeholders for every value.
%% config
mode: function
function: handle
par: 18
%% prelude
import sqlite3, hashlib
PRODUCTS = [
    (1, "Ofada rice (5 kg)", "rice", 9500),
    (2, "Honey beans (2 kg)", "beans", 4200),
    (3, "Yellow garri (5 kg)", "garri", 6800),
    (4, "Basmati rice (5 kg)", "rice", 12500),
    (5, "Mama's Kitchen palm oil (1 L)", "oil", 3100),
    (6, "Groundnut oil (1 L)", "oil", 3600),
]
def h(text):
    return hashlib.sha256(text.encode()).hexdigest()
def shop():
    con = sqlite3.connect(":memory:")
    con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, category TEXT, price INTEGER)")
    con.executemany("INSERT INTO products VALUES (?, ?, ?, ?)", PRODUCTS)
    con.execute("CREATE TABLE users (username TEXT, password_hash TEXT)")
    con.executemany("INSERT INTO users VALUES (?, ?)", [("tunde", h("Garri&Beans#2026")), ("chidi", h("correct horse staple"))])
    return con
SORTS = {"name": "name", "price": "price", "price_desc": "price DESC", "newest": "id DESC"}
CATEGORIES = {"rice", "beans", "garri", "oil"}
%% call One product
handle(shop(), {"id": "3"})
%% returns
(200, {"id": 3, "name": "Yellow garri (5 kg)", "price_naira": 6800})
%% call Rice, cheapest first
handle(shop(), {"category": "rice", "sort": "price"})
%% returns
(200, {"products": ["Ofada rice (5 kg)", "Basmati rice (5 kg)"]})
%% call The attacker's probe
handle(shop(), {"id": "3 OR 1=1"})
%% returns
(400, {"error": "id must be a whole number"})
%% call hidden No such product
handle(shop(), {"id": "99"})
%% returns
(404, {"error": "no product with that id"})
%% call hidden An injection in the category
handle(shop(), {"category": "rice' OR '1'='1"})
%% returns
(400, {"error": "unknown category"})
%% call hidden An injection in the sort order
handle(shop(), {"sort": "price; DROP TABLE products"})
%% returns
(200, {"products": ["Basmati rice (5 kg)", "Groundnut oil (1 L)", "Honey beans (2 kg)", "Mama's Kitchen palm oil (1 L)", "Ofada rice (5 kg)", "Yellow garri (5 kg)"]})
%% call hidden No parameters
handle(shop(), {})
%% returns
(200, {"products": ["Basmati rice (5 kg)", "Groundnut oil (1 L)", "Honey beans (2 kg)", "Mama's Kitchen palm oil (1 L)", "Ofada rice (5 kg)", "Yellow garri (5 kg)"]})
%% call hidden An id wins over a sort
handle(shop(), {"id": "5", "sort": "price"})
%% returns
(200, {"id": 5, "name": "Mama's Kitchen palm oil (1 L)", "price_naira": 3100})
%% call hidden Oil, dearest first
handle(shop(), {"category": "oil", "sort": "price_desc"})
%% returns
(200, {"products": ["Groundnut oil (1 L)", "Mama's Kitchen palm oil (1 L)"]})
%% call hidden A digit from another script
handle(shop(), {"id": "٣"})
%% returns
(400, {"error": "id must be a whole number"})
%% starter
import re

def handle(con, params):
    # 1. If there is an "id": check its shape, look it up with a placeholder, return 400, 404 or 200
    # 2. Otherwise: check the category against CATEGORIES, pick the sort from SORTS,
    #    and list the names (with WHERE category = ? only when a category was given)
    pass
%% solution
import re
def handle(con, params):
    if "id" in params:
        if not re.fullmatch(r"[0-9]{1,6}", params["id"]):
            return 400, {"error": "id must be a whole number"}
        row = con.execute("SELECT id, name, price FROM products WHERE id = ?", (int(params["id"]),)).fetchone()
        if row is None:
            return 404, {"error": "no product with that id"}
        return 200, {"id": row[0], "name": row[1], "price_naira": row[2]}
    category = params.get("category")
    if category is not None and category not in CATEGORIES:
        return 400, {"error": "unknown category"}
    order = SORTS.get(params.get("sort"), "name")
    if category is None:
        rows = con.execute(f"SELECT name FROM products ORDER BY {order}")
    else:
        rows = con.execute(f"SELECT name FROM products WHERE category = ? ORDER BY {order}", (category,))
    return 200, {"products": [row[0] for row in rows]}
%% hint
Handle the `"id"` case first and `return` from inside it, so the listing code below only runs when there is no id. Your level 2 and level 4 code is most of it.
%% hint
`params.get("category")` is `None` when no category was sent. Refuse a category only when one was sent and it is not in `CATEGORIES`.
%% hint
Build two queries: one without `WHERE` for all products, one with `WHERE category = ?` and `(category,)`. Both end with the `ORDER BY` text from `SORTS`.
%% end
