---
title: "Fewer Doors: Services, Cron and Permissions"
---
Every program that listens on the network is a door into the server, and every scheduled job is a promise to run something later with somebody's power. In Module 12 you closed two of web01's doors at the firewall. That helps, but a firewall is one layer, and layers fail: a rule gets mistyped, or someone switches the firewall off for "five minutes" while fixing something else. Hardening closes each door at its source as well, so that one mistake is not enough.

## What is listening, and to whom

```shell sim label="Web server" host="web01"
ss -tlnp
```

The **Local Address** column says which networks a program accepts connections from. `0.0.0.0` means every network the server is connected to. `127.0.0.1` is the **loopback** address: only programs on the same machine can reach it. The mail service on port 25 already listens that way, so it can send the shop's emails without being a door at all.

```python run
SS = """tcp   LISTEN 0      128             0.0.0.0:22  0.0.0.0:*
tcp   LISTEN 0      511             0.0.0.0:80  0.0.0.0:*
tcp   LISTEN 0      511            0.0.0.0:443  0.0.0.0:*
tcp   LISTEN 0      151           0.0.0.0:3306  0.0.0.0:*
tcp   LISTEN 0      5             0.0.0.0:8080  0.0.0.0:*
tcp   LISTEN 0      100           127.0.0.1:25  0.0.0.0:*"""

NEEDED = {22, 80, 443}
for line in SS.splitlines():
    address, port = line.split()[4].rsplit(":", 1)
    scope = "this machine only" if address.startswith("127.") else "every network"
    if scope == "this machine only":
        verdict = "not a door"
    elif int(port) in NEEDED:
        verdict = "needed"
    else:
        verdict = "QUESTION"
    print(f"{port:>5} {scope:18} {verdict}")
```

`rsplit(":", 1)` splits at the **last** colon only, which matters for addresses that contain colons themselves, such as IPv6's `[::]`. `{port:>5}` lines the numbers up on the right.

Three doors are the shop: SSH, HTTP and HTTPS. Two are questions: MySQL on 3306 and something on 8080.

## The forgotten web server

```shell sim label="Web server" host="web01"
ps -ef
```

Process 1180, owned by Chidi and running since 08:41, is `python3 -m http.server 8080`: a one-line web server that shares whatever folder it was started in. You met it in Module 3. Its own folder explains why it is there:

```shell sim label="Analyst workstation"
curl -s http://shop.tundemart.internal:8080/todo.txt
```

Chidi started it to hand the old database dump to the design agency, and meant to stop it once they had downloaded it. Anyone who could reach port 8080 could have downloaded it too. The fix has three parts: stop the process, delete the dump from that folder, and, in Module 14, work out whether customers' details were exposed and to whom. Next time, a file for an outside company goes through a link that expires, not a server left running.

Chidi's to-do list is, line by line, a hardening plan: stop a forgotten service, remove a leaver's account, move a secret out of a file anyone can read. Most hardening is this: finishing jobs that were started and never closed.

## Listen only where you are needed

The shop reads its data from the database server, `db.tundemart.internal`: the `.env` file says so, and Module 12's flows show web01 connecting to `10.10.0.31:3306`. Yet web01 runs its own MySQL, listening on every network. Ubuntu's MySQL package listens only on `127.0.0.1` unless someone changes its settings, so someone did.

If something on web01 needs that database, it needs it only from web01 itself: `bind-address = 127.0.0.1` in `/etc/mysql/mysql.conf.d/mysqld.cnf` puts it back on the loopback address. If nothing needs it, the strongest fix is to remove the door completely: a service that is not running cannot be attacked. `systemctl` shows what starts by itself:

```shell sim label="Web server" host="web01"
systemctl list-units --type=service
systemctl status mysql
```

```python run
UNITS = """cron.service     loaded active running Regular background program processing daemon
mysql.service    loaded active running MySQL Community Server
nginx.service    loaded active running A high performance web server and a reverse proxy server
ssh.service      loaded active running OpenBSD Secure Shell server
ufw.service      loaded active running Uncomplicated firewall"""

NEEDED = {"cron", "nginx", "ssh", "ufw"}
for line in UNITS.splitlines():
    unit = line.split()[0].removesuffix(".service")
    print(f"{unit:6} {'needed' if unit in NEEDED else 'ask: does web01 need this?'}")
```

`removesuffix(".service")` takes those letters off the end of the name if they are there. Every service on the list has a reason to run except MySQL.

