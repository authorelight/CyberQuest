---
title: When Data Becomes Code
---
On Monday morning Chidi is in a good mood. "I read your notes about the attacker," he says. "They tried SQL injection on the product page, but the server answered with errors. The attack failed. We are fine."

Tunde turns to you. "Is he right?"

To answer, you need to know what those requests were trying to do, why the shop answered with errors, and what the errors gave away. That is this lesson. By the end you will have watched an injection attack work on a practice copy of the shop's database, and you will understand the single mistake behind every kind of injection.

## Two strange requests

Start with the evidence. The attacker's tool left two lines in the web server's log.

```shell sim label="Analyst workstation"
grep sqlmap evidence/access.log
```

The end of each line, `sqlmap/1.8`, names the tool. **sqlmap** is a free program that finds and exploits SQL injection automatically. Penetration testers use it with permission; criminals use it without.

The requests look scrambled because a web address cannot contain spaces, quote marks and some other characters. Browsers and tools replace each one with `%` and a two-character code, which is called **URL encoding**: `%20` is a space and `%27` is a single quote, `'`. Python can turn them back.

```python run
from urllib.parse import unquote

for value in ["3%27%20OR%20%271%27=%271",
              "3%20UNION%20SELECT%20username,password%20FROM%20users"]:
    print(unquote(value))
```

`unquote()` comes from `urllib.parse`, Python's toolbox for web addresses, and it reverses URL encoding. Now the requests are readable, and they are strange: where the page expects a product number such as `3`, the attacker sent pieces of a language. That language is SQL.

## A database in five minutes

Most websites keep their information in a **database**: a program that stores tables, rather like spreadsheets, and answers questions about them. TundeMart's products table has one row per product and a column each for the number (`id`), the name and the price.

You ask a database questions in **SQL** (Structured Query Language). A question is called a **query**, and it reads almost like English:

```sql
SELECT name, price FROM products WHERE id = 3
```

"Give me the name and price from the products table, for the row whose id is 3." `SELECT` lists the columns you want, `FROM` names the table and `WHERE` sets a condition that rows must meet.

Python comes with a small database engine called **SQLite**, so you can build a practice copy of the shop's table right here.

```python run
import sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER)")
con.executemany("INSERT INTO products VALUES (?, ?, ?)", [
    (1, "Ofada rice (5 kg)", 9500),
    (2, "Honey beans (2 kg)", 4200),
    (3, "Yellow garri (5 kg)", 6800),
])
print(con.execute("SELECT name, price FROM products WHERE id = 3").fetchall())
```

`sqlite3.connect(":memory:")` creates a database that lives in memory and disappears when the program ends. `con.execute()` sends one SQL statement, `executemany()` sends the same statement once for each row in a list, and `.fetchall()` collects the answer as a list of tuples, one per row. The `?` marks in the insert matter a great deal, and the next lesson is about them.

## Gluing text into a query

The product page takes the id from the web address and must put it into the query. Chidi's code does it by gluing text together, like this function:

```python run
import sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER)")
con.executemany("INSERT INTO products VALUES (?, ?, ?)", [
    (1, "Ofada rice (5 kg)", 9500),
    (2, "Honey beans (2 kg)", 4200),
    (3, "Yellow garri (5 kg)", 6800),
])

def unsafe_lookup(product_id):
    query = f"SELECT name, price FROM products WHERE id = {product_id}"
    print("Query:", query)
    return con.execute(query).fetchall()

print(unsafe_lookup("3"))
print(unsafe_lookup("3 OR 1=1"))
```

With `3`, the query is what Chidi intended. With `3 OR 1=1`, the visitor's text adds a condition of its own. `1=1` is always true, so every row passes, and the database returns the whole table.

This is **injection**: the visitor's text was meant to be **data** (a product number) but became part of the **code** (the query). The database is not broken. It receives one piece of text and cannot know which part Chidi typed and which part came from a stranger on the internet.

Think of a withdrawal slip that says "Pay ________ the sum of ₦5,000", handed to a cashier who does exactly what the slip says. A customer writes "Ade. Also pay Ade ₦500,000" in the blank. Nothing on the slip shows where the printed form ends and the handwriting begins. Banks avoid this with separate boxes: whatever is written in the name box is a name and nothing more. Databases offer the same kind of boxes, and you will use them in the next lesson. The comparison has one limit: a cashier might notice something odd, but a database never does.

