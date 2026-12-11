---
title: Checking Input and Building Layers
---
Chidi will put the placeholder fix on the live shop on Tuesday evening. Zainab, who has been listening to all of this, asks the question that matters most: "And what happens when Chidi writes the next feature in a hurry and forgets?"

It is the right question, because people make mistakes. Good security never depends on one control being perfect. Instead it stacks several independent layers, so that one mistake is caught or contained by the others. This is **defence in depth**, which you met in Module 1. In this lesson you will add the layers around the fix: checking input, refusing the wrong shapes, hiding error details, limiting the database account, raising alerts and testing that the fix stays fixed.

## Validation: does it look like what we expect?

**Input validation** means checking that a value has the expected shape before you use it. A product id is a whole number, so anything else can be refused at once, before it gets anywhere near a query. The staging copy of the shop already does this:

```shell sim label="Analyst workstation"
curl -i "https://staging.tundemart.internal/api/products?id=3'"
```

Status 400 means "Bad Request": the server refuses because the request itself is wrong, and it says why in plain words. Compare that with the live shop's 500 and its MySQL error message.

```python run
import re

def parse_id(text):
    if re.fullmatch(r"[0-9]{1,6}", text):
        return int(text)
    return None

for text in ["3", "0003", "3'", "3 OR 1=1", " 3", "1234567", ""]:
    print(repr(text), "->", parse_id(text))
```

`re.fullmatch()` succeeds only if the **whole** text matches the pattern (you met `re` in Module 5). `[0-9]` means one digit from 0 to 9, and `{1,6}` means one to six of them. A leading space, a quote or a seventh digit all fail. The function returns a real number (`int`), so the code that follows never handles the visitor's text again.

Two details catch out experienced developers, so it is worth seeing them once.

```python run
import re

arabic_three = "٣"
print(arabic_three, bool(re.fullmatch(r"\d", arabic_three)), int(arabic_three))

print(bool(re.match(r"^[0-9]{1,6}$", "3\n")))
print(bool(re.fullmatch(r"[0-9]{1,6}", "3\n")))
```

In Python, `\d` matches a digit from **any** writing system, including the Arabic-Indic digit three, and `int()` accepts it too. `[0-9]` accepts only the ten ordinary digits. And the older style `re.match(r"^...$")` lets a trailing newline through, because `$` also matches immediately before a final newline; `fullmatch()` does not.

## Allowlists beat blocklists

There are two ways to check input. A **blocklist** lists the bad things to refuse. An **allowlist** describes the good things to accept and refuses everything else. Blocklists feel natural, and they almost always fail, because attackers have endless ways to write the same thing.

```python run
import re

def blocklist_ok(value):
    lowered = value.lower()
    for bad in ["' or '", "union select", "--"]:
        if bad in lowered:
            return False
    return True

def allowlist_ok(value):
    return re.fullmatch(r"[0-9]{1,6}", value) is not None

for attempt in ["3' OR '1'='1", "3'  OR  '1'='1", "3 UNION/**/SELECT username FROM users",
                "3 UNION ALL SELECT username FROM users", "3' OR 1=1#"]:
    print(f"{attempt!r:42} blocklist: {blocklist_ok(attempt)!s:5}  allowlist: {allowlist_ok(attempt)}")
```

Every attempt after the first slips past the blocklist: an extra space, an SQL comment `/**/` in the middle of the words, the word `ALL`, or MySQL's other comment sign `#`. The allowlist refuses them all without knowing anything about attacks, because it only describes what an id looks like. A **web application firewall** (WAF), a filter in front of the website, is mostly a large blocklist: useful as an extra layer, never a replacement for fixing the code.

## Shapes for common fields

Most fields have a shape you can describe.

| Field | Allowlist rule |
| --- | --- |
| product id | 1 to 6 digits |
| quantity | a whole number from 1 to 50 |
| category | one of `rice`, `beans`, `garri`, `oil` |
| phone (simplified) | 11 digits starting `070`, `080`, `081`, `090` or `091` |
| sort order | one of the keys of the `SORTS` dictionary |
| review text | any characters, at most 1,000 of them |

```python run
import re

CATEGORIES = {"rice", "beans", "garri", "oil"}

def check_quantity(text):
    return re.fullmatch(r"[0-9]{1,2}", text) is not None and 1 <= int(text) <= 50

def check_phone(text):
    return re.fullmatch(r"0[789][01][0-9]{8}", text) is not None

def check_category(text):
    return text in CATEGORIES

RULES = {"quantity": check_quantity, "phone": check_phone, "category": check_category}

order = {"quantity": "60", "phone": "08031234567", "category": "rice; DROP TABLE orders"}
for field, value in order.items():
    verdict = "ok" if RULES[field](value) else "REJECTED"
    print(f"{field:9} {value!r:28} {verdict}")
```

