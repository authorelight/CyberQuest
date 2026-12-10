---
title: Searching Logs with Pipes and grep
---
Tunde has heard that the website was slow on Thursday morning. "Was someone trying to break in?" he asks. "And if they were, who?"

The answer is sitting in the server's logs. A **log** is a diary that a program keeps: one line for every event, with the time it happened. The shop server's login log has fourteen lines for Thursday morning, which you could read by eye. A busy server writes thousands of lines an hour, which you cannot. In this lesson you will learn the handful of commands that answer questions like Tunde's in seconds, however big the log, and then do the same thing in Python.

## What a log line says

Here is one line from the login log, `auth.log`:

`Mar 12 09:02:19 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2`

Read it left to right. **When**: 12 March at 09:02:19. **Where**: the machine `web01`. **Which program**: `sshd`, the remote login service, with its process number in square brackets. **What happened**: someone failed to log in as `root`, from the address `203.0.113.45`. Every line follows the same shape, which is what makes logs searchable.

```shell sim label="Analyst workstation"
head -n 3 evidence/auth.log
wc -l evidence/auth.log
```

`wc -l` counts the lines in a file (`wc` stands for word count, and `-l` asks for lines). Your evidence folder holds copies of the server's logs, so you can search them without touching the server.

The same logs are attached to this lesson, so Python can read them too.

%% file auth.log
Mar 12 08:58:01 web01 sshd[1201]: Accepted publickey for chidi from 10.10.0.7 port 51122 ssh2
Mar 12 09:02:14 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2
Mar 12 09:02:16 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2
Mar 12 09:02:19 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2
Mar 12 09:02:21 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2
Mar 12 09:02:24 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2
Mar 12 09:02:30 web01 sshd[1255]: Failed password for invalid user test from 203.0.113.45 port 40124 ssh2
Mar 12 09:02:33 web01 sshd[1255]: Failed password for invalid user oracle from 203.0.113.45 port 40124 ssh2
Mar 12 09:02:37 web01 sshd[1257]: Failed password for chidi from 203.0.113.45 port 40130 ssh2
Mar 12 09:03:02 web01 sshd[1260]: Failed password for invalid user admin from 203.0.113.46 port 51001 ssh2
Mar 12 09:05:40 web01 sshd[1290]: Failed password for emeka from 198.51.100.77 port 52211 ssh2
Mar 12 09:05:44 web01 sshd[1290]: Accepted password for emeka from 198.51.100.77 port 52211 ssh2
Mar 12 09:06:02 web01 sudo:    emeka : user NOT in sudoers ; TTY=pts/1 ; PWD=/home/emeka ; USER=root ; COMMAND=/bin/bash
Mar 12 09:10:11 web01 sshd[1301]: Accepted publickey for analyst from 10.10.0.5 port 50010 ssh2
%% end

%% file access.log
10.10.0.7 - - [12/Mar/2026:09:00:02 +0100] "GET / HTTP/1.1" 200 5120 "-" "Mozilla/5.0 (X11; Linux x86_64)"
10.10.0.7 - - [12/Mar/2026:09:00:03 +0100] "GET /css/shop.css HTTP/1.1" 200 2048 "-" "Mozilla/5.0 (X11; Linux x86_64)"
10.10.0.9 - - [12/Mar/2026:09:01:15 +0100] "GET /products?category=rice HTTP/1.1" 200 7340 "-" "Mozilla/5.0 (Android 14)"
10.10.0.9 - - [12/Mar/2026:09:01:40 +0100] "POST /cart/add HTTP/1.1" 302 0 "-" "Mozilla/5.0 (Android 14)"
203.0.113.45 - - [12/Mar/2026:09:03:10 +0100] "GET /admin HTTP/1.1" 403 162 "-" "curl/8.5.0"
203.0.113.45 - - [12/Mar/2026:09:03:11 +0100] "GET /backup.zip HTTP/1.1" 404 162 "-" "curl/8.5.0"
203.0.113.45 - - [12/Mar/2026:09:03:12 +0100] "GET /.env HTTP/1.1" 200 88 "-" "curl/8.5.0"
203.0.113.45 - - [12/Mar/2026:09:04:01 +0100] "GET /api/products?id=3%27%20OR%20%271%27=%271 HTTP/1.1" 500 431 "-" "sqlmap/1.8"
203.0.113.45 - - [12/Mar/2026:09:04:02 +0100] "GET /api/products?id=3%20UNION%20SELECT%20username,password%20FROM%20users HTTP/1.1" 500 431 "-" "sqlmap/1.8"
198.51.100.77 - - [12/Mar/2026:09:07:20 +0100] "GET /search?q=%3Cscript%3Ealert(1)%3C/script%3E HTTP/1.1" 200 1893 "-" "Mozilla/5.0 (Windows NT 10.0)"
10.10.0.9 - - [12/Mar/2026:09:08:05 +0100] "GET /login HTTP/1.1" 200 3011 "-" "Mozilla/5.0 (Android 14)"
10.10.0.9 - - [12/Mar/2026:09:08:30 +0100] "POST /login HTTP/1.1" 302 0 "-" "Mozilla/5.0 (Android 14)"
%% end