%% question q-inj-why | choice
Why can't the database tell the attacker's text apart from Chidi's query?
%% choice
The database is out of date and needs a security update
%% choice correct
The program glued both into one piece of text before sending it, so the database receives a single query
%% choice
The attacker's text was URL encoded, which hides it from the database
%% choice
Databases ignore quote marks unless they are sent by an administrator
%% explain
By the time the query reaches the database, Chidi's part and the visitor's part are one string, and nothing marks where one ends. Updating the database would not help, because the database is doing exactly what the text asks. The URL encoding was removed by the web server before the code ran. The fix is in the code that builds the query.
%% end

## Breaking out of quotes

Numbers sit in a query as they are, but text values sit inside single quotes: `WHERE name = 'Honey beans (2 kg)'`. A single quote in the visitor's text therefore ends the text value early, and whatever follows is read as SQL.

```python run
import sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER)")
con.executemany("INSERT INTO products VALUES (?, ?, ?)", [
    (1, "Ofada rice (5 kg)", 9500),
    (5, "Mama's Kitchen palm oil (1 L)", 3100),
])

def unsafe_search(name):
    query = f"SELECT id, price FROM products WHERE name = '{name}'"
    print("Query:", query)
    try:
        return con.execute(query).fetchall()
    except sqlite3.OperationalError as error:
        return f"Database error: {error}"

print(unsafe_search("Ofada rice (5 kg)"))
print(unsafe_search("Mama's Kitchen palm oil (1 L)"))
print(unsafe_search("x' OR '1'='1"))
```

`try` runs the indented code, and if it fails with the kind of error named after `except`, Python runs the `except` part instead of stopping. Look at the three results. An ordinary product name breaks the query, because the apostrophe in "Mama's" closes the text. The attacker's input closes the text on purpose, adds `OR '1'='1'`, and gets every row. So injection bugs also break the page for honest customers with apostrophes in their names or addresses.

Now look at the live shop. The first request is normal. The second adds a single quote to the id, which is the first thing a tester (or sqlmap) tries. The third adds an always-true condition; `%20` is a space.

```shell sim label="Analyst workstation"
curl http://shop.tundemart.internal/api/products?id=3
curl -i "http://shop.tundemart.internal/api/products?id=3'"
curl "http://shop.tundemart.internal/api/products?id=3%20OR%201=1"
```

The quote breaks the query, and the shop replies with status 500 and the database's own error message. The always-true condition is worse: you asked for product 3 and received product 1, the first row of the table, because the condition matched every row. That proves the visitor's text is running as SQL. A tester stops here, with a harmless proof, and writes it up.

%% redteam What an error message gives away
To an attacker, an SQL error is good news. It confirms that input reaches the query, names the database (MySQL here) and often shows part of the query. sqlmap uses each error to adjust its next attempt and may send hundreds of requests until one fits. The two errors in TundeMart's log are the start of an attack, not the end.
%% end

## Comments and UNION

Two more pieces of SQL explain the attacker's requests. Two dashes, `--`, start a **comment**: the database ignores the rest of the line. An attacker can use a comment to cut off the end of Chidi's query, such as a password check.

```python run
import sqlite3, hashlib

def h(text):
    return hashlib.sha256(text.encode()).hexdigest()

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE users (username TEXT, password_hash TEXT)")
con.executemany("INSERT INTO users VALUES (?, ?)", [
    ("tunde", h("Garri&Beans#2026")),
    ("chidi", h("correct horse staple")),
])

def unsafe_login(username, password):
    query = (f"SELECT username FROM users WHERE username = '{username}' "
             f"AND password_hash = '{h(password)}'")
    print("Query:", query)
    return con.execute(query).fetchall()

print(unsafe_login("tunde", "wrong guess"))
print(unsafe_login("tunde' --", "wrong guess"))
```

`hashlib.sha256()` is the hash function from Module 6: the table stores a hash of each password, never the password itself. That does not help here. The username `tunde' --` closes the text, and the comment removes the password check, so the login succeeds with a wrong password.

