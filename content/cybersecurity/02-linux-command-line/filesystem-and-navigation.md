---
title: Finding Your Way Around Linux
---
Chidi has created an account for you on TundeMart's web server. "It runs Linux, like most servers in the world," he says. "There's no desktop and no mouse. You'll be typing. Have a look around, but please don't change anything."

For many beginners this is the scariest moment in security: a black window, a blinking cursor, and no idea what to type. By the end of this lesson the window will feel like a building you know your way around. You will move between folders, read files, find hidden ones, and understand the map that every Linux machine follows.

## Why security people live in the terminal

Most of the world's web servers, cloud machines, routers and smart devices run **Linux**, a free operating system (the software that runs a computer, like Windows or macOS). Servers usually have no screen at all. People manage them remotely by typing commands into a **terminal**, also called the **command line** or the **shell**.

Typing feels slow at first, but it has three big advantages. Commands are **precise** (there is no "click the blue button somewhere on the left"), they can be **written down** in your notes and repeated exactly, and they can be **combined** to answer questions no button was designed for. You will see that last advantage in lesson 3.

Everything on a Linux machine lives in one big tree of **folders** (also called **directories**) and **files**. The tree starts at a single folder called the **root**, written as a lone slash: `/`.

```python run
path = "/var/log/nginx/access.log"
parts = path.split("/")
print(parts)
print("The file is called:", parts[-1])
```

Splitting the path at each `/` shows the route from the root to the file: into `var`, then `log`, then `nginx`, and finally the file `access.log`. The first item is empty because the path starts with `/`. `parts[-1]` counts from the end, so it gives the last item.

## Where am I, and what is here?

Every terminal has a **current folder**: the place you are "standing". Three commands answer the first questions you will always ask: `pwd` (print working directory) says where you are, `ls` (list) shows what is in the folder, and `cd` (change directory) moves you somewhere else.

```shell sim label="Analyst workstation"
pwd
ls
cd evidence
pwd
ls
cd ..
pwd
```

You started in `/home/analyst`, your **home folder**. `cd evidence` moved you into a folder inside it, and `cd ..` moved you back up one level. Two dots always mean "the folder above this one", and one dot means "this folder". The prompt changes as you move: `~` is short for your home folder, so `~/evidence` means `/home/analyst/evidence`.

%% tip Lost? Go home
`cd` on its own (or `cd ~`) always takes you back to your home folder, wherever you are.
%% end

## Absolute and relative paths

A **path** is the address of a file or folder. There are two kinds.

An **absolute path** starts with `/` and gives the full route from the root, like a full postal address: `/home/analyst/evidence/auth.log`. It works from anywhere.

A **relative path** does not start with `/`. It is followed from wherever you are standing, like directions: "two doors down, first on the left". `evidence/auth.log` only works when you are in `/home/analyst`.

Python's `posixpath` module follows paths the same way Linux does. `join` adds a relative path to a starting folder, and `normpath` tidies up any `..` and `.` steps.

```python run
import posixpath

here = "/home/analyst"
print(posixpath.join(here, "evidence/auth.log"))
print(posixpath.normpath("/home/analyst/evidence/../scope.txt"))
print(posixpath.normpath("/var/www/html/./uploads/../index.html"))
```

The second line goes into `evidence` and back out again, so it ends at `/home/analyst/scope.txt`. Attackers sometimes use `../` steps to climb out of a folder a website meant to keep them in. That trick is called **path traversal**, and you will meet it again in Module 9.

%% question q-nav-relative | choice
You are in `/home/analyst/evidence`. Which command prints the file `/home/analyst/scope.txt`?
%% choice
`cat scope.txt`
%% choice correct
`cat ../scope.txt`
%% choice
`cat /evidence/scope.txt`
%% explain
`scope.txt` is one level up from where you are standing, so the relative path is `../scope.txt`. Plain `scope.txt` would look inside `evidence`, where there is no such file. `/evidence/scope.txt` is an absolute path from the root, which is a completely different place.
%% end

## The map every Linux machine follows

Linux machines are organised the same way almost everywhere, which is a gift for security work: once you know the map, you know where to look on any server.

