---
title: "Linux Command Line for Security: module quiz"
pass: 70
---
Twelve questions on the whole module: finding your way around, permissions, searching logs, and processes, services and logins. Some questions show a command or a program; read it line by line before you answer.

%% question q1 | choice
You are in `/home/analyst/evidence`. Which command takes you to the web server's log folder, `/var/log/nginx`, wherever you happen to be?
%% choice correct
`cd /var/log/nginx`
%% choice
`cd var/log/nginx`
%% choice
`cd ../nginx`
%% explain
A path that starts with `/` is **absolute**: it starts from the top of the file tree, so it works from anywhere. Without the leading `/`, the path is **relative** to the folder you are in, so `var/log/nginx` would look for `/home/analyst/evidence/var/log/nginx`, and `../nginx` for `/home/analyst/nginx`.
%% end

%% question q2 | multi
Select every name that plain `ls` would **not** show, because Linux treats it as hidden.
%% choice correct
`.env`
%% choice correct
`.bash_history`
%% choice
`backup.sh`
%% choice
`notes.txt.`
%% explain
A name is hidden when it **starts** with a dot, so `.env` and `.bash_history` only appear with `ls -a`. A dot anywhere else, even at the end, does not hide a file. Hidden files often hold settings and secrets, which is why attackers and defenders both look for them.
%% end

%% question q3 | predict
What does this program print?

```python
path = "/var/log/auth.log"
print(len(path.split("/")))
```
%% answer
4
%% explain
Splitting at every `/` gives `['', 'var', 'log', 'auth.log']`. The path starts with a `/`, so there is nothing before the first split, and Python keeps that as an empty string. That makes four items.
%% end

%% question q4 | choice
A script shows `-rwxr-x--- 1 chidi www-data deploy.sh`. The web server runs as the user `www-data`, which is in the group `www-data`. What can the web server do with this script?
%% choice
Read, change and run it
%% choice correct
Read and run it, but not change it
%% choice
Nothing, because it is not the owner
%% explain
The web server is not the owner (`chidi`), but it is in the file's group, so the middle three letters apply: `r-x`, read and execute. Only Chidi can change the script. Everyone else gets `---`.
%% end

%% question q5 | fill
Fill in the blank with three digits so the program prints `-rw-r-----`.

```python
import stat
print(stat.filemode(0o100___))
```
%% answer
640
%% expected
-rw-r-----
%% explain
Owner `rw-` is 4 + 2 = 6, group `r--` is 4, others `---` is 0. The `0o` marks an octal number, and the `100` in front says "a regular file", which becomes the leading `-`.
%% end

%% question q6 | predict
What does this program print?

```python
perms = "-rwxr-xr--"
print(perms[1:4], perms[7:10], "w" in perms[7:10])
```
%% answer
rwx r-- False
%% explain
Characters 1 to 3 are the owner's permissions and characters 7 to 9 are everyone else's. Others can read but not write, so the check for `w` is `False`. That is the check an auditor runs to find world-writable files.
%% end

%% question q7 | order
Put the lines in order so the program counts how often each address appears and prints `2`. One line does not belong.
%% lines
counts = {}
for ip in ["203.0.113.45", "198.51.100.77", "203.0.113.45"]:
    counts[ip] = counts.get(ip, 0) + 1
print(counts["203.0.113.45"])
%% distractors
    counts[ip] = counts[ip] + 1
%% expected
2
%% explain
The dictionary must exist before the loop fills it. `counts.get(ip, 0)` gives 0 the first time an address is seen, so the count can start. The distractor fails with a `KeyError` on the first address, because there is nothing in the dictionary to add 1 to yet.
%% end

%% question q8 | multi
Select every command that prints the **number** of failed login lines in `auth.log`.
%% choice correct
`grep -c "Failed password" auth.log`
%% choice correct
`grep "Failed password" auth.log | wc -l`
%% choice
`grep -v "Failed password" auth.log | wc -l`
%% choice
`wc -l auth.log`
%% explain
`grep -c` counts the matching lines itself, and the pipe version sends the matching lines to `wc -l` to be counted. `grep -v` keeps the lines that do **not** match, so it counts everything else, and `wc -l` on its own counts every line in the file.
%% end

%% question q9 | choice
Why does `sort` come before `uniq -c` in `... | sort | uniq -c`?
%% choice
`uniq` only works on numbers, and `sort` turns the lines into numbers
%% choice correct
`uniq` only merges identical lines that are next to each other, and sorting puts them together
%% choice
It does not matter: `uniq -c | sort` gives exactly the same result
%% explain
`uniq` compares each line with the one before it. If the same address appears on lines 1, 5 and 9, `uniq` without `sort` would count it three separate times. Sorting first puts identical lines side by side.
%% end

%% question q10 | predict
What does this program print?

```python
events = [
    ("09:09", "script changed"),
    ("09:05", "emeka logs in"),
    ("09:10", "cron runs it"),
]
print(sorted(events)[0][1])
```
%% answer
emeka logs in
%% explain
`sorted()` orders the pairs by their first item, the time, so the 09:05 event comes first. `[0]` takes that first pair and `[1]` its description. Sorting scattered notes by time is how investigators build a timeline.
%% end

%% question q11 | multi
Emeka left TundeMart in January. Select every finding on web01 that involves **his account**.
%% choice correct
A login as `emeka` with a password from `198.51.100.77` at 09:05
%% choice correct
`w` shows `emeka` still logged in from that address
%% choice correct
A refused `sudo` attempt by `emeka` at 09:06
%% choice
The download of `/.env` from the website at 09:03
%% explain
The first three all come from Emeka's account, which should have been closed when he left. The `.env` download came from `203.0.113.45` through the website, where nobody logs in at all. Keeping the two apart matters: they may be different people, and they need different fixes.
%% end

%% question q12 | fill
Fill in the blank so the program prints the port, `8080`.

```python
local = "0.0.0.0:8080"
address, port = local.___(":")
print(port)
```
%% answer
split
%% expected
8080
%% explain
`split(":")` cuts the text at the colon into two pieces, which go into `address` and `port` in order. `0.0.0.0` means the service is listening on every network, so this one can be reached from outside.
%% end