The attacker's second request used **UNION**, which glues the answers of a second query onto the first. If the columns line up, the second query can read any table the database account is allowed to read.

```python run
import sqlite3, hashlib

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER)")
con.execute("CREATE TABLE users (username TEXT, password_hash TEXT)")
con.execute("INSERT INTO products VALUES (3, 'Yellow garri (5 kg)', 6800)")
con.executemany("INSERT INTO users VALUES (?, ?)", [
    ("tunde", hashlib.sha256(b"Garri&Beans#2026").hexdigest()),
    ("chidi", hashlib.sha256(b"correct horse staple").hexdigest()),
])

product_id = "3 UNION SELECT username, password_hash FROM users"
query = f"SELECT name, price FROM products WHERE id = {product_id}"
for row in con.execute(query):
    print(row)
```

The product page now lists usernames and password hashes, which an attacker can try to crack offline, as you did in Module 6. The log does not show why the shop's version of this request failed: perhaps there is no column called `password`, or the number of columns did not match. Either way, each error taught the tool something.

So, is Chidi right? Both responses in the log were 431 bytes, the size of an error message, so those two requests returned no data. But the page is injectable, and the attacker now knows it. The honest answer for Tunde is: "We were lucky, and this must be fixed now."

%% question q-inj-decode | predict
A request in the log contains `user=tunde%27%20--`. What does this program print?

```python
from urllib.parse import unquote
print(unquote("tunde%27%20--"))
```
%% answer
tunde' --
%% explain
`%27` is a single quote and `%20` is a space, so the value is `tunde' --`: a username, a quote that closes the text value early and a comment that removes the rest of the query. Seeing it decoded tells you this was a login bypass attempt, not a mistyped name.
%% end

## One mistake, many places

The same mistake appears wherever a program builds instructions for an interpreter by gluing in text from outside: SQL for databases, commands for the operating system's shell, HTML and JavaScript for browsers (Module 10), file paths and even log files. The OWASP Top 10, the best-known list of risks to web applications, ranks Injection fifth in its 2025 edition.

It is old and still common. In October 2015 an attacker used SQL injection, with sqlmap, against old web pages of the British telecoms company TalkTalk and took the personal details of 156,959 customers. The UK's data protection regulator fined TalkTalk £400,000 and noted that two earlier SQL injection attacks on the same pages, in July and September, had gone unnoticed. In 2023 a criminal group used an SQL injection flaw in the file transfer product MOVEit Transfer (CVE-2023-34362) to steal data from more than 2,000 organisations.

%% blueteam Treat probes as an alert
A quote mark or the word `UNION` in a request, followed by a 500 error, is a strong sign of probing. Defenders set alerts for these patterns and look at them the same day. TalkTalk's two earlier attacks were exactly this kind of warning.
%% end

## Your turn

%% exercise ex-inj-decode | Read the requests
Each item in `requests` is the path of a request from a log. Print the part after the `?`, decoded, one per line.

```output
id=3' OR '1'='1
id=3 UNION SELECT username,password FROM users
category=rice
```
%% starter
from urllib.parse import unquote

requests = [
    "/api/products?id=3%27%20OR%20%271%27=%271",
    "/api/products?id=3%20UNION%20SELECT%20username,password%20FROM%20users",
    "/products?category=rice",
]
# Print the decoded part after "?" for each request
%% solution
from urllib.parse import unquote

requests = [
    "/api/products?id=3%27%20OR%20%271%27=%271",
    "/api/products?id=3%20UNION%20SELECT%20username,password%20FROM%20users",
    "/products?category=rice",
]
for request in requests:
    path, query = request.split("?", 1)
    print(unquote(query))
%% tests
expect_output("id=3' OR '1'='1\nid=3 UNION SELECT username,password FROM users\ncategory=rice")
check(calls("unquote"), "decodes with unquote()")
check(calls("split"), "splits each path at the ?")
%% hint
`request.split("?", 1)` cuts the text at the first `?` and gives two pieces: the path and the query.
%% hint
Pass the second piece to `unquote()` and print the result.
%% end