Functions can be stored in a dictionary like any other value, so `RULES[field](value)` picks the right check and calls it. `1 <= int(text) <= 50` checks both ends of the range at once.

Look at the last row of the table. Free text, such as a product review, cannot be squeezed into a pattern: honest reviews contain apostrophes, quote marks and every other character. You can limit the length, but you must accept real data (names like O'Brien and products like Mama's Kitchen). That is why validation is a layer and never the fix on its own: placeholders keep free text safe in queries, and output encoding (Module 10) keeps it safe in pages.

%% question q-valid-fullmatch | predict
What does this program print?

```python
import re
ids = ["42", "42 ", "4-2", "0042", "4200000"]
print([bool(re.fullmatch(r"[0-9]{1,6}", x)) for x in ids])
```
%% answer
[True, False, False, True, False]
%% explain
`"42"` and `"0042"` are made only of digits, with at most six of them. The trailing space in `"42 "` and the dash in `"4-2"` are not digits, and `"4200000"` has seven digits, one more than `{1,6}` allows.
%% end

## Layers around the fix

Validation and placeholders protect the query. Four more layers limit the damage when something else goes wrong.

**Least privilege for the database account.** The shop connects to MySQL as the account `shop`. If that account can read every table, one injection anywhere exposes everything. It should be able to do only what the shop needs.

```sql
CREATE USER 'shop_web'@'10.10.0.21' IDENTIFIED BY 'a-long-new-password';
GRANT SELECT ON shop.products TO 'shop_web'@'10.10.0.21';
GRANT SELECT, INSERT ON shop.orders TO 'shop_web'@'10.10.0.21';
```

These MySQL statements create an account that may connect only from the web server and may only read products and read or add orders. It cannot read the staff password table or delete anything. (The new password must also replace the one in the `.env` file that the attacker downloaded.)

**Generic error messages.** The live shop sent its MySQL error to the attacker. A safer program writes the details to a private log, with a short reference number, and shows the visitor only the reference.

```python run
import sqlite3, secrets

con = sqlite3.connect(":memory:")

def run_query(query):
    try:
        return 200, con.execute(query).fetchall()
    except sqlite3.Error as error:
        ref = secrets.token_hex(3)
        print(f"[private log] ref={ref} {type(error).__name__}: {error}")
        return 500, {"error": f"Something went wrong (reference {ref})"}

print(run_query("SELECT name FROM products WHERE id = 3'"))
```

`secrets.token_hex(3)` makes a random six-character reference (Module 6), so a customer who reports the error gives Chidi something to search for. `sqlite3.Error` catches every kind of database error. The visitor learns nothing about the database.

**Alerts.** A quote or `UNION` in a request, or a burst of 500 errors, should reach a person the same day. Here is the search that would have flagged the attack:

```shell sim label="Analyst workstation"
grep -E "%27|UNION|sqlmap" evidence/access.log
```

`grep -E` lets `|` mean "or" inside the pattern, so the line matches any of the three signs.

**Checks in the browser do not count.** A form can refuse bad input with JavaScript before it is sent, which helps honest customers, but attackers send requests with tools like `curl` and skip the browser entirely. Every check that matters must run on the server.

%% blueteam Least privilege limits the blast radius
TalkTalk's attacker and MOVEit's attackers both reached far more data than the vulnerable page needed. When the account behind a page can read only what that page shows, an injection there exposes a product list, not the customer database.
%% end

%% question q-valid-layers | multi
Chidi adds a new page and forgets a placeholder. Which layers still help?
%% choice correct
The database account behind the page can only read the products table
%% choice correct
Database errors are written to a private log, and visitors see only a reference number
%% choice correct
An alert fires when a request containing a quote is followed by a 500 error
%% choice
The order form checks the input with JavaScript in the browser
%% choice
The page has a long, hard-to-guess address
%% explain
Least privilege limits what an injection can read, generic errors deny the attacker the clues sqlmap feeds on, and alerts bring a person in quickly. Browser checks are skipped by anyone who sends requests with a tool, and a hidden address is found by crawling, logs or guessing. Neither stops an attacker.
%% end

## Test that the fix stays fixed

A fix can quietly break months later, when someone edits the code. The defence is a small set of tests, kept with the code and run after every change. Tests that check an old bug has not returned are called **regression tests**.