```python run
lines = open("auth.log").read().splitlines()
print("Lines in the log:", len(lines))
words = lines[3].split()
print("Time:", words[2])
print("Program:", words[4])
print("Message:", " ".join(words[5:]))
```

`lines[3]` is the fourth line (counting from 0). Splitting it at the spaces gives the pieces, and `" ".join(words[5:])` glues everything from the sixth piece onwards back into the message.

## grep: keep only the lines that matter

`grep` prints the lines of a file that contain a pattern. It is the single most useful command in security work. A few options change what it does:

- `-c` **counts** the matching lines instead of printing them
- `-i` ignores the difference between capital and small letters
- `-v` **inverts** the search: prints the lines that do **not** match
- `-n` shows the line number of each match

```shell sim label="Analyst workstation"
grep "Failed password" evidence/auth.log
grep -c "Failed password" evidence/auth.log
grep -i "ACCEPTED" evidence/auth.log
grep -n emeka evidence/auth.log
```

Ten failed logins in four minutes, then three successful ones. One of the successful logins is `emeka`, from an address outside the company, a minute after a failed attempt. You noticed in lesson 1 that Emeka left TundeMart in January. That is now a very serious note.

The Python version of `grep` is a loop with an `if`. The `in` test does the matching.

```python run
lines = open("auth.log").read().splitlines()
failed = 0
for line in lines:
    if "Failed password" in line:
        failed = failed + 1
print("Failed logins:", failed)
```

%% question q-logs-invert | choice
What does `grep -v "Failed password" evidence/auth.log` print?
%% choice
Only the lines that contain `Failed password`
%% choice correct
Every line that does **not** contain `Failed password`
%% choice
The number of failed logins
%% explain
`-v` inverts the match, so you see everything else: the successful logins and the `sudo` line. Inverting is useful for removing noise: when one kind of line floods a log, `grep -v` hides it so you can see what remains.
%% end

Python has the same switches. `not in` is `grep -v`, and comparing in small letters with `.lower()` is `grep -i`.

```python run
lines = open("auth.log").read().splitlines()
for line in lines:
    if "failed" not in line.lower():
        print(line)
```

## Pipes: small tools in a production line

Each command so far did one job. The real power comes from joining them. The **pipe**, the `|` character, sends the output of one command straight into the next, as its input.

Think of a garri factory. One machine peels the cassava, the next grates it, the next presses out the water, the last one fries it. Each machine does one job well and passes its result along the belt. A pipe is the belt. (Unlike the factory, the commands all run at the same time, passing lines along as they go.)

```shell sim label="Analyst workstation"
grep "Failed password" evidence/auth.log | wc -l
grep "Failed password" evidence/auth.log | head -n 2
grep "Failed password" evidence/auth.log | grep root
```

The first pipeline counts failed logins another way. The last one filters twice: failed logins, then only those for `root`, the administrator account. Attackers try `root` because it unlocks everything; it is also why many servers refuse root logins entirely.

## Counting who: sort and uniq

