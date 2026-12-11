---
title: "Placeholders: Keeping Data in Its Place"
---
Chidi has stopped saying "we are fine". He sends you the code behind the shop's product pages and asks you to review it before he changes anything. "Tell me which lines are dangerous," he says, "and show me what to write instead."

Reading code to find security problems is called a **code review**, and it is one of the cheapest ways to find injection bugs, because the mistake is visible on the page. In this lesson you will review Chidi's file, learn the standard fix (placeholders), meet the one place where placeholders cannot help, and see why a fix only counts once it is live.

## Reading Chidi's code

Here is the file. The web server calls these functions with values taken from the web address. `pymysql` is a Python library for talking to MySQL databases; you will not run this file, only read it.

%% file shop_api.py
# shop_api.py: TundeMart's product API (Chidi, 2024)
# The web server calls these functions with values from the web address.
import os
import pymysql

def db():
    return pymysql.connect(host="db.tundemart.internal", user="shop",
                           password=os.environ["DB_PASSWORD"], database="shop")

def product(product_id):
    cur = db().cursor()
    cur.execute(f"SELECT id, name, price FROM products WHERE id = {product_id}")
    return cur.fetchone()

def search(term):
    cur = db().cursor()
    cur.execute("SELECT id, name FROM products WHERE name LIKE '%" + term + "%'")
    return cur.fetchall()

def orders_for(phone):
    cur = db().cursor()
    cur.execute("SELECT id, total FROM orders WHERE phone = '%s'" % phone)
    return cur.fetchall()

def add_review(product_id, stars, text):
    cur = db().cursor()
    cur.execute("INSERT INTO reviews (product_id, stars, text) VALUES (%s, %s, %s)",
                (product_id, stars, text))
%% end

Every query goes through a method called `execute`, so a reviewer starts by listing those lines.

```python run
for number, line in enumerate(open("shop_api.py"), start=1):
    if ".execute(" in line:
        print(number, line.strip())
```

`enumerate()` counts as it loops, so each line arrives with its number; `start=1` makes the count begin at 1, like an editor's line numbers. Looping over an open file gives one line at a time, and `.strip()` removes the spaces and newline around it.

Three of the four queries glue the visitor's text into the SQL, each in a different way: an f-string on line 12, `+` on line 17 and the `%` operator on line 22. Line 27 is different. The query text ends at the closing quote, and the values follow **separately**, after a comma. That difference is the whole lesson.

```python run
def verdict(line):
    if 'execute(f"' in line:
        return "UNSAFE: an f-string builds the query"
    if '" +' in line:
        return "UNSAFE: + glues text into the query"
    if '" %' in line:
        return "UNSAFE: % fills text into the query"
    return "looks safe: check that the values are passed separately"

for number, line in enumerate(open("shop_api.py"), start=1):
    if ".execute(" in line:
        print(f"line {number}: {verdict(line)}")
```

Rules like these are how automatic code scanners work. Bandit, a free security scanner for Python, has a rule for exactly this pattern (B608: SQL built from strings). A scanner points at suspicious lines quickly; a person still decides what each one means.

## Placeholders: separate boxes for data

The fix is a **parameterised query** (also called a prepared statement). The query text contains **placeholders**, marked `?` in SQLite, where values will go. The values, called **parameters**, are sent separately. The database reads the query first and decides what it will do, with each placeholder as an empty box. Only then does it put the values into the boxes, as values. Whatever a value contains, it can never change the plan, because the plan was made before the value arrived.

```python run
import sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER)")
con.executemany("INSERT INTO products VALUES (?, ?, ?)", [
    (1, "Ofada rice (5 kg)", 9500),
    (2, "Honey beans (2 kg)", 4200),
    (3, "Yellow garri (5 kg)", 6800),
])

def safe_lookup(product_id):
    return con.execute("SELECT name, price FROM products WHERE id = ?",
                       (product_id,)).fetchall()

for attempt in ["3", "3 OR 1=1", "3' OR '1'='1"]:
    print(repr(attempt), "->", safe_lookup(attempt))
```

The honest request still works. The two attacks return nothing: the database compared each whole string with the id column, as one value, and no product has the id `"3 OR 1=1"`.

Notice the comma in `(product_id,)`. The parameters must be a tuple (or list), and a tuple with one item needs a trailing comma. Without it, Python treats the brackets as ordinary grouping and passes a bare string, which sqlite3 reads as one value per character: it happens to work for `"3"` and fails for `"12"`.

%% question q-param-fill | fill
Fill in the blank so the name travels separately from the query.

