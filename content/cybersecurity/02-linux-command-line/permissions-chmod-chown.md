---
title: "Who Can Do What: File Permissions"
---
In the last lesson two odd things happened on the shop server. You read `/var/log/auth.log`, the server's record of every login, even though you are not an administrator. And yet the file next to it in importance, `/etc/shadow`, refused to open.

Both answers are **permissions**: the rules attached to every file that say who may read it, change it or run it. Permissions are one of the first things an attacker checks after getting into a machine, and one of the first things a defender should check before they do. In this lesson you will learn to read them at a glance, translate them into the numbers professionals use, change them on your own files, and spot the kind of permission mistake that hands an attacker the whole server.

## Users, groups and root

On Linux, every person and every program runs as a **user**. Every file has an **owner** (one user) and a **group** (a named set of users who share access). Groups work like a shared folder that a manager gives a team: anyone added to the group gets the group's access, and removing them takes it away again.

One user is special. **root** is the administrator account, and root can read, change and run anything on the machine. That is why protecting root matters so much, and why almost nobody logs in as root for everyday work.

```shell sim label="Shop web server" host="web01"
whoami
id
groups
grep adm /etc/group
```

`id` shows your user and group numbers and names. On this server you are in two groups: `analyst` (your own) and `adm`. The `adm` group exists so that trusted people can read logs without being root. Chidi added you to it so you could investigate, and that is the first half of today's mystery solved.

```python run
groups = {
    "adm": ["syslog", "analyst"],
    "sudo": ["chidi"],
    "www-data": [],
}
user = "analyst"
for group, members in groups.items():
    if user in members:
        print(user, "is in", group)
```

## Reading the permission letters

`ls -l` shows permissions as ten characters at the start of each line. They look like noise at first, but they always follow the same pattern.

```shell sim label="Shop web server" host="web01"
ls -l /var/log/auth.log
ls -l /etc/shadow /etc/passwd
ls -ld /root
```

Take `-rw-r----- 1 syslog adm 1411 Mar 12 09:10 /var/log/auth.log`:

- The first character is the **type**: `-` for a file, `d` for a directory (folder).
- The next nine characters are three groups of three: the **owner**'s permissions (`rw-`), the **group**'s permissions (`r--`) and everyone else's, called **others** (`---`).
- In each group, `r` means **read**, `w` means **write** (change), and `x` means **execute** (run it as a program). A dash means that permission is missing.
- After the link count (`1`) come the owner (`syslog`) and the group (`adm`).

So the owner `syslog` can read and change the log, members of `adm` can read it, and nobody else can do anything. You are in `adm`, so you can read it. Mystery fully solved. `/etc/shadow` belongs to the group `shadow`, which you are not in, so it stays closed.

For **folders** the letters mean slightly different things: `r` lets you list the names inside, `w` lets you create and delete files inside, and `x` lets you enter the folder at all. `/root` shows `drwx------`, so only root may even step inside.

```python run
perms = "-rw-r-----"
kind = "directory" if perms[0] == "d" else "file"
print("Type:", kind)
print("Owner:", perms[1:4])
print("Group:", perms[4:7])
print("Others:", perms[7:10])
```

`perms[1:4]` is a **slice**: the characters from position 1 up to, but not including, position 4. Positions start at 0, which is why the type is `perms[0]`.

%% question q-perm-read | choice
A file shows `-rw-r----- 1 syslog adm`. Amara is not `syslog` and is not in the group `adm`. What can she do with it?
%% choice
Read it, because group members and others share the middle letters
%% choice
Read and change it, because the owner has `rw`
%% choice correct
Nothing: the last three letters, which apply to her, are `---`
%% explain
Linux checks the three groups in order and uses the **first one that applies**: owner if you own it, group if you are in its group, and others otherwise. Amara is neither the owner nor in `adm`, so the "others" letters apply, and they are all dashes.
%% end

## Permissions as numbers

Professionals often write permissions as three digits, like `640` or `755`. Each digit is one group (owner, group, others), and it is made by adding up values: **read = 4, write = 2, execute = 1**.

| Letters | Sum | Digit |
| --- | --- | --- |
| `rwx` | 4 + 2 + 1 | 7 |
| `rw-` | 4 + 2 | 6 |
| `r-x` | 4 + 1 | 5 |
| `r--` | 4 | 4 |
| `---` | nothing | 0 |

So `-rw-r-----` is **640**, `-rwxr-xr-x` is **755** (a typical program) and `-rw-r--r--` is **644** (a typical readable file). The number is shorter to say and impossible to misread over the phone.