`enabled` means the service starts every time the server boots. `sudo systemctl disable --now mysql` would stop it now **and** keep it from starting again; `stop` alone lasts only until the next reboot. The Python server is not a service at all, which is why it does not appear in this list: it was started by hand and will run until someone stops it.

Now put the two layers together. A port is reachable from outside only if the program listens on every network **and** the firewall lets it through:

```python run
listening = {22: "every", 80: "every", 443: "every", 3306: "every", 8080: "every", 25: "local"}
firewall_before = {22, 80, 443, 3306, 8080}
firewall_after = {22, 80, 443}

def doors(listening, firewall):
    for port, scope in sorted(listening.items()):
        if scope == "local":
            state = "this machine only"
        elif port in firewall:
            state = "OPEN to the network"
        else:
            state = "blocked by the firewall alone"
        print(f"  {port:>5} {state}")

print("Before Module 12:")
doors(listening, firewall_before)
print("After Module 12's firewall change:")
doors(listening, firewall_after)
```

`sorted(listening.items())` goes through the ports in order. After Module 12, ports 3306 and 8080 are "blocked by the firewall alone": one layer between them and the internet. After this lesson's fixes, MySQL listens locally or not at all and the Python server is gone, so they would need two mistakes to become doors again.

One thing this simple model leaves out: since Module 12, port 22 is open only to the office network, not to everyone. Here is the plan's result:

```python run
listening_after = {22: "every", 80: "every", 443: "every", 3306: "local", 25: "local"}
firewall_after = {22, 80, 443}
exposed = sorted(p for p, scope in listening_after.items() if scope == "every" and p in firewall_after)
single_layer = sorted(p for p, scope in listening_after.items() if scope == "every" and p not in firewall_after)
print("open:", exposed, " protected by one layer only:", single_layer)
```

Only the three doors the shop needs stay open, and nothing depends on a single layer.

## Scheduled jobs

```shell sim label="Web server" host="web01"
cat /etc/crontab
ls -l /usr/local/bin/backup.sh /tmp/.cache/update.sh /var/backups/shop.sql
```

In Module 2 you found what is wrong here; now write the rules that put it right. A scheduled job is safe when:

1. its script can be changed only by the account that runs it, or by root: `755`, or `700` if it holds anything private;
2. the script sits in a folder only root can change, such as `/usr/local/sbin`, and never in `/tmp`, where every account may create files;
3. it runs with the least power that does the job;
4. what it produces is private: `shop.sql` is `600`, readable by root alone, which is right.

```python run
CRONTAB = """17   *  *   *   *    root      cd / && run-parts --report /etc/cron.hourly
30   2  *   *   *    root      /usr/local/bin/backup.sh
*/5  *  *   *   *    www-data  /tmp/.cache/update.sh"""
MODES = {"/usr/local/bin/backup.sh": "-rwxrwxrwx", "/tmp/.cache/update.sh": "-rwxrwxrwx"}

for line in CRONTAB.splitlines():
    fields = line.split()
    user, script = fields[5], fields[6]
    problems = []
    if script.startswith("/tmp/"):
        problems.append("lives in /tmp")
    if MODES.get(script, "----------")[8] == "w":
        problems.append("anyone can change it")
    if problems:
        print(f"{user:9} {script:26} {', '.join(problems)}")
```

The first five fields of a cron line are the schedule, so `fields[5]` is the account and `fields[6]` the start of the command. `MODES.get(script, "----------")` gives a harmless default for commands that are not scripts, such as `cd`.

`backup.sh` runs as root, so its script must be root's alone: `sudo chown root:root` and `sudo chmod 700`. `update.sh` should go completely: its job line comes out of the crontab, and Chidi's cache cleaner, if he still wants it, becomes a root-owned script in `/usr/local/sbin` with its one useful line back in place.

%% redteam Why attackers love cron
A writable script that a scheduled job runs is the perfect hiding place. It needs no password and no exploit, it runs again every few minutes even after someone kills the process, and in a list of crontab entries it looks like housekeeping. Thursday's attacker used exactly this: one line added to `update.sh` at 09:09.
%% end

## Folders anyone can change

```shell sim label="Web server" host="web01"
find / -perm -o+w 2>/dev/null
```

Four paths. Two are the scripts above, and `/tmp/.cache` goes with `update.sh`. The last, `/var/www/html/uploads`, is where the shop stores customers' uploaded files. The web server must write there; nobody else needs to. Owned by `www-data` with `755`, it still works, and nginx should be set never to run anything from it. Turning letters into the numbers `chmod` uses, as in Module 2, gives Chidi the exact commands:

