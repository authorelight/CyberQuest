---
title: Query Shield
engine: judge
---
Welcome to **Query Shield**, the hands-on Cyber Lab for **Web Injection & SQLi Defense**. Write clean Python solutions to pass every visible and hidden security verification test.

%% level l1 | Allowlist Gate
Read a username. Print `ALLOW` if it matches `^[a-zA-Z0-9_]{3,20}$`, else `BLOCK`.
%% config
mode: io
par: 4
%% in Valid
amina_01
%% out
ALLOW
%% in SQLi attempt
admin' OR 1=1--
%% out
BLOCK
%% in hidden
ab
%% out
BLOCK
%% starter
import re
# Validate username
%% solution
import re
print("ALLOW" if re.match(r"^[a-zA-Z0-9_]{3,20}$", input().strip()) else "BLOCK")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l2 | Safe Table Lookup
Read a role name. Using an allowlist `{'admin', 'analyst', 'viewer'}`, print `VALID` or `INVALID`.
%% config
mode: io
par: 3
%% in Analyst
analyst
%% out
VALID
%% in Injected
admin; DROP TABLE
%% out
INVALID
%% in hidden
viewer
%% out
VALID
%% starter
# Check role against allowlist
%% solution
print("VALID" if input().strip() in {"admin", "analyst", "viewer"} else "INVALID")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l3 | Parameterized Query
Write `find_user(name)` that queries an in-memory SQLite table `users(name)` containing `'amina'` and `'tunde'` using `?` and returns `True` if found, else `False`.
%% config
mode: script
function: find_user
par: 8
%% test Finds amina
expect(find_user("amina"), True)
%% test Blocks SQLi
expect(find_user("amina' OR '1'='1"), False)
%% test hidden
expect(find_user("tunde"), True)
expect(find_user("nobody"), False)
%% starter
import sqlite3
def find_user(name):
    pass
%% solution
import sqlite3
def find_user(name):
    con = sqlite3.connect(":memory:")
    con.execute("CREATE TABLE users (name TEXT)")
    con.executemany("INSERT INTO users VALUES (?)", [("amina",), ("tunde",)])
    return con.execute("SELECT 1 FROM users WHERE name = ?", (name,)).fetchone() is not None
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end