```python run
def digit(triplet):
    value = 0
    if "r" in triplet:
        value = value + 4
    if "w" in triplet:
        value = value + 2
    if "x" in triplet:
        value = value + 1
    return value

perms = "-rw-r-----"
print(digit(perms[1:4]), digit(perms[4:7]), digit(perms[7:10]))
```

The function adds 4, 2 and 1 for each letter it finds. Python also has a ready-made tool for the opposite direction: `stat.filemode()` turns a permission number back into the letters. The `0o` in front of a number tells Python it is written in **octal** (counting in eights), which is the number system these digits use.

```python run
import stat

for mode in [0o100640, 0o100755, 0o100777, 0o040700]:
    print(oct(mode)[-3:], stat.filemode(mode))
```

The extra digits at the front of each number say whether it is a file (`100`) or a directory (`040`), which is where the first character of the letters comes from.

%% question q-perm-fill | fill
Fill in the blank so the program works out the digit for `r-x` and prints `5`.

```python
triplet = "r-x"
value = 0
if "r" in triplet:
    value = value + 4
if "x" in triplet:
    value = value + ___
print(value)
```
%% answer
1
%% expected
5
%% explain
Execute is worth 1, read is worth 4, so `r-x` adds up to 5. Programs that everyone may run but nobody else may change are usually `755`: owner `rwx` (7), group and others `r-x` (5).
%% end

## Changing permissions

`chmod` (change mode) sets permissions. You can give it the number, or describe a change with letters: **who** (`u` owner, `g` group, `o` others, `a` all), then `+`, `-` or `=`, then the permissions. Only a file's owner, or root, may change its permissions, and only root may give a file to another owner with `chown`.

Chidi's readme says you may change files in your own home folder, so practise on `readme.txt`.

```shell sim label="Shop web server" host="web01"
ls -l readme.txt
chmod 600 readme.txt
ls -l readme.txt
chmod g+r readme.txt
ls -l readme.txt
chown root readme.txt
chmod 600 /etc/passwd
```

`chmod 600` made the file private to you (`rw-------`), and `chmod g+r` added read for the group. The last two commands fail with "Operation not permitted": you cannot give your file away, and you cannot change a file you do not own. That refusal is the permission system protecting the server from you, exactly as it should.

You can picture what `chmod g+r` does by changing one letter in Python. Text cannot be changed in place, so `list()` breaks it into a list of single characters, and `"".join()` glues them back together.

```python run
perms = list("-rw-------")
perms[4] = "r"
print("After g+r:", "".join(perms))
perms[7] = "r"
print("After o+r:", "".join(perms))
```

## Permission mistakes that hand over a server

Some permission settings are a gift to an attacker. The most dangerous is a file that **anyone can change** (others have `w`), especially when something important runs it. `find` can search for these by permission.

```shell sim label="Shop web server" host="web01"
find / -perm -o+w -type f 2>/dev/null
ls -l /usr/local/bin/backup.sh
cat /etc/crontab
```

`-perm -o+w` means "others can write" and `-type f` limits the search to files. Two scripts turn up. The second command shows `backup.sh` is `-rwxrwxrwx`, which is `777`: everyone can read, change and run it. And `/etc/crontab`, the list of jobs the server runs on a schedule, says that **root** runs `backup.sh` every night at 02:30.

Put those together. Anyone with any account on this server could add a line to `backup.sh`, and root would run it that night. Gaining more power than your account should have is called **privilege escalation**, and this is one of the commonest ways it happens. You will meet the second script, in `/tmp`, when you look at running programs in lesson 4.

%% redteam What an attacker looks for first
Right after getting in, attackers search for files they can write that a more powerful user will run: scheduled scripts, start-up files, programs in shared folders. One world-writable script run by root is the whole server.
%% end

%% blueteam What a defender checks
Scripts that root runs should be owned by root and writable only by root (`755` or `700`). Search regularly for world-writable files, and treat each one as a question: who needs to change this, and why?
%% end

```python run
listing = [
    "-rwxrwxrwx 1 root root 157 Feb  2 11:30 /usr/local/bin/backup.sh",
    "-rw-r----- 1 root shadow 157 Mar 10 14:22 /etc/shadow",
    "-rwxrwxrwx 1 chidi chidi 145 Mar 12 09:09 /tmp/.cache/update.sh",
    "-rw-r--r-- 1 www-data www-data 88 Jan 15 10:12 /var/www/html/.env",
]
for line in listing:
    fields = line.split()
    perms, name = fields[0], fields[-1]
    if "w" in perms[7:10]:
        print("Anyone can change:", name)
```

`line.split()` with nothing in the brackets splits at any run of spaces, which suits `ls -l` output. The `.env` file is not flagged, because others can only read it. That is still a problem when it holds a password: every account on the server can read it.