```python run
import re, sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER)")
con.executemany("INSERT INTO products VALUES (?, ?, ?)", [
    (1, "Ofada rice (5 kg)", 9500),
    (3, "Yellow garri (5 kg)", 6800),
    (5, "Mama's Kitchen palm oil (1 L)", 3100),
])

def handle(params):
    text = params.get("id", "")
    if not re.fullmatch(r"[0-9]{1,6}", text):
        return 400, {"error": "id must be a whole number"}
    row = con.execute("SELECT id, name, price FROM products WHERE id = ?",
                      (int(text),)).fetchone()
    if row is None:
        return 404, {"error": "no product with that id"}
    return 200, {"id": row[0], "name": row[1], "price_naira": row[2]}

CASES = [("3", 200), ("5", 200), ("99", 404), ("3'", 400), ("3 OR 1=1", 400),
         ("3 UNION SELECT username, password_hash FROM users", 400),
         ("٣", 400), ("3\n", 400), ("", 400), ("1234567", 400)]

failures = 0
for value, expected in CASES:
    status, body = handle({"id": value})
    if status != expected:
        failures += 1
    print("PASS" if status == expected else "FAIL", f"{value!r:55} {status}")
print(failures, "failures")
```

`params.get("id", "")` returns an empty string when the request has no `id` at all, so a missing value is refused like any other wrong shape. The test list mixes honest requests, every attack from this module and the awkward cases from earlier in the lesson. If a future change lets any of them through, a test fails before the change reaches the live shop.

The same retest works against a real server. Check staging with an honest request, a name with an apostrophe, a missing product and a probe:

```shell sim label="Analyst workstation"
curl https://staging.tundemart.internal/api/products?id=3
curl https://staging.tundemart.internal/api/products?id=5
curl -i https://staging.tundemart.internal/api/products?id=99
curl -i "https://staging.tundemart.internal/api/products?id=3%20OR%201=1"
```

Every answer matches the Python version: 200, 200, 404 and 400. Once Chidi deploys on Tuesday, you run the same four requests against the live shop, and only then does the finding move to "fixed" in Module 8's plan. Tuesday is after your testing window, so Zainab first adds a re-test day to your signed permission: a re-test is still a test.

## Your turn

%% exercise ex-valid-id | Whole numbers only
Write `parse_id(text)` that returns the id as an `int` if `text` is 1 to 6 of the digits 0 to 9 and nothing else, and `None` otherwise.
%% starter
import re

def parse_id(text):
    # Return int(text) for 1 to 6 ordinary digits, else None
    pass
%% solution
import re

def parse_id(text):
    if re.fullmatch(r"[0-9]{1,6}", text):
        return int(text)
    return None
%% tests
expect(parse_id("3"), 3, "a normal id")
expect(parse_id("000123"), 123, "leading zeros are digits")
expect(parse_id("3 OR 1=1"), None, "an injection attempt")
expect(parse_id("1234567"), None, "seven digits is too many")
expect(parse_id("٣"), None, "only the digits 0 to 9")
expect(parse_id("3\n"), None, "no trailing newline")
expect(parse_id(""), None, "empty text")
%% hint
`re.fullmatch(r"[0-9]{1,6}", text)` is a match only when the whole text is one to six ordinary digits.
%% hint
Return `int(text)` when it matches and `None` otherwise.
%% end

%% exercise ex-valid-order | Check an order form
Write `order_errors(order)` that checks a dictionary with the keys `"quantity"`, `"phone"` and `"category"` and returns a list of messages for the fields that fail, in this order:

- `"quantity must be 1 to 50"` unless quantity is a whole number from 1 to 50
- `"phone must be a Nigerian mobile number"` unless phone matches `0[789][01][0-9]{8}`
- `"unknown category"` unless category is in `CATEGORIES`

A good order returns an empty list.
%% starter
import re

CATEGORIES = {"rice", "beans", "garri", "oil"}

def order_errors(order):
    # Check quantity, phone and category, and collect the messages
    pass
%% solution
import re

CATEGORIES = {"rice", "beans", "garri", "oil"}

def order_errors(order):
    errors = []
    quantity = order["quantity"]
    if not (re.fullmatch(r"[0-9]{1,2}", quantity) and 1 <= int(quantity) <= 50):
        errors.append("quantity must be 1 to 50")
    if not re.fullmatch(r"0[789][01][0-9]{8}", order["phone"]):
        errors.append("phone must be a Nigerian mobile number")
    if order["category"] not in CATEGORIES:
        errors.append("unknown category")
    return errors