```python
import sqlite3
con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (name TEXT, price INTEGER)")
con.execute("INSERT INTO products VALUES ('Honey beans (2 kg)', 4200)")
name = "Honey beans (2 kg)"
print(con.execute("SELECT price FROM products WHERE name = ___", (name,)).fetchall())
```
%% answer
?
%% expected
[(4200,)]
%% explain
In SQLite the placeholder is a question mark, written in the query with no quotes around it. The value arrives separately in the tuple `(name,)`. Writing `'?'` with quotes would make it the text "?", not a placeholder.
%% end

## Text, LIKE and many values

Placeholders handle text with quotes in it, which fixes the honest customer's problem too. They also work with `LIKE`, SQL's pattern search, where `%` matches any run of characters.

```python run
import sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER)")
con.executemany("INSERT INTO products VALUES (?, ?, ?)", [
    (1, "Ofada rice (5 kg)", 9500),
    (4, "Basmati rice (5 kg)", 12500),
    (5, "Mama's Kitchen palm oil (1 L)", 3100),
])

def search(term):
    return con.execute("SELECT name FROM products WHERE name LIKE ?",
                       (f"%{term}%",)).fetchall()

print(search("rice"))
print(search("Mama's"))
print(search("x' OR '1'='1"))
```

Here the f-string is fine, because it builds the **value**, not the query: the result still travels in its box. The rule is about the query text, which must never contain outside input.

When a query has several values, named placeholders keep them readable. In SQLite they look like `:low`, and the values come in a dictionary.

```python run
import sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER)")
con.executemany("INSERT INTO products VALUES (?, ?, ?)", [
    (1, "Ofada rice (5 kg)", 9500),
    (2, "Honey beans (2 kg)", 4200),
    (3, "Yellow garri (5 kg)", 6800),
])

budget = {"low": 4000, "high": 7000}
rows = con.execute("SELECT name, price FROM products "
                   "WHERE price BETWEEN :low AND :high ORDER BY price", budget)
for name, price in rows:
    print(f"{name}: ₦{price:,}")
```

`BETWEEN` keeps prices in a range, and `{price:,}` prints the number with a comma every three digits.

## What placeholders cannot do

Placeholders hold **values** only. They cannot hold the name of a table, the name of a column or a keyword such as `DESC`. The shop lets customers sort products, so Chidi might try this:

```python run
import sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER)")
con.executemany("INSERT INTO products VALUES (?, ?, ?)", [
    (1, "Ofada rice (5 kg)", 9500),
    (2, "Honey beans (2 kg)", 4200),
    (3, "Yellow garri (5 kg)", 6800),
])

for sort in ["price", "name"]:
    rows = con.execute("SELECT name FROM products ORDER BY ?", (sort,)).fetchall()
    print(sort, "->", [row[0] for row in rows])
```

No error, and no sorting either. The placeholder made `"price"` a piece of text, so the database sorted every row by the same text and left them in their stored order. A bug like this survives for months because nothing crashes.

The safe answer is an **allowlist**: a fixed list of the choices you accept, written by you. The visitor's text is only used to pick one.

```python run
import sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER)")
con.executemany("INSERT INTO products VALUES (?, ?, ?)", [
    (1, "Ofada rice (5 kg)", 9500),
    (2, "Honey beans (2 kg)", 4200),
    (3, "Yellow garri (5 kg)", 6800),
])

SORTS = {"name": "name", "price": "price", "price_desc": "price DESC"}

def list_products(sort):
    order = SORTS.get(sort, "name")
    rows = con.execute(f"SELECT name FROM products ORDER BY {order}")
    return [row[0] for row in rows]

for sort in ["price", "price_desc", "price; DROP TABLE products"]:
    print(sort, "->", list_products(sort))
```

`SORTS.get(sort, "name")` returns the dictionary's value for `sort`, or `"name"` if the visitor sent anything else. This f-string is safe for one reason only: `order` always comes from your own dictionary, never from the visitor. The attempt to add `DROP TABLE` (an SQL command that deletes a table) is not in the dictionary, so it is treated like any unknown choice.

%% redteam Second-order injection
Attackers also plant text that is stored safely and used unsafely later. A username such as `x' OR '1'='1` saved through a placeholder sits harmlessly in the table, until a monthly report script glues usernames into its own query. Every query needs placeholders, including the ones that only use data already in your database.
%% end

## Other drivers, same idea

Each database library chooses its own placeholder mark, but the idea is the same: query text first, values separately.

| Library | Database | Placeholders |
| --- | --- | --- |
| `sqlite3` (built into Python) | SQLite | `?` or `:name` |
| `pymysql`, `mysqlclient` | MySQL | `%s` or `%(name)s` |
| `psycopg` | PostgreSQL | `%s` or `%(name)s` |

