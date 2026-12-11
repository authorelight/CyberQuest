---
title: "Web Injection and SQL Injection Defence: module quiz"
pass: 70
---
Twelve questions on the whole module: how injection works, placeholders, commands, paths and logs, and the layers around the fix. Several show a short program; work out what each line does before you answer.

%% question q1 | choice
What is injection?
%% choice
A way of guessing passwords by trying thousands of them quickly
%% choice correct
Outside text glued into instructions for an interpreter, so that data is read as code
%% choice
A virus that a visitor uploads to a website through a form
%% choice
Any request that makes a web server answer with status 500
%% explain
Injection happens when a program builds instructions (an SQL query, a shell command, a path, a log line) by gluing in text from outside. The interpreter receives one piece of text and cannot tell which part is data. Password guessing is a different attack, and a 500 error is only a symptom that sometimes points to injection.
%% end

%% question q2 | predict
What does this program print?

```python
product_id = "3 OR 1=1"
query = f"SELECT name FROM products WHERE id = {product_id}"
print(query)
```
%% answer
SELECT name FROM products WHERE id = 3 OR 1=1
%% explain
The f-string pastes the visitor's text into the query, so the condition becomes `id = 3 OR 1=1`. Because `1=1` is always true, a database would return every row instead of product 3.
%% end

%% question q3 | multi
Select every sign in a web log that suggests SQL injection probing.
%% choice correct
`%27` (a single quote) in a query string, answered with status 500
%% choice correct
The user agent `sqlmap/1.8`
%% choice correct
`UNION%20SELECT` in a request for a product page
%% choice
`GET /products?category=rice` answered with status 200
%% choice
`POST /cart/add` answered with status 302
%% explain
A quote followed by a server error shows input reaching the query, sqlmap is a tool built for SQL injection, and `UNION SELECT` is how attackers read other tables. Browsing a category and adding to a cart are what customers do every day.
%% end

%% question q4 | fill
Fill in the blank so the value travels separately from the query and the program prints `[(6800,)]`.

```python
import sqlite3
con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER, price INTEGER)")
con.execute("INSERT INTO products VALUES (3, 6800)")
pid = "3"
print(con.execute("SELECT price FROM products WHERE id = ?", ___).fetchall())
```
%% answer
(pid,)|[pid]|(pid, )
%% expected
[(6800,)]
%% explain
The parameters go in a tuple or list after the query. A tuple with one item needs a trailing comma, `(pid,)`; without it, `(pid)` is only a string in brackets.
%% end

%% question q5 | predict
What does this program print?

```python
import sqlite3
con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER, name TEXT)")
con.execute("INSERT INTO products VALUES (3, 'Yellow garri')")
rows = con.execute("SELECT name FROM products WHERE id = ?", ("3 OR 1=1",)).fetchall()
print(len(rows))
```
%% answer
0
%% explain
With a placeholder, the whole string `"3 OR 1=1"` is one value. No product has that id, so there are no rows. The same text glued into the query would have returned every row.
%% end

%% question q6 | choice
Chidi writes `ORDER BY ?` and passes the visitor's choice of column as a parameter. What happens?
%% choice
The products are sorted by the chosen column, safely
%% choice correct
Nothing is sorted, because a placeholder holds a value, not a column name; an allowlist of column names is the fix
%% choice
The database raises an error, so the visitor sees a 500 page
%% choice
The query becomes injectable, because placeholders do not work after `ORDER BY`
%% explain
A placeholder turns `"price"` into a piece of text, so every row is sorted by the same text and the order does not change. There is no error, which is why this bug survives. Pick the `ORDER BY` text from your own dictionary, using the visitor's choice only as the key.
%% end

%% question q7 | multi
`host` comes from a web form. Select every call that cannot be used for command injection.
%% choice correct
`subprocess.run(["ping", "-c", "1", host], timeout=5)`
%% choice
`os.system("ping -c 1 " + host)`
%% choice
`subprocess.run(f"ping -c 1 {host}", shell=True)`
%% choice correct
`subprocess.run(["ping", "-c", "1", DEVICES[name]])`, where `name` must be a key of the `DEVICES` menu
%% choice
`os.popen("nslookup " + host).read()`
%% explain
A list of arguments starts the program without a shell, so `;` and `&&` are only characters. Picking the address from your own menu is safer still. `os.system()`, `shell=True` and `os.popen()` all hand one line of text to the shell.
%% end

%% question q8 | predict
What does this program print?

```python
import os
print(os.path.normpath(os.path.join("/srv/invoices", "../../etc/passwd")))
```
%% answer
/etc/passwd
%% explain
Each `..` climbs one folder: from `/srv/invoices` to `/srv`, then to `/`. The final path is outside the invoices folder, which is path traversal. A safe download checks the final path with `os.path.commonpath()` or builds the file name itself.
%% end

%% question q9 | order
Put the lines in order so the program stores a product with an apostrophe and prints `Mama's Kitchen palm oil`. One line does not belong.
%% lines
import sqlite3
con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER, name TEXT)")
con.execute("INSERT INTO products VALUES (?, ?)", (5, "Mama's Kitchen palm oil"))
print(con.execute("SELECT name FROM products WHERE id = ?", (5,)).fetchone()[0])
%% distractors
con.execute("INSERT INTO products VALUES (5, 'Mama's Kitchen palm oil')")
%% expected
Mama's Kitchen palm oil
%% explain
The database must exist before the table, and the table before the insert. The distractor writes the name inside the SQL text, where the apostrophe ends the quoted value early and causes a syntax error. Placeholders store the name exactly as it is.
%% end

%% question q10 | fill
Fill in the blank with the `re` function that checks the **whole** text, so the program prints the two lines below.

```python
import re
for text in ["42", "42 OR 1=1"]:
    print(text, bool(re.___(r"[0-9]{1,6}", text)))
```
%% answer
fullmatch
%% expected
42 True
42 OR 1=1 False
%% explain
`re.fullmatch()` succeeds only when the entire text fits the pattern. `re.match()` checks only the start and `re.search()` looks anywhere, so both would accept `42 OR 1=1` because it begins with digits.
%% end

%% question q11 | choice
Why is an allowlist stronger than a blocklist for checking a product id?
%% choice
An allowlist runs faster, so it can check more requests
%% choice
A blocklist cannot be written in Python
%% choice correct
It describes the one acceptable shape, so every spelling of an attack is refused without anyone listing it
%% choice
An allowlist hides the error message from the attacker
%% explain
Attackers can write the same attack in endless ways: extra spaces, comments inside words, other keywords. A blocklist must predict them all; an allowlist only has to describe what an id looks like, and refuses everything else.
%% end

%% question q12 | multi
Select every item that belongs in the fix plan for the shop's product page.
%% choice correct
Deploy the placeholder code to the live shop and retest it with the same probes
%% choice correct
Give the shop a database account that can only read what the pages need, and replace the password leaked in `.env`
%% choice correct
Show visitors a generic error with a reference number and keep the details in a private log
%% choice
Block the address `203.0.113.45` and close the finding
%% choice
Rename `/api/products` to a secret address so attackers cannot find it
%% explain
The fix, least privilege, a new password and generic errors each remove or limit the problem. Blocking one address does nothing about the next one, and a renamed page is found again through the site's own links and requests.
%% end