```python run
def to_octal(perms):
    digits = ""
    for start in (1, 4, 7):
        r, w, x = perms[start:start + 3]
        digits += str((r == "r") * 4 + (w == "w") * 2 + (x != "-") * 1)
    return digits

plan = [("/usr/local/bin/backup.sh", "-rwxrwxrwx", "-rwx------"),
        ("/var/www/html/uploads", "drwxrwxrwx", "drwxr-xr-x")]
for path, now, wanted in plan:
    print(f"sudo chmod {to_octal(wanted)} {path:26} # was {to_octal(now)}")
```

`(r == "r") * 4` is `4` when the letter is there and `0` when it is not, because `True` counts as 1 and `False` as 0.

%% blueteam Check the doors every week
Save today's `ss -tlnp`, `systemctl list-units --type=service`, crontab and `find / -perm -o+w` output after the fixes, and compare each week's with it. A new door is not always an attack, but it is always a question, and the answer should be written down.
%% end

%% question q-svc-local | choice
`ss -tlnp` shows a service on `127.0.0.1:25`. Who can connect to it?
%% choice correct
Only programs running on the same server
%% choice
Anyone on the office network
%% choice
Anyone on the internet, unless the firewall blocks port 25
%% choice
Nobody: 127.0.0.1 means the service is switched off
%% explain
`127.0.0.1` is the loopback address, which never leaves the machine. A program listening there serves the server itself, which is the right setting for anything that only local programs need.
%% end

%% question q-svc-octal | predict
What does this print?

```python
perms = "-rwxr-x---"
digits = ""
for start in (1, 4, 7):
    r, w, x = perms[start:start + 3]
    digits += str((r == "r") * 4 + (w == "w") * 2 + (x != "-") * 1)
print(digits)
```
%% answer
750
%% explain
The owner has `rwx`, 4 + 2 + 1 = 7; the group has `r-x`, 4 + 1 = 5; everyone else has `---`, 0. So the mode is `750`: the owner may do anything, the group may read and run, and nobody else may touch it.
%% end

%% question q-svc-layers | multi
After Module 12, the firewall blocks port 8080. Why still stop the Python server?
%% choice correct
A firewall rule can be removed or mistyped later, and then the server is open again
%% choice correct
Programs on the same network segment may not pass through that firewall
%% choice correct
It shares a copy of the shop's customer data that should not exist at all
%% choice
Stopping it makes the firewall rule unnecessary, so the rule can be deleted
%% choice
The Python server makes the firewall slower
%% explain
Defence in depth means each door is closed in more than one way: the service itself, the firewall, and the data it could leak. Keep the firewall rule too, because the next forgotten server will need it.
%% end

## Your turn

%% exercise ex-svc-scope | Who can reach it?
Write `scope(address)` for a local address from `ss`. Return `"this machine"` for loopback addresses (starting with `127.`, or exactly `[::1]`), `"every network"` for `0.0.0.0`, `[::]` and `*`, and `"one network"` for anything else.
%% starter
def scope(address):
    # Loopback, everything, or one network?
    pass
%% solution
def scope(address):
    if address.startswith("127.") or address == "[::1]":
        return "this machine"
    if address in ("0.0.0.0", "[::]", "*"):
        return "every network"
    return "one network"
%% tests
expect(scope("127.0.0.1"), "this machine", "the mail service")
expect(scope("0.0.0.0"), "every network", "MySQL today")
expect(scope("[::]"), "every network", "every IPv6 network")
expect(scope("[::1]"), "this machine", "IPv6 loopback")
expect(scope("10.10.0.21"), "one network", "the office network only")
expect(scope("127.0.0.53"), "this machine", "the whole 127 range is loopback")
expect(scope("*"), "every network", "a star")
%% hint
`address.startswith("127.")` covers the whole loopback range, not only `127.0.0.1`.
%% hint
`address in ("0.0.0.0", "[::]", "*")` checks the three ways of saying "every network" at once.
%% end

%% exercise ex-svc-exposed | Open doors
Write `exposed(ss_lines, firewall)`. Each line is a `ss -tln` line whose fifth word is the local address and port, such as `0.0.0.0:3306`. `firewall` is a set of port numbers the firewall allows in. Return a sorted list of the port numbers, as integers, that listen on every network (`0.0.0.0`, `[::]` or `*`) **and** are allowed by the firewall, without repeats.
%% starter
def exposed(ss_lines, firewall):
    found = set()
    for line in ss_lines:
        address, port = line.split()[4].rsplit(":", 1)
        # Every network and allowed by the firewall?
    return sorted(found)