| Folder | What lives there | Why security cares |
| --- | --- | --- |
| `/etc` | settings (configuration files) | weak settings are a common finding |
| `/home` | each user's own folder | personal files, sometimes secrets |
| `/root` | the administrator's home | should be locked to everyone else |
| `/var/log` | logs: records of what happened | the first place to look after an incident |
| `/var/www` | website files, on many servers | anything here might be visible online |
| `/tmp` | temporary files, anyone can write | a favourite hiding place for attackers |
| `/usr/bin` | the programs you run | changed programs are a bad sign |

```python run
security_map = {
    "/etc": "settings",
    "/var/log": "logs",
    "/var/www": "website files",
    "/tmp": "temporary files",
}
file = "/var/log/auth.log"
for folder, meaning in security_map.items():
    if file.startswith(folder + "/"):
        print(file, "is in", folder, "which holds", meaning)
```

`startswith()` checks how a string begins. Adding `"/"` to the folder name stops `/etc` from matching a path such as `/etcetera`, a small detail that real tools get wrong surprisingly often.

## Reading files without changing them

Now connect to the web server. `ssh web01` logs you in to another machine (lesson 4 explains how), and `exit` brings you back. Once there, look around with commands that only read.

```shell sim label="Analyst workstation"
ssh web01
cat readme.txt
cd /var/log
ls -l
tail -n 3 auth.log
head -n 4 /etc/passwd
file /usr/bin/ls
exit
```

`cat` prints a whole file, `head` the first lines and `tail` the last lines. `tail` is the one analysts use most: the newest entries of a log are at the bottom. `file` guesses what kind of data something holds without opening it, which is a safe first look at anything unfamiliar. Notice that you could read `auth.log`: lesson 2 explains which permission made that possible.

`/etc/passwd` lists the accounts on the machine, one per line, with fields separated by colons. Despite its name it no longer holds passwords. The first field is the user name, and the last is the program that runs when that user logs in.

```python run
line = "emeka:x:1002:1002:Emeka Eze (left Jan 2026),,,:/home/emeka:/bin/bash"
fields = line.split(":")
print("User:", fields[0])
print("Description:", fields[4])
print("Login program:", fields[-1])
```

That account belongs to someone who left in January, and its login program is `/bin/bash`, which means it can still log in. Note it down: you will see `emeka` again.

## Hidden files

On Linux, any file or folder whose name starts with a dot is **hidden**: `ls` does not show it unless you ask with `ls -a` (all). Hidden files are not secret or protected in any way. They are only left out of normal listings to reduce clutter, which is often where settings, histories and, sometimes, passwords end up.

```shell sim label="Shop web server" host="web01"
ls /var/www/html
ls -a /var/www/html
ls -la /var/www/html
```

The website folder holds a hidden file called `.env`. On many websites, a `.env` file stores settings such as database passwords. Your rules of engagement say what to do if you find passwords: do not open or copy them, write down where you found them, and tell Zainab. So you note "`/var/www/html/.env` exists, in the website folder, readable by everyone", and you do not `cat` it.

```python run
names = ["index.html", ".env", "robots.txt", "uploads", ".git"]
hidden = []
for name in names:
    if name.startswith("."):
        hidden.append(name)
print("Hidden:", hidden)
print("Shown by plain ls:", len(names) - len(hidden))
```

%% question q-nav-hidden | multi
Select every statement about hidden files that is true.
%% choice correct
A file whose name starts with a dot is hidden from a plain `ls`
%% choice correct
`ls -a` shows hidden files
%% choice
Hidden files are encrypted so that other users cannot read them
%% choice correct
A hidden file in a website folder may still be downloadable from the internet
%% explain
"Hidden" only means "left out of normal listings". It gives no protection at all: the `.env` file you found is readable by every user on the server. Whether it can also be downloaded through the website depends on the web server's settings, which is exactly what you will test in a later module.
%% end

## Finding files

When you do not know where something is, `find` searches folders for you. It walks through a folder and everything below it, and prints the paths that match.

```shell sim label="Shop web server" host="web01"
find /var/www -name "*.html"
find / -name "*.sh"
find / -name "*.sh" 2>/dev/null
```