Tunde asked **who**. You need the address on each failed line, then a count of each address. Three more tools make up the production line:

- `grep -oE "[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+"` prints **only** the matching part (`-o`) of each line, using a richer pattern (`-E`). `[0-9]+` means "one or more digits" and `\.` means a real dot, so the pattern matches an address like `203.0.113.45`. Module 5 teaches these patterns properly.
- `sort` puts lines in order, so identical lines end up next to each other.
- `uniq -c` merges identical neighbouring lines and counts them. It only merges neighbours, which is why `sort` must come first.

```shell sim label="Analyst workstation"
grep "Failed password" evidence/auth.log | grep -oE "[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+" | sort | uniq -c
grep "Failed password" evidence/auth.log | grep -oE "[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+" | sort | uniq -c | sort -nr
```

The final `sort -nr` sorts the counts as numbers (`-n`), biggest first (`-r`, reverse). Now you can answer Tunde: one address, `203.0.113.45`, made eight of the ten failed attempts, trying `admin`, `root`, `test`, `oracle` and `chidi`. Guessing many passwords or user names like this is called a **brute-force attack**.

In Python, the address always comes right after the word `from`, so `words.index("from")` finds its position. A dictionary keeps the counts: `counts.get(ip, 0)` gives the count so far, or 0 the first time an address appears.

```python run
lines = open("auth.log").read().splitlines()
counts = {}
for line in lines:
    if "Failed password" in line:
        words = line.split()
        ip = words[words.index("from") + 1]
        counts[ip] = counts.get(ip, 0) + 1
print(counts)
```

Counting things is so common that Python has a ready-made tool for it, `Counter`, which also sorts the results for you.

```python run
from collections import Counter

lines = open("auth.log").read().splitlines()
ips = []
for line in lines:
    if "Failed password" in line:
        words = line.split()
        ips.append(words[words.index("from") + 1])
for ip, count in Counter(ips).most_common():
    print(count, ip)
```

%% question q-logs-predict | predict
What does this program print?

```python
from collections import Counter
seen = ["203.0.113.45", "198.51.100.77", "203.0.113.45"]
print(Counter(seen).most_common(1))
```
%% answer
[('203.0.113.45', 2)]
%% explain
`Counter` counts each address, and `most_common(1)` returns a list holding the single most common one, as a pair of the address and its count. With `most_common()` and nothing in the brackets, you get every address, most common first.
%% end

## Columns: awk and cut

The web server keeps its own log, `access.log`, with one line per web request. Its first column is the visitor's address and its ninth is the **status code**, a number that says how the request went (200 means OK, 403 forbidden, 404 not found, 500 server error; Module 4 covers them all).

`awk` is a small language for working with columns. `awk '{print $1}'` prints the first column of every line, and `$9` the ninth. `cut` does a similar job for files with a clear separator, such as CSV: `cut -d, -f2` cuts at commas (`-d,`) and keeps field 2.

```shell sim label="Analyst workstation"
awk '{print $1}' evidence/access.log | sort | uniq -c | sort -nr
awk '{print $9}' evidence/access.log | sort | uniq -c
grep " 500 " evidence/access.log
cut -d, -f2 evidence/flows.csv | sort | uniq -c
```

The busiest visitor to the website was `203.0.113.45` again: the same address that tried to guess SSH passwords. It asked for `/admin` (refused), `/backup.zip` (not there) and `/.env`, which the server **sent**, with status 200. The two 500 errors come from requests labelled `sqlmap`, an automated attack tool. Connecting events across two different logs like this is called **correlation**, and it turns scattered clues into a story.

```python run
lines = open("access.log").read().splitlines()
for line in lines:
    fields = line.split()
    ip, path, status = fields[0], fields[6], fields[8]
    if ip == "203.0.113.45":
        print(status, path)
```

`ip, path, status = ...` stores three values in one line, in order. The output is the attacker's whole visit, in seven words per line.

%% redteam Why attackers run noisy tools
Automated tools try hundreds of things in seconds and leave obvious traces, like `sqlmap` in the log. Attackers accept the noise because most small businesses never read their logs.
%% end