%% question q-perm-risky | multi
Select every permission setting that is a security problem on this server.
%% choice correct
`-rwxrwxrwx root root backup.sh`, run by root every night
%% choice
`-rw------- analyst analyst readme.txt` in your home folder
%% choice correct
`-rw-r--r-- www-data www-data .env` holding the database password
%% choice
`drwx------ root root /root`
%% explain
The backup script can be changed by anyone and is run by root: a privilege escalation waiting to happen. The `.env` file can be read by every account, so the database password is not a secret on this machine. A private readme and a locked `/root` folder are exactly how things should be.
%% end

## Your turn

%% exercise ex-perm-others | The others group
`perms` holds the ten permission characters from `ls -l`. Print the last three characters: the permissions for others.

```output
r--
```
%% starter
perms = "-rw-r--r--"
# Print the permissions for others
%% solution
perms = "-rw-r--r--"
print(perms[7:10])
%% tests
expect_output("r--")
check(uses("Subscript"), "takes a slice of the string")
%% hint
The others group is the last three characters.
%% hint
`perms[7:10]` (or `perms[-3:]`) is a slice of those three characters.
%% end

%% exercise ex-perm-digit | Letters to a digit
Write a function `to_digit(triplet)` that turns three permission letters such as `"r-x"` into their digit: read is 4, write is 2 and execute is 1. For example `to_digit("rwx")` returns `7` and `to_digit("---")` returns `0`.
%% starter
def to_digit(triplet):
    # Add 4 for r, 2 for w and 1 for x
    pass
%% solution
def to_digit(triplet):
    value = 0
    if "r" in triplet:
        value = value + 4
    if "w" in triplet:
        value = value + 2
    if "x" in triplet:
        value = value + 1
    return value
%% tests
expect(to_digit("rwx"), 7, "rwx is 7")
expect(to_digit("r-x"), 5, "r-x is 5")
expect(to_digit("rw-"), 6, "rw- is 6")
expect(to_digit("r--"), 4, "r-- is 4")
expect(to_digit("---"), 0, "--- is 0")
%% hint
Start with `value = 0` and add to it with three separate `if` checks.
%% hint
Remember to `return value` at the end, rather than printing it.
%% end

%% exercise ex-perm-audit | Challenge: the permission auditor
Write a function `world_writable(listing)` that takes a list of `ls -l` lines and returns a list of the file names (the last field of each line) that **others** can write to, in the same order. The others' letters are characters 7 to 9 of the first field.
%% starter
def world_writable(listing):
    # Return the names of files that others can write to
    pass
%% solution
def world_writable(listing):
    found = []
    for line in listing:
        fields = line.split()
        if "w" in fields[0][7:10]:
            found.append(fields[-1])
    return found
%% tests
web01 = ["-rwxrwxrwx 1 root root 157 Feb  2 11:30 /usr/local/bin/backup.sh", "-rw-r----- 1 root shadow 157 Mar 10 14:22 /etc/shadow", "-rwxrwxrwx 1 chidi chidi 145 Mar 12 09:09 /tmp/.cache/update.sh"]
expect(world_writable(web01), ["/usr/local/bin/backup.sh", "/tmp/.cache/update.sh"], "finds both scripts on web01")
expect(world_writable(["-rw-rw-r-- 1 a a 1 Mar 1 10:00 notes.txt"]), [], "group write is not others write")
expect(world_writable(["-rw-r---w- 1 a a 1 Mar 1 10:00 odd.txt"]), ["odd.txt"], "others write without read")
expect(world_writable([]), [], "an empty listing")
%% hint
Split each line with `line.split()`. The permissions are `fields[0]` and the name is `fields[-1]`.
%% hint
`fields[0][7:10]` is the others' letters. Check whether `"w"` is in it.
%% hint
Collect matching names in a list and return it after the loop.
%% end

## What you learned

- Every file has an **owner** and a **group**; users get access through groups, and **root** can do anything.
- `ls -l` shows the type and three sets of `r`, `w`, `x` letters, for **owner**, **group** and **others**. Linux applies the first set that fits you.
- For folders, `r` lists names, `w` creates and deletes, and `x` lets you enter.
- Permissions as numbers add read 4, write 2 and execute 1: `640`, `644`, `755`, `600`.
- `chmod` changes permissions (only the owner or root may); `chown` changes the owner (only root may).
- World-writable files that a powerful user runs, such as `backup.sh`, allow **privilege escalation**. `find / -perm -o+w` finds them.
- In Python, slices such as `perms[7:10]` pick out characters, and `stat.filemode()` turns numbers into letters.
