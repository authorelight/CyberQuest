---
title: Permission Auditor
engine: judge
---
Welcome to **Permission Auditor**. Chidi has given you read access to the shop server and one request: "Write me checks I can run again next month, so we never miss these things twice." Each level is one small Python check from this module, from spotting a hidden file to a full audit of the server. Your program is tested on several inputs, some of them hidden, so it has to work in general, not only for the examples.

%% level l1 | Hidden or visible?
Read one path, such as `/var/www/html/.env`. Look at the **file name**, the last part of the path after the final `/`. Print `HIDDEN` if the name starts with a dot, and `VISIBLE` otherwise.

For example, `/var/www/html/index.html` gives `VISIBLE`. `path.split("/")[-1]` gives the last part, and `name.startswith(".")` checks the first character.
%% config
mode: io
par: 2
%% in A secrets file
/var/www/html/.env
%% out
HIDDEN
%% in The home page
/var/www/html/index.html
%% out
VISIBLE
%% in hidden Only the folder is hidden
/home/analyst/.ssh/config
%% out
VISIBLE
%% in hidden A name with no folder
.bash_history
%% out
HIDDEN
%% starter
# Read a path and print HIDDEN or VISIBLE
%% solution
name = input().split("/")[-1]
print("HIDDEN" if name.startswith(".") else "VISIBLE")
%% hint
Only the last part of the path counts: `/home/analyst/.ssh/config` is a visible file in a hidden folder.
%% hint
Get the name first with `input().split("/")[-1]`, then use a one-line choice: `print("A" if test else "B")`.
%% end

%% level l2 | Read the letters
Read a permission string from `ls -l`, such as `-rw-r-----`. Print the three sets of letters, for the owner, the group and others, separated by spaces.

For example, `-rw-r-----` gives `rw- r-- ---`. The first character is the type, so the owner's letters are characters 1 to 3: the slice `perms[1:4]`.
%% config
mode: io
par: 2
%% in A log file
-rw-r-----
%% out
rw- r-- ---
%% in A folder
drwxr-xr-x
%% out
rwx r-x r-x
%% in hidden The dangerous one
-rwxrwxrwx
%% out
rwx rwx rwx
%% in hidden Private
-rw-------
%% out
rw- --- ---
%% starter
# Read the permissions and print the owner, group and others letters
%% solution
perms = input()
print(perms[1:4], perms[4:7], perms[7:10])
%% hint
The three sets are the slices `[1:4]`, `[4:7]` and `[7:10]`.
%% hint
`print(a, b, c)` puts a space between the values for you.
%% end

%% level l3 | Letters to a number
Read a permission string such as `-rw-r-----` and print its three-digit number, such as `640`. Each set of letters adds up: read is 4, write is 2, execute is 1.

The strings only contain `r`, `w`, `x` and `-` after the first character. A dictionary such as `{"r": 4, "w": 2, "x": 1, "-": 0}` gives the worth of each letter, and `str()` turns a number into text so the digits can be joined together.
%% config
mode: io
par: 9
%% in A log file
-rw-r-----
%% out
640
%% in A program
-rwxr-xr-x
%% out
755
%% in hidden World-writable
-rwxrwxrwx
%% out
777
%% in hidden A locked folder
drwx------
%% out
700
%% in hidden Odd but possible
--w---x-w-
%% out
212
%% starter
# Read the permissions and print the number, such as 640
%% solution
perms = input()
worth = {"r": 4, "w": 2, "x": 1, "-": 0}
number = ""
for start in (1, 4, 7):
    total = 0
    for letter in perms[start:start + 3]:
        total = total + worth[letter]
    number = number + str(total)
print(number)
%% hint
Work on one set of three letters at a time: they start at positions 1, 4 and 7.
%% hint
For each set, add up the worth of its letters, then add `str(total)` to the end of your answer.
%% hint
An inner loop `for letter in perms[start:start + 3]:` visits the three letters of one set.
%% end

%% level l4 | Which letters apply?
Linux uses the **first** set of letters that fits you: the owner's if you own the file, the group's if you are in the file's group, and others' otherwise. The dictionary `GROUPS` is given to you: it maps each group name to a list of its members.

Read three lines: a user, the file's owner and the file's group. Print `owner`, `group` or `others`.

For example, `analyst`, `syslog` and `adm` give `group`, because `analyst` is in `GROUPS["adm"]`.
%% config
mode: io
par: 7
%% prelude
GROUPS = {
    "adm": ["syslog", "analyst"],
    "shadow": [],
    "sudo": ["chidi"],
    "www-data": ["www-data"],
    "analyst": ["analyst"],
    "chidi": ["chidi"],
    "root": [],
}
%% in Reading the auth log
analyst
syslog
adm
%% out
group
%% in Your own file
analyst
analyst
analyst
%% out
owner
%% in hidden The password store
emeka
root
shadow
%% out
others
%% in hidden Owner comes first
chidi
chidi
sudo
%% out
owner
%% in hidden The web server
www-data
chidi
www-data
%% out
group
%% starter
# GROUPS already exists. Read the user, the owner and the group
%% solution
user, owner, group = input(), input(), input()
if user == owner:
    print("owner")