%% solution
def exposed(ss_lines, firewall):
    found = set()
    for line in ss_lines:
        address, port = line.split()[4].rsplit(":", 1)
        if address in ("0.0.0.0", "[::]", "*") and int(port) in firewall:
            found.add(int(port))
    return sorted(found)
%% tests
SS = ["tcp LISTEN 0 128 0.0.0.0:22 0.0.0.0:*", "tcp LISTEN 0 511 0.0.0.0:80 0.0.0.0:*",
      "tcp LISTEN 0 151 0.0.0.0:3306 0.0.0.0:*", "tcp LISTEN 0 5 0.0.0.0:8080 0.0.0.0:*",
      "tcp LISTEN 0 100 127.0.0.1:25 0.0.0.0:*"]
expect(exposed(SS, {22, 80, 443, 3306, 8080}), [22, 80, 3306, 8080], "before Module 12")
expect(exposed(SS, {22, 80, 443}), [22, 80], "after Module 12")
expect(exposed(SS, {25}), [], "a firewall rule cannot open a loopback service")
expect(exposed(SS + ["tcp LISTEN 0 128 [::]:22 [::]:*"], {22}), [22], "IPv4 and IPv6 together count once")
expect(exposed([], {22}), [], "nothing listening")
%% hint
`int(port) in firewall` compares numbers with numbers; the port from the text is still a string until you convert it.
%% hint
Add to a set so that a port listening on both IPv4 and IPv6 appears once, then return `sorted(found)`.
%% end

%% exercise ex-svc-cron | Challenge: risky jobs
Write `risky_jobs(crontab, modes)`. `crontab` is the text of `/etc/crontab`; skip blank lines and lines starting with `#`. In each job line the sixth word is the account and the seventh the start of the command. `modes` maps a path to its permission letters. Return a list of strings, one for each job whose command is in `/tmp/` or can be changed by everyone (others' write letter, the ninth character, is `w`), in crontab order, written as `"root /usr/local/bin/backup.sh"`.
%% starter
def risky_jobs(crontab, modes):
    found = []
    for line in crontab.splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        fields = line.split()
        user, command = fields[5], fields[6]
        # Risky if in /tmp/ or writable by everyone
    return found
%% solution
def risky_jobs(crontab, modes):
    found = []
    for line in crontab.splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        fields = line.split()
        user, command = fields[5], fields[6]
        if command.startswith("/tmp/") or modes.get(command, "----------")[8] == "w":
            found.append(f"{user} {command}")
    return found
%% tests
CRON = """# /etc/crontab: system-wide jobs
# m  h  dom mon dow  user      command
17   *  *   *   *    root      cd / && run-parts --report /etc/cron.hourly
30   2  *   *   *    root      /usr/local/bin/backup.sh
*/5  *  *   *   *    www-data  /tmp/.cache/update.sh
"""
TODAY = {"/usr/local/bin/backup.sh": "-rwxrwxrwx", "/tmp/.cache/update.sh": "-rwxrwxrwx"}
FIXED = {"/usr/local/bin/backup.sh": "-rwx------", "/tmp/.cache/update.sh": "-rwxr-xr-x"}
expect(risky_jobs(CRON, TODAY), ["root /usr/local/bin/backup.sh", "www-data /tmp/.cache/update.sh"], "today")
expect(risky_jobs(CRON, FIXED), ["www-data /tmp/.cache/update.sh"], "a safe mode does not make /tmp safe")
expect(risky_jobs(CRON.replace("/tmp/.cache/update.sh", "/usr/local/sbin/clean-cache"), FIXED), [], "after the fixes")
expect(risky_jobs("\n# nothing\n", {}), [], "no jobs")
%% hint
`modes.get(command, "----------")` gives ten dashes for a command with no recorded mode, such as `cd`, so `[8]` always works.
%% hint
A job is risky when `command.startswith("/tmp/")` **or** the ninth letter of its mode, `[8]`, is `"w"`. Write it as `f"{user} {command}"`.
%% end

## What you learned

- Every listening program is a door. `0.0.0.0` means every network; `127.0.0.1` means this machine only.
- Close doors at the source as well as at the firewall: stop what is forgotten, bind what is local to `127.0.0.1`, and `disable --now` what is not needed.
- `enabled` services come back at every boot; a program started by hand runs until someone stops it.
- A scheduled job is only as safe as its script: owned by root or the job's account, not writable by others, never in `/tmp`.
- Turn findings into exact commands, and save the after-state so next week's checks can compare with it.