The `%s` placeholder is a trap for beginners, because it looks like Python's `%` operator. The difference is one character: a comma (values passed separately, safe) or a `%` (text glued in by Python first, unsafe). Line 22 of Chidi's file did the gluing:

```python run
phone = "0803' OR '1'='1"
print("SELECT id, total FROM orders WHERE phone = '%s'" % phone)
```

The `%` operator built the finished, injected query before the library ever saw it. The safe version, which you cannot run here because it needs a MySQL server, passes the value after a comma:

```python
cur.execute("SELECT id, total FROM orders WHERE phone = %s", (phone,))
```

Frameworks such as Django and SQLAlchemy use placeholders for you. Their "raw SQL" features (`raw()`, `text()`) bring the risk back if you glue text into them.

%% question q-param-safe | multi
Select every call that keeps the visitor's `term` out of the SQL text.
%% choice correct
`con.execute("SELECT name FROM products WHERE name = ?", (term,))`
%% choice correct
`cur.execute("SELECT name FROM products WHERE name = %s", (term,))` with pymysql
%% choice
`cur.execute("SELECT name FROM products WHERE name = '%s'" % term)`
%% choice
`con.execute(f"SELECT name FROM products WHERE name = '{term}'")`
%% choice correct
`con.execute("SELECT name FROM products WHERE name LIKE ?", ("%" + term + "%",))`
%% explain
The safe calls pass the value separately, after a comma. The `%` operator and the f-string both build the finished query in Python, so the database receives the visitor's text as SQL. Building the value with `+`, as in the LIKE search, is fine: what matters is that the query text itself never contains outside input.
%% end

## A fix only counts when it is live

Chidi admits something: a month ago he rewrote the staging copy of the shop with placeholders, but never copied the change to the live shop. Compare the two with the same probe.

```shell sim label="Analyst workstation"
curl https://staging.tundemart.internal/api/products?id=3
curl "https://staging.tundemart.internal/api/products?id=3%20OR%201=1"
curl "http://shop.tundemart.internal/api/products?id=3%20OR%201=1"
```

Staging answers honest requests normally and refuses the probe; the live shop still returns the wrong product. (Staging's polite "whole number" message comes from an extra check you will build in the last lesson.) A fix that is not deployed protects nobody, which is why the plan in Module 8 ended with re-testing the live system.

%% blueteam Make it a review rule
Agree one rule for the team: every `execute` call uses placeholders, with no f-strings, `+` or `%` in the query text, and table or column names come only from an allowlist. Check it in every code review and let a scanner such as Bandit flag the obvious cases automatically.
%% end

## Your turn

%% exercise ex-param-lookup | A safe product lookup
Write `find_product(con, product_id)` that returns the `(name, price)` tuple for that id, or `None` if there is none. Use a `?` placeholder.

`.fetchone()` returns the first row of the answer as a tuple, or `None` if there are no rows.
%% starter
import sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER)")
con.executemany("INSERT INTO products VALUES (?, ?, ?)", [
    (1, "Ofada rice (5 kg)", 9500),
    (3, "Yellow garri (5 kg)", 6800),
    (5, "Mama's Kitchen palm oil (1 L)", 3100),
])

def find_product(con, product_id):
    # Return (name, price) for this id, or None, using a ? placeholder
    pass
%% solution
import sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER)")
con.executemany("INSERT INTO products VALUES (?, ?, ?)", [
    (1, "Ofada rice (5 kg)", 9500),
    (3, "Yellow garri (5 kg)", 6800),
    (5, "Mama's Kitchen palm oil (1 L)", 3100),
])

def find_product(con, product_id):
    rows = con.execute("SELECT name, price FROM products WHERE id = ?", (product_id,))
    return rows.fetchone()
%% tests
expect(find_product(con, "3"), ("Yellow garri (5 kg)", 6800), "product 3")
expect(find_product(con, "5"), ("Mama's Kitchen palm oil (1 L)", 3100), "a name with an apostrophe")
expect(find_product(con, "3 OR 1=1"), None, "an always-true condition finds nothing")
expect(find_product(con, "3'"), None, "a stray quote is only data")
expect(find_product(con, "9"), None, "no such product")
check(not uses("JoinedStr"), "does not build the query with an f-string")
%% hint
The query is `"SELECT name, price FROM products WHERE id = ?"`, and the value goes in a separate tuple: `(product_id,)`.
%% hint
`con.execute(...)` returns the answer; call `.fetchone()` on it and return the result.
%% end

%% exercise ex-param-login | A login that cannot be talked round
Write `login(con, username, password)` that returns `True` if the `users` table has a row with this username and the hash of this password, and `False` otherwise. Use a placeholder for each value; `h()` makes the hash.
%% starter
import sqlite3, hashlib

