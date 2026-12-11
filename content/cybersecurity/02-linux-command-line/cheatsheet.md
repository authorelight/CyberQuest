---
title: "Linux Command Line for Security: cheat sheet"
---
## Finding your way around

```shell
pwd                      # where am I?
ls -la                   # everything here, hidden files and details
cd /var/log              # absolute path: works from anywhere
cd ..                    # up one folder (~ is home)
head -n 5 file           # first 5 lines (tail: last lines)
find / -name "*.sh" 2>/dev/null   # search, hiding error messages
```

| Folder | Holds |
| --- | --- |
| `/etc` | settings, user list (`/etc/passwd`) |
| `/var/log` | logs (`auth.log`, `syslog`) |
| `/var/www` | website files |
| `/tmp` | temporary files: anyone can write here |
| `/home/<name>` | each user's own files |

Names starting with `.` are **hidden**: use `ls -a`.

## Permissions

`-rw-r----- 1 syslog adm auth.log` = type, **owner**, **group**, **others**, then owner and group names.

| Letter | File | Folder | Worth |
| --- | --- | --- | --- |
| `r` | read | list names | 4 |
| `w` | change | create and delete inside | 2 |
| `x` | run | enter | 1 |

Common modes: `600` private, `640` log, `644` readable, `755` program, `777` anyone can change (a red flag).

```shell
chmod 600 file           # set by number (owner or root only)
chmod g+r file           # add read for the group
find / -perm -o+w -type f 2>/dev/null   # files anyone can change
sudo -l                  # what may I run as root?
```

## Searching logs

```shell
grep -c "Failed password" auth.log      # count (-i case, -v invert, -n numbers)
grep "Failed" auth.log | grep root      # pipe: filter twice
... | sort | uniq -c | sort -nr         # count and rank
awk '{print $1}' access.log             # first column
cut -d, -f2 flows.csv                   # second comma-separated field
```

## Processes, services and logins

```shell
ps aux                   # every process (ps -ef shows the parent, PPID)
systemctl status ssh     # is a service running?
ss -tln                  # listening ports (0.0.0.0 = every network)
ss -tan                  # live connections too
w                        # who is logged in now
last                     # recent logins
ssh analyst@host         # log in elsewhere; exit to come back
```

## Python patterns from this module

```python
"/var/log/auth.log".split("/")[-1]       # 'auth.log'
name.startswith(".")                     # hidden?
perms[7:10]                              # others' letters
"w" in perms[7:10]                       # world-writable?
stat.filemode(0o100640)                  # '-rw-r-----' (import stat)

words = line.split()
ip = words[words.index("from") + 1]      # address after "from"
counts[ip] = counts.get(ip, 0) + 1       # count with a dictionary
Counter(ips).most_common()               # from collections import Counter

line.split(maxsplit=10)                  # keep the last column whole
address, port = "0.0.0.0:8080".split(":")
sorted(events)                           # (time, what) pairs into a timeline
```