%% blueteam Logs are only useful if someone reads them
A five-line pipeline, run every morning or set up as an automatic alert, would have spotted Thursday's attack while it was happening. Module 14 shows how security teams do this at scale.
%% end

## Your turn

%% exercise ex-logs-accepted | Count the successful logins
Use the attached `auth.log` file. Print how many of its lines contain the word `Accepted`.

```output
3
```
%% starter
lines = open("auth.log").read().splitlines()
# Count the lines that contain "Accepted"
%% solution
lines = open("auth.log").read().splitlines()
count = 0
for line in lines:
    if "Accepted" in line:
        count = count + 1
print(count)
%% tests
expect_output("3")
check(uses("For"), "goes through the lines with a loop")
%% hint
Start a counter at 0 and add 1 for each matching line.
%% hint
`"Accepted" in line` is `True` when the line contains the word.
%% end

%% exercise ex-logs-source | Where did it come from?
Write a function `source_ip(line)` that returns the address that follows the word `from` in a login log line. For example, for the line `"... Failed password for root from 203.0.113.45 port 40118 ssh2"` it returns `"203.0.113.45"`.
%% starter
def source_ip(line):
    # Return the word that comes after "from"
    pass
%% solution
def source_ip(line):
    words = line.split()
    return words[words.index("from") + 1]
%% tests
expect(source_ip("Mar 12 09:02:19 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2"), "203.0.113.45", "a failed root login")
expect(source_ip("Mar 12 09:05:44 web01 sshd[1290]: Accepted password for emeka from 198.51.100.77 port 52211 ssh2"), "198.51.100.77", "Emeka's login")
expect(source_ip("Mar 12 09:02:14 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2"), "203.0.113.45", "a line with extra words")
%% hint
Split the line into words first.
%% hint
`words.index("from")` is the position of `from`; the address is one position later.
%% end

%% exercise ex-logs-counts | Challenge: count failures by address
Write a function `failed_by_ip(lines)` that takes a list of log lines and returns a dictionary that maps each address to the number of `Failed password` lines from it. Lines without `Failed password` are ignored. For the attached `auth.log`, the result is `{"203.0.113.45": 8, "203.0.113.46": 1, "198.51.100.77": 1}`.
%% starter
def failed_by_ip(lines):
    # Count the Failed password lines for each address
    pass
%% solution
def failed_by_ip(lines):
    counts = {}
    for line in lines:
        if "Failed password" in line:
            words = line.split()
            ip = words[words.index("from") + 1]
            counts[ip] = counts.get(ip, 0) + 1
    return counts
%% tests
log = open("auth.log").read().splitlines()
expect(failed_by_ip(log), {"203.0.113.45": 8, "203.0.113.46": 1, "198.51.100.77": 1}, "the attached auth.log")
expect(failed_by_ip(["x Accepted password for a from 1.2.3.4 port 1"]), {}, "successful logins are ignored")
expect(failed_by_ip(["Failed password for a from 9.9.9.9 port 1", "Failed password for b from 9.9.9.9 port 2"]), {"9.9.9.9": 2}, "two failures from one address")
%% hint
Start with an empty dictionary and only look at lines that contain `Failed password`.
%% hint
Find the address the same way as in the previous exercise.
%% hint
`counts[ip] = counts.get(ip, 0) + 1` adds one to the count, starting from 0 the first time.
%% end

## What you learned

- A **log** line records when, where, which program and what happened, always in the same shape.
- `grep` keeps matching lines; `-c` counts, `-i` ignores case, `-v` inverts and `-n` numbers the lines.
- A **pipe** (`|`) sends one command's output into the next, so small tools combine into a production line.
- `sort | uniq -c | sort -nr` counts and ranks anything, such as the addresses behind a **brute-force attack**.
- `awk '{print $1}'` and `cut -d, -f2` pick out columns.
- Linking clues across different logs is **correlation**: here, one address appears in both the login and web logs.
- In Python, a loop with `in` filters lines, `split()` and `index()` pick out fields, and a dictionary or `Counter` counts them.