`*` is a **wildcard** that matches any run of characters, so `"*.sh"` means "any name ending in `.sh`" (a shell script). Searching the whole machine from `/` produces "Permission denied" messages for folders you are not allowed into. `2>/dev/null` throws those error messages away so only the results remain. Two scripts turn up, one of them in `/tmp`, the folder anyone can write to. Write that down too.

Python's `fnmatch` module understands the same wildcards, which is handy when you have a list of paths to sort through.

```python run
import fnmatch

paths = ["/tmp/.cache/update.sh", "/var/www/html/index.html",
         "/usr/local/bin/backup.sh", "/var/log/auth.log"]
for path in paths:
    if fnmatch.fnmatch(path, "*.sh"):
        print("script:", path)
```

## Your turn

%% exercise ex-nav-filename | Last part of a path
The variable `path` holds an absolute path. Print only the file name at the end of it, by splitting the path at the slashes.

```output
auth.log
```
%% starter
path = "/var/log/auth.log"
# Print the last part of the path
%% solution
path = "/var/log/auth.log"
print(path.split("/")[-1])
%% tests
expect_output("auth.log")
check(calls("split"), "splits the path")
%% hint
`path.split("/")` gives a list of the parts.
%% hint
`[-1]` picks the last item of a list.
%% end

%% exercise ex-nav-hidden | List the hidden files
Print every hidden name in the `names` list, one per line, in the same order.

```output
.env
.bash_history
```
%% starter
names = ["index.html", ".env", "uploads", ".bash_history", "robots.txt"]
# Print the names that start with a dot
%% solution
names = ["index.html", ".env", "uploads", ".bash_history", "robots.txt"]
for name in names:
    if name.startswith("."):
        print(name)
%% tests
expect_output(".env\n.bash_history")
check(calls("startswith"), "uses startswith")
check(uses("For"), "uses a loop")
%% hint
Loop through the list with `for name in names:`.
%% hint
`name.startswith(".")` is `True` for hidden names.
%% end

%% exercise ex-nav-resolve | Challenge: follow the directions
Write a function `resolve(here, relative)` that returns the absolute path you reach by following `relative` from the folder `here`, with every `..` and `.` tidied away. For example, `resolve("/home/analyst/evidence", "../scope.txt")` returns `"/home/analyst/scope.txt"`. Use the `posixpath` module, which you must import.
%% starter
import posixpath

def resolve(here, relative):
    # Join the two paths, then tidy them up
    pass
%% solution
import posixpath

def resolve(here, relative):
    return posixpath.normpath(posixpath.join(here, relative))
%% tests
expect(resolve("/home/analyst/evidence", "../scope.txt"), "/home/analyst/scope.txt", "one level up")
expect(resolve("/home/analyst", "evidence/auth.log"), "/home/analyst/evidence/auth.log", "one level down")
expect(resolve("/var/www/html", "../../log/auth.log"), "/var/log/auth.log", "two levels up")
expect(resolve("/tmp", "./.cache/update.sh"), "/tmp/.cache/update.sh", "a single dot means here")
%% hint
`posixpath.join(here, relative)` sticks the two together.
%% hint
Wrap that in `posixpath.normpath(...)` to remove the `..` and `.` steps, then return it.
%% end

## What you learned

- Most servers run **Linux** and are managed by typing commands in a **terminal**: precise, repeatable and quick to record in notes.
- Linux files form one tree starting at the **root**, `/`. `pwd`, `ls` and `cd` tell you where you are, what is there, and move you around.
- **Absolute paths** start with `/` and work anywhere; **relative paths** are followed from the current folder, and `..` means one level up.
- The standard folders (`/etc`, `/home`, `/var/log`, `/var/www`, `/tmp`) tell you where to look on any server.
- `cat`, `head`, `tail` and `file` read without changing anything; `ls -a` shows **hidden** files, which are not protected in any way.
- `find` searches by name with wildcards, and `2>/dev/null` hides permission errors.
- In Python, `split("/")`, `startswith()`, `posixpath` and `fnmatch` handle paths and patterns.