elif user in GROUPS[group]:
    print("group")
else:
    print("others")
%% hint
Check the owner first, then the group, then fall back to others: `if`, `elif`, `else`.
%% hint
`GROUPS[group]` is the list of members of the file's group, so `user in GROUPS[group]` tells you whether the group's letters apply.
%% end

%% level l5 | The loudest attacker
`AUTH` is given to you: a list of the lines of the server's `auth.log`. Write a function `top_attacker(lines)` that returns the address with the most `Failed password` lines. The address always comes after the word `from`, and there is always at least one failed line.

For example, `top_attacker(AUTH)` returns `"203.0.113.45"`. `Counter` from `collections` counts a list for you, and `.most_common(1)` gives a list holding the top pair of value and count.
%% config
mode: function
function: top_attacker
par: 8
%% prelude
AUTH = [
    "Mar 12 08:58:01 web01 sshd[1201]: Accepted publickey for chidi from 10.10.0.7 port 51122 ssh2",
    "Mar 12 09:02:14 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2",
    "Mar 12 09:02:16 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2",
    "Mar 12 09:02:19 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2",
    "Mar 12 09:02:21 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2",
    "Mar 12 09:02:24 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2",
    "Mar 12 09:02:30 web01 sshd[1255]: Failed password for invalid user test from 203.0.113.45 port 40124 ssh2",
    "Mar 12 09:02:33 web01 sshd[1255]: Failed password for invalid user oracle from 203.0.113.45 port 40124 ssh2",
    "Mar 12 09:02:37 web01 sshd[1257]: Failed password for chidi from 203.0.113.45 port 40130 ssh2",
    "Mar 12 09:03:02 web01 sshd[1260]: Failed password for invalid user admin from 203.0.113.46 port 51001 ssh2",
    "Mar 12 09:05:40 web01 sshd[1290]: Failed password for emeka from 198.51.100.77 port 52211 ssh2",
    "Mar 12 09:05:44 web01 sshd[1290]: Accepted password for emeka from 198.51.100.77 port 52211 ssh2",
    "Mar 12 09:10:11 web01 sshd[1301]: Accepted publickey for analyst from 10.10.0.5 port 50010 ssh2",
]
%% call Thursday's log
top_attacker(AUTH)
%% returns
"203.0.113.45"
%% call A short log
top_attacker(["Failed password for root from 192.0.2.7 port 1 ssh2", "Failed password for a from 192.0.2.9 port 2 ssh2", "Failed password for b from 192.0.2.9 port 3 ssh2"])
%% returns
"192.0.2.9"
%% call hidden Successful logins do not count
top_attacker(["Accepted password for x from 192.0.2.1 port 1 ssh2", "Accepted password for y from 192.0.2.1 port 2 ssh2", "Failed password for z from 192.0.2.4 port 3 ssh2"])
%% returns
"192.0.2.4"
%% call hidden Invalid user lines
top_attacker(["Failed password for invalid user admin from 192.0.2.66 port 9 ssh2"])
%% returns
"192.0.2.66"
%% starter
def top_attacker(lines):
    # Collect the address from each Failed password line, then find the most common
    pass
%% solution
from collections import Counter

def top_attacker(lines):
    ips = []
    for line in lines:
        if "Failed password" in line:
            words = line.split()
            ips.append(words[words.index("from") + 1])
    return Counter(ips).most_common(1)[0][0]
%% hint
Loop over the lines and keep only those containing `"Failed password"`. Split each into words; the address is at `words.index("from") + 1`.
%% hint
Collect the addresses in a list, then `Counter(ips).most_common(1)` gives something like `[("203.0.113.45", 8)]`.
%% hint
`[0]` takes the first pair from that list and a second `[0]` takes the address from the pair.
%% end

%% level l6 | Who started it?
`PS` is given to you: the lines of `ps -ef` on the shop server, starting with the heading. The columns are `UID PID PPID C STIME TTY TIME CMD`, and the command at the end may contain spaces.

Write a function `started_by(pid, lines)` that returns the command of the process that started `pid` (its parent). If the parent is not in the list, return `"unknown"`.

