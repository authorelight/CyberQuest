---
title: "Web Injection and SQL Injection Defence: cheat sheet"
---
## Words

| Word | Meaning |
| --- | --- |
| Injection | outside text glued into instructions for an interpreter, so data is read as code |
| SQL, query | the language for asking a database questions; one question |
| URL encoding | `%` plus a code for unsafe characters: `%20` space, `%27` `'`, `%3C` `<` |
| Parameterised query | query text with **placeholders**, values (**parameters**) sent separately |
| Allowlist / blocklist | describe what to accept / list what to refuse (attackers find other spellings) |
| Command injection | outside text reaches the shell (`;` `&&` `\|` `$( )`) |
| Path traversal | `..` or a leading `/` escapes a folder |
| Log injection | a newline in input forges extra log lines |
| Second-order injection | stored safely, used unsafely later |
| Defence in depth | independent layers, so one mistake is caught or contained |
| Regression test | a test that proves an old bug has not come back |

## SQL fragments attackers use

| Fragment | Effect when glued into a query |
| --- | --- |
| `'` | ends a text value early (also breaks honest names like `Mama's`) |
| `OR 1=1` / `OR '1'='1` | makes a condition true for every row |
| `--` (MySQL also `#`) | comment: removes the rest of the query, such as a password check |
| `UNION SELECT ...` | adds the answers of a second query, from any table the account can read |
| `; DROP TABLE ...` | a second statement, where the library allows several |

Signs of injection: an SQL error after a quote, or a different answer when you add an always-true condition (`id=3 OR 1=1` returns product 1).

## Placeholders by library

| Library | Placeholders | Safe call |
| --- | --- | --- |
| `sqlite3` | `?`, `:name` | `con.execute("... WHERE id = ?", (pid,))` |
| `pymysql`, `mysqlclient` | `%s`, `%(name)s` | `cur.execute("... WHERE id = %s", (pid,))` |
| `psycopg` (PostgreSQL) | `%s`, `%(name)s` | `cur.execute("... WHERE id = %s", (pid,))` |

- Comma before the values: safe. `%` operator, f-string or `+` in the query text: unsafe.
- One value still needs a tuple: `(pid,)`.
- Placeholders hold values only. Table names, column names and `ASC`/`DESC` come from an allowlist dictionary.

## The rule in every interpreter

| Interpreter | Safe approach |
| --- | --- |
| Database | placeholders; allowlists for names and sort orders |
| Shell | `subprocess.run([...])` with a list and no shell; validate the value; prefer a menu |
| File system | build the name yourself, or normalise and check with `os.path.commonpath()` |
| Log file | `{value!r}` or escape newlines |
| Browser | output encoding (Module 10) |

## Layers around the fix

- **Validate** on the server with `re.fullmatch()` and `[0-9]`; refuse with 400 and a plain message.
- **Least privilege**: the web account reads only what the pages need (`GRANT SELECT ON shop.products ...`).
- **Generic errors**: details and a reference in a private log; visitors see only the reference.
- **Alerts** on quotes, `UNION` or bursts of 500 errors; review them the same day.
- **Tests** with honest, hostile and awkward inputs, run after every change; **retest** the live site.

## Commands

```shell
grep sqlmap evidence/access.log                       # the attacker's tool
grep -E "%27|UNION|sqlmap" evidence/access.log        # an alert search
curl -i "http://shop.tundemart.internal/api/products?id=3'"        # 500 and an SQL error
curl "http://shop.tundemart.internal/api/products?id=3%20OR%201=1" # wrong product
curl -i "https://staging.tundemart.internal/api/products?id=3'"    # 400, fixed
```

## Python patterns

```python
from urllib.parse import unquote
unquote("3%27%20OR%20%271%27=%271")                      # "3' OR '1'='1"

con.execute("SELECT name FROM products WHERE id = ?", (pid,)).fetchone()
con.execute("... WHERE name LIKE ?", (f"%{term}%",))      # build the value, not the query
con.execute("... BETWEEN :low AND :high", {"low": 4000, "high": 7000})
order = SORTS.get(sort, "name")                            # allowlisted ORDER BY

subprocess.run(["ping", "-c", "1", host], timeout=5)       # no shell
ipaddress.ip_address(host)                                 # ValueError if not an address
full = os.path.normpath(os.path.join(base, name))
os.path.commonpath([base, full]) == base                   # still inside?

f"user={username!r}"                                       # one event, one line
re.fullmatch(r"[0-9]{1,6}", text)                          # whole text, ordinary digits
```