%% exercise ex-inj-suspicious | Flag suspicious input
Write a function `suspicious(value)` that returns `True` if the decoded value contains a single quote, two dashes `--` or a semicolon, or the word `union` or `select` in any mix of capitals. Otherwise it returns `False`.

This is a rule for **alerts**, not a fix: it also flags honest input such as `Mama's Kitchen`, which is why a person reviews the alerts.
%% starter
def suspicious(value):
    # Look for ', --, ; and the words union or select (any capitals)
    pass
%% solution
def suspicious(value):
    lowered = value.lower()
    return any(sign in lowered for sign in ["'", "--", ";", "union", "select"])
%% tests
expect(suspicious("3"), False, "a plain number")
expect(suspicious("3' OR '1'='1"), True, "a quote")
expect(suspicious("3 UnIoN SeLeCt username FROM users"), True, "mixed capitals")
expect(suspicious("tunde --"), True, "a comment")
expect(suspicious("Honey beans"), False, "ordinary text")
expect(suspicious("Mama's Kitchen"), True, "a false alarm is expected")
%% hint
Turn the value into lower case once with `.lower()`, then check each sign with `in`.
%% hint
`any(sign in lowered for sign in signs)` is `True` as soon as one sign is found.
%% end

%% exercise ex-inj-probes | Challenge: probes that reached the database
Write a function `probes(lines)` that takes raw access log lines and returns a list of `"IP decoded-path"` strings for every request that got status **500**, in the order they appear.

In each line, after `split()`, the IP address is item 0, the path is item 6 and the status is item 8.
%% starter
from urllib.parse import unquote

def probes(lines):
    # Keep the requests with status 500, as "IP decoded-path"
    pass
%% solution
from urllib.parse import unquote

def probes(lines):
    found = []
    for line in lines:
        parts = line.split()
        if parts[8] == "500":
            found.append(f"{parts[0]} {unquote(parts[6])}")
    return found
%% tests
LOG = [
    '10.10.0.9 - - [12/Mar/2026:09:01:15 +0100] "GET /products?category=rice HTTP/1.1" 200 7340 "-" "Mozilla/5.0"',
    '203.0.113.45 - - [12/Mar/2026:09:03:11 +0100] "GET /backup.zip HTTP/1.1" 404 162 "-" "curl/8.5.0"',
    '203.0.113.45 - - [12/Mar/2026:09:04:01 +0100] "GET /api/products?id=3%27%20OR%20%271%27=%271 HTTP/1.1" 500 431 "-" "sqlmap/1.8"',
    '203.0.113.45 - - [12/Mar/2026:09:04:02 +0100] "GET /api/products?id=3%20UNION%20SELECT%20username,password%20FROM%20users HTTP/1.1" 500 431 "-" "sqlmap/1.8"',
]
expect(probes(LOG), ["203.0.113.45 /api/products?id=3' OR '1'='1", "203.0.113.45 /api/products?id=3 UNION SELECT username,password FROM users"], "the two sqlmap requests")
expect(probes(LOG[:2]), [], "no errors, no probes")
%% hint
`parts = line.split()` cuts the line at every space. Compare `parts[8]` with the text `"500"`, not the number.
%% hint
Build each result with `f"{parts[0]} {unquote(parts[6])}"` and add it to a list with `.append()`.
%% end

## What you learned

- A **database** stores tables; **SQL** is the language for asking it questions, called **queries** (`SELECT ... FROM ... WHERE ...`).
- **Injection** happens when a program glues outside text into code for an interpreter, so data becomes code. The database receives one string and cannot tell the parts apart.
- A single quote ends a text value early; `OR 1=1` makes a condition always true; `--` cuts off the rest of a query; `UNION` adds the answers of a second query.
- An SQL error in response to a quote, or a different product when you add `OR 1=1`, proves a page is injectable. Errors are a step for the attacker, not a defence.
- Injection is fifth in the OWASP Top 10 (2025) and caused real breaches such as TalkTalk (2015) and MOVEit Transfer (2023).
- In Python, `unquote()` decodes web addresses, `sqlite3` gives you a practice database, and `try`/`except` catches an error so the program can continue.