For example, `started_by(1420, PS)` returns `"/usr/sbin/cron -f"`. `line.split(maxsplit=7)` keeps the command in one piece, and a dictionary from each PID to its parent PID and command makes the lookup quick.
%% config
mode: function
function: started_by
par: 9
%% prelude
PS = [
    "UID        PID  PPID  C STIME TTY          TIME CMD",
    "root         1     0  0 08:00 ?        00:00:02 /sbin/init",
    "root       612     1  0 08:00 ?        00:00:00 sshd: /usr/sbin/sshd -D",
    "root       640     1  0 08:00 ?        00:00:00 /usr/sbin/cron -f",
    "root       702     1  0 08:00 ?        00:00:00 nginx: master process /usr/sbin/nginx",
    "www-data   703   702  0 08:00 ?        00:00:01 nginx: worker process",
    "mysql      810     1  0 08:00 ?        00:01:12 /usr/sbin/mysqld",
    "chidi     1180     1  0 08:41 ?        00:00:00 python3 -m http.server 8080",
    "emeka     1295   612  0 09:05 pts/1    00:00:00 -bash",
    "www-data  1420   640  0 09:10 ?        00:00:43 /bin/bash /tmp/.cache/update.sh",
    "analyst   1502   612  0 09:10 pts/0    00:00:00 -bash",
    "analyst   1530  1502  0 09:15 pts/0    00:00:00 ps -ef",
]
%% call The busy script
started_by(1420, PS)
%% returns
"/usr/sbin/cron -f"
%% call A web server worker
started_by(703, PS)
%% returns
"nginx: master process /usr/sbin/nginx"
%% call hidden A command typed in a shell
started_by(1530, PS)
%% returns
"-bash"
%% call hidden Emeka's shell
started_by(1295, PS)
%% returns
"sshd: /usr/sbin/sshd -D"
%% call hidden The first process
started_by(1, PS)
%% returns
"unknown"
%% starter
def started_by(pid, lines):
    # Build a dictionary of PID -> (parent PID, command), skipping the heading
    pass
%% solution
def started_by(pid, lines):
    procs = {}
    for line in lines[1:]:
        fields = line.split(maxsplit=7)
        procs[int(fields[1])] = (int(fields[2]), fields[7])
    parent = procs[pid][0]
    if parent not in procs:
        return "unknown"
    return procs[parent][1]
%% hint
`lines[1:]` skips the heading. For each line, `fields[1]` is the PID, `fields[2]` the parent PID and `fields[7]` the command.
%% hint
The PIDs are text: use `int()` so they match the number you were given.
%% hint
Look up the parent of `pid` first, then look up the parent's command. Check `if parent not in procs:` before the second lookup.
%% end

%% level l7 | Jobs anyone can change
This is the mistake behind Thursday's attack. `CRONTAB` is given to you: the lines of `/etc/crontab`. A job line has five time fields, then the user, then the command; comment lines start with `#`. `PERMS` is given too: a dictionary from a file's path to its permission string.