def h(text):
    return hashlib.sha256(text.encode()).hexdigest()

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE users (username TEXT, password_hash TEXT)")
con.executemany("INSERT INTO users VALUES (?, ?)", [
    ("tunde", h("Garri&Beans#2026")),
    ("chidi", h("correct horse staple")),
])

def login(con, username, password):
    # True if a row has this username and the hash of this password
    pass
%% solution
import sqlite3, hashlib

def h(text):
    return hashlib.sha256(text.encode()).hexdigest()

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE users (username TEXT, password_hash TEXT)")
con.executemany("INSERT INTO users VALUES (?, ?)", [
    ("tunde", h("Garri&Beans#2026")),
    ("chidi", h("correct horse staple")),
])

def login(con, username, password):
    row = con.execute("SELECT username FROM users WHERE username = ? AND password_hash = ?",
                      (username, h(password))).fetchone()
    return row is not None
%% tests
expect(login(con, "tunde", "Garri&Beans#2026"), True, "the right password")
expect(login(con, "tunde", "wrong guess"), False, "a wrong password")
expect(login(con, "tunde' --", "wrong guess"), False, "the comment trick fails")
expect(login(con, "' OR '1'='1' --", "x"), False, "the always-true trick fails")
expect(login(con, "o'neil", "x"), False, "an apostrophe causes no error")
%% hint
Two placeholders, two values: `WHERE username = ? AND password_hash = ?` with `(username, h(password))`.
%% hint
`.fetchone()` gives `None` when nothing matched, so `return row is not None`.
%% end

%% exercise ex-param-sort | Challenge: sorting by allowlist
Write `list_products(con, sort)` that returns the product names as a list, ordered by the `ORDER BY` text that `SORTS` gives for `sort`. Any choice not in `SORTS` sorts by `name`.
%% starter
import sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER)")
con.executemany("INSERT INTO products VALUES (?, ?, ?)", [
    (1, "Ofada rice (5 kg)", 9500),
    (2, "Honey beans (2 kg)", 4200),
    (3, "Yellow garri (5 kg)", 6800),
    (4, "Basmati rice (5 kg)", 12500),
])

SORTS = {"name": "name", "price": "price", "price_desc": "price DESC"}

def list_products(con, sort):
    # Pick the ORDER BY text from SORTS (default "name") and return the names
    pass
%% solution
import sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER)")
con.executemany("INSERT INTO products VALUES (?, ?, ?)", [
    (1, "Ofada rice (5 kg)", 9500),
    (2, "Honey beans (2 kg)", 4200),
    (3, "Yellow garri (5 kg)", 6800),
    (4, "Basmati rice (5 kg)", 12500),
])

SORTS = {"name": "name", "price": "price", "price_desc": "price DESC"}

def list_products(con, sort):
    order = SORTS.get(sort, "name")
    rows = con.execute(f"SELECT name FROM products ORDER BY {order}").fetchall()
    return [row[0] for row in rows]
%% tests
BY_NAME = ["Basmati rice (5 kg)", "Honey beans (2 kg)", "Ofada rice (5 kg)", "Yellow garri (5 kg)"]
expect(list_products(con, "price"), ["Honey beans (2 kg)", "Yellow garri (5 kg)", "Ofada rice (5 kg)", "Basmati rice (5 kg)"], "cheapest first")
expect(list_products(con, "price_desc"), ["Basmati rice (5 kg)", "Ofada rice (5 kg)", "Yellow garri (5 kg)", "Honey beans (2 kg)"], "dearest first")
expect(list_products(con, "price; DROP TABLE products"), BY_NAME, "unknown text falls back to name")
expect(list_products(con, "name"), BY_NAME, "the table is still there")
%% hint
`SORTS.get(sort, "name")` returns the allowed `ORDER BY` text, or `"name"` for anything else.
%% hint
Put that text into the query with an f-string (it came from your dictionary, not the visitor), then collect `row[0]` from each row.
%% end

## What you learned

- A **code review** finds injection by looking at how each query is built: f-strings, `+` and `%` in query text are warning signs.
- A **parameterised query** sends the query text with **placeholders** first and the **parameters** separately, so values can never change what the query does.
- In SQLite the placeholders are `?` (with a tuple, `(value,)`) or `:name` (with a dictionary). MySQL and PostgreSQL libraries use `%s`, which is safe only with a comma before the values.
- Building a **value** with an f-string is fine; building the **query** with one is not.
- Placeholders cannot hold table names, column names or keywords. For choices such as sorting, use an **allowlist** dictionary and `.get()` with a safe default.
- Every query needs placeholders, including those that use stored data (**second-order injection**), and a fix only counts once it is deployed and re-tested.