%% tests
expect(order_errors({"quantity": "2", "phone": "08031234567", "category": "rice"}), [], "a good order")
expect(order_errors({"quantity": "60", "phone": "08031234567", "category": "rice"}), ["quantity must be 1 to 50"], "too many")
expect(order_errors({"quantity": "0", "phone": "0803123456", "category": "oil"}), ["quantity must be 1 to 50", "phone must be a Nigerian mobile number"], "zero, and a short phone number")
expect(order_errors({"quantity": "2; DROP TABLE orders", "phone": "08031234567", "category": "Rice"}), ["quantity must be 1 to 50", "unknown category"], "an attack and the wrong capitals")
%% hint
Start with `errors = []`, then one `if` per field that adds its message with `errors.append(...)`.
%% hint
For quantity, check the shape with `re.fullmatch(r"[0-9]{1,2}", ...)` before calling `int()`, then the range with `1 <= int(quantity) <= 50`.
%% end

%% exercise ex-valid-handler | Challenge: the safe product endpoint
Write `handle(con, params)` that returns a `(status, body)` tuple, like the staging server:

- `(400, {"error": "id must be a whole number"})` if `params` has no `"id"`, or the id is not 1 to 6 ordinary digits
- `(404, {"error": "no product with that id"})` if no product has that id
- `(200, {"id": 3, "name": "Yellow garri (5 kg)", "price_naira": 6800})` for a product, using a placeholder
%% starter
import re, sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER)")
con.executemany("INSERT INTO products VALUES (?, ?, ?)", [
    (1, "Ofada rice (5 kg)", 9500),
    (3, "Yellow garri (5 kg)", 6800),
    (5, "Mama's Kitchen palm oil (1 L)", 3100),
])

def handle(con, params):
    # Validate params["id"], look it up with a placeholder, return (status, body)
    pass
%% solution
import re, sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER)")
con.executemany("INSERT INTO products VALUES (?, ?, ?)", [
    (1, "Ofada rice (5 kg)", 9500),
    (3, "Yellow garri (5 kg)", 6800),
    (5, "Mama's Kitchen palm oil (1 L)", 3100),
])

def handle(con, params):
    text = params.get("id", "")
    if not re.fullmatch(r"[0-9]{1,6}", text):
        return 400, {"error": "id must be a whole number"}
    row = con.execute("SELECT id, name, price FROM products WHERE id = ?",
                      (int(text),)).fetchone()
    if row is None:
        return 404, {"error": "no product with that id"}
    return 200, {"id": row[0], "name": row[1], "price_naira": row[2]}
%% tests
expect(handle(con, {"id": "3"}), (200, {"id": 3, "name": "Yellow garri (5 kg)", "price_naira": 6800}), "product 3")
expect(handle(con, {"id": "5"}), (200, {"id": 5, "name": "Mama's Kitchen palm oil (1 L)", "price_naira": 3100}), "an apostrophe in the name")
expect(handle(con, {"id": "99"}), (404, {"error": "no product with that id"}), "no such product")
expect(handle(con, {"id": "3 OR 1=1"}), (400, {"error": "id must be a whole number"}), "an injection attempt")
expect(handle(con, {}), (400, {"error": "id must be a whole number"}), "no id at all")
expect(handle(con, {"id": "٣"}), (400, {"error": "id must be a whole number"}), "an Arabic-Indic digit")
%% hint
`params.get("id", "")` gives an empty string when there is no id, and the empty string fails the pattern, so one check covers both cases.
%% hint
Look the product up with `WHERE id = ?` and `(int(text),)`, then build the dictionary from `row[0]`, `row[1]` and `row[2]`.
%% end

## What you learned

- **Defence in depth** stacks independent layers so that one mistake is caught or contained by the others.
- **Input validation** checks a value's shape before use. Use `re.fullmatch()` with `[0-9]`, not `\d` (which matches digits from every script) or `^...$` (which lets a final newline through).
- **Allowlists** describe what is acceptable and refuse the rest; **blocklists** of bad strings are bypassed with spaces, comments and other spellings. A WAF is a useful extra layer, never the fix.
- Validation must accept real data such as apostrophes in names, so it supports placeholders and never replaces them. Checks in the browser help honest users but do not stop attackers.
- **Least privilege** for the database account limits what an injection can reach; **generic error messages** with a reference number hide clues; **alerts** bring a person in quickly.
- **Regression tests** with honest, hostile and awkward inputs keep a fix from quietly breaking, and a retest of the live system confirms it.