Write a function `writable_jobs(crontab, perms)` that returns a list of the scripts (the first word of each job's command) that **others** can write to, in the order they appear. Skip comments, blank lines and scripts that are not in `perms`.

For example, `writable_jobs(CRONTAB, PERMS)` returns `["/usr/local/bin/backup.sh", "/tmp/.cache/update.sh"]`. `continue` skips straight to the next line of a loop.
%% config
mode: function
function: writable_jobs
par: 10
%% prelude
CRONTAB = [
    "# /etc/crontab: system-wide jobs",
    "# m  h  dom mon dow  user      command",
    "17   *  *   *   *    root      cd / && run-parts --report /etc/cron.hourly",
    "30   2  *   *   *    root      /usr/local/bin/backup.sh",
    "*/5  *  *   *   *    www-data  /tmp/.cache/update.sh",
]
PERMS = {
    "/usr/local/bin/backup.sh": "-rwxrwxrwx",
    "/tmp/.cache/update.sh": "-rwxrwxrwx",
    "/usr/local/bin/report.sh": "-rwxr-xr-x",
}
%% call The shop server
writable_jobs(CRONTAB, PERMS)
%% returns
["/usr/local/bin/backup.sh", "/tmp/.cache/update.sh"]
%% call A fixed server
writable_jobs(["0 6 * * * root /usr/local/bin/report.sh"], PERMS)
%% returns
[]
%% call hidden Blank lines and comments
writable_jobs(["", "# 0 1 * * * root /usr/local/bin/backup.sh", "*/5 * * * * www-data /tmp/.cache/update.sh"], PERMS)
%% returns
["/tmp/.cache/update.sh"]
%% call hidden Group write is not enough
writable_jobs(["0 3 * * * root /opt/sync.sh --all"], {"/opt/sync.sh": "-rwxrwxr-x"})
%% returns
[]
%% call hidden A script with options
writable_jobs(["0 3 * * * root /opt/sync.sh --all"], {"/opt/sync.sh": "-rwxr-xrwx"})
%% returns
["/opt/sync.sh"]
%% starter
def writable_jobs(crontab, perms):
    # For each job line, find the script and check whether others can write to it
    pass
%% solution
def writable_jobs(crontab, perms):
    found = []
    for line in crontab:
        fields = line.split()
        if not fields or fields[0].startswith("#"):
            continue
        script = fields[6]
        if script in perms and "w" in perms[script][7:10]:
            found.append(script)
    return found
%% hint
Split each line into fields. A blank line gives an empty list, and a comment's first field starts with `#`: skip both with `continue`.
%% hint
Five time fields and the user come first, so the script is `fields[6]`.
%% hint
Others can write when `"w" in perms[script][7:10]`. Check `script in perms` first, so a missing script does not cause an error.
%% end

%% level l8 | Boss: the monthly audit
Put the module together. Write a function `audit(files, logins, staff)` that returns a list of findings:

- `files` is a list of `ls -l` lines. For each file that **others** can write to, add `"WRITABLE "` followed by its name (the last field), in the order of the list.
- `logins` is a list of `who` lines, with the user name first. For each user who is **not** in the set `staff`, add `"NOT STAFF "` followed by the name, after all the file findings. Report each user only once, even if they are logged in twice.
- If there are no findings at all, return `["CLEAN"]`.

`FILES`, `LOGINS` and `STAFF` are given to you as an example from web01: `audit(FILES, LOGINS, STAFF)` returns `["WRITABLE /usr/local/bin/backup.sh", "WRITABLE /tmp/.cache/update.sh", "NOT STAFF emeka"]`.
%% config
mode: function
function: audit
par: 13
%% prelude
FILES = [
    "-rwxrwxrwx 1 root root 157 Feb  2 11:30 /usr/local/bin/backup.sh",
    "-rw-r----- 1 root shadow 157 Mar 10 14:22 /etc/shadow",
    "-rwxrwxrwx 1 chidi chidi 145 Mar 12 09:09 /tmp/.cache/update.sh",
    "-rw-r--r-- 1 www-data www-data 88 Jan 15 10:12 /var/www/html/.env",
]
LOGINS = [
    "analyst  pts/0        2026-03-12 09:10 (10.10.0.5)",
    "emeka    pts/1        2026-03-12 09:05 (198.51.100.77)",
]
STAFF = {"analyst", "chidi", "zainab"}
%% call The shop server
audit(FILES, LOGINS, STAFF)
%% returns
["WRITABLE /usr/local/bin/backup.sh", "WRITABLE /tmp/.cache/update.sh", "NOT STAFF emeka"]
%% call After Chidi's fixes
audit(["-rwxr-xr-x 1 root root 157 Mar 20 10:00 /usr/local/bin/backup.sh"], ["chidi    pts/0        2026-03-20 10:01 (10.10.0.7)"], STAFF)
%% returns
["CLEAN"]
%% call hidden Logged in twice
audit([], ["emeka    pts/1        2026-03-12 09:05 (198.51.100.77)", "emeka    pts/2        2026-03-12 09:06 (198.51.100.77)"], STAFF)
%% returns
["NOT STAFF emeka"]
%% call hidden Files only
audit(FILES, ["zainab   pts/0        2026-03-12 11:00 (10.10.0.8)"], STAFF)
%% returns
["WRITABLE /usr/local/bin/backup.sh", "WRITABLE /tmp/.cache/update.sh"]
%% call hidden Group write is fine
audit(["-rw-rw-r-- 1 chidi www-data 10 Mar 1 10:00 /var/www/html/index.html"], [], STAFF)
%% returns
["CLEAN"]
%% call hidden Two strangers
audit([], ["temp     pts/0        2026-03-12 12:00 (10.10.0.9)", "emeka    pts/1        2026-03-12 12:01 (198.51.100.77)"], STAFF)
%% returns
["NOT STAFF temp", "NOT STAFF emeka"]
%% starter
def audit(files, logins, staff):
    findings = []
    # 1. world-writable files
    # 2. logged-in users who are not staff, once each
    # 3. CLEAN if nothing was found
    return findings
%% solution
def audit(files, logins, staff):
    findings = []
    for line in files:
        fields = line.split()
        if "w" in fields[0][7:10]:
            findings.append("WRITABLE " + fields[-1])
    for line in logins:
        finding = "NOT STAFF " + line.split()[0]
        if line.split()[0] not in staff and finding not in findings:
            findings.append(finding)
    if not findings:
        return ["CLEAN"]
    return findings
%% hint
Do the files first, with the check from the permissions lesson: `"w" in fields[0][7:10]`.
%% hint
For each login, the user is `line.split()[0]`. Build the finding text first, then add it only if the user is not in `staff` **and** the finding is not already in your list.
%% hint
After both loops, `if not findings:` is `True` for an empty list: return `["CLEAN"]` there.
%% end
