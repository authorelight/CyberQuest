---
title: Parameterized Queries in SQLite
---
In Python's built-in `sqlite3`, passing a tuple of values as the second argument to `cur.execute(sql, (val,))` ensures the database engine treats input strictly as **data**, never as executable SQL syntax.

In this lesson you will examine how **Parameterized Queries in SQLite** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Even if an attacker supplies `admin' OR '1'='1`, a parameterized query searches for a literal username containing those exact characters and returns no match.
%% end

%% blueteam Blue Team · Defensive Engineering
Make parameterized queries a mandatory code-review rule and use linters to flag formatted SQL strings.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat web.log
```

Now run the live Python example below to see how security engineers automate this check:

```python run
import sqlite3
con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE users (name TEXT)")
con.execute("INSERT INTO users VALUES (?)", ("amina",))
malicious = "amina' OR '1'='1"
rows = con.execute("SELECT name FROM users WHERE name = ?", (malicious,)).fetchall()
print("Rows returned for malicious input:", len(rows))
```

%% question q-parameterized-queries-check | choice
Which defensive principle best applies to **Parameterized Queries in SQLite**?
%% choice
Rely on obscurity and hide configuration details without validating access
%% choice correct
Verify assumptions automatically, apply least privilege, and layer independent controls
%% choice
Disable logging to reduce server overhead during assessments
%% explain
Strong security engineering never relies on obscurity alone. Automated checks, least privilege, and defense in depth ensure mistakes are caught early and contained.
%% end

## Your turn

%% exercise ex-sqlite-param | Safe SQLite lookup
Query the in-memory `users` table for `amina` using `?` placeholder and print the count of rows.
%% starter
import sqlite3
con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE users (name TEXT)")
con.execute("INSERT INTO users VALUES (?)", ("amina",))
# Query safely for "amina" and print len(rows)
%% solution
import sqlite3
con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE users (name TEXT)")
con.execute("INSERT INTO users VALUES (?)", ("amina",))
rows = con.execute("SELECT name FROM users WHERE name = ?", ("amina",)).fetchall()
print(len(rows))
%% tests
expect_output("1")
check(calls("execute"), "uses parameterized execute")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Run real in-memory SQLite queries safely using `?` placeholders.
- **Red Team view:** Even if an attacker supplies `admin' OR '1'='1`, a parameterized query searches for a literal username containing those exact characters and returns no match.
- **Blue Team view:** Make parameterized queries a mandatory code-review rule and use linters to flag formatted SQL strings.
- Automated verification in Python turns manual security checks into repeatable controls.
